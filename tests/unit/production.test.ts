import { Redis } from "@upstash/redis";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { handleChatRequest } from "@/lib/ai/orchestration/chat";
import { productionReadiness } from "@/lib/security/production";
import { isPrivateEndpoint } from "@/lib/security/network";
import { issueSession, readSession, SESSION_COOKIE } from "@/lib/security/session";
import { limitsFromEnv, MemoryUsageGuard, RedisUsageGuard } from "@/lib/security/usage-guard";
import {
  chatBody,
  groqStream,
  productionEnv,
  productionRequest,
  readUIStream,
  TEST_SESSION_SECRET,
} from "../helpers";

const fetchMock = vi.fn<typeof fetch>();
const originalFetch = globalThis.fetch;

beforeEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = originalFetch;
});

const hi = () => chatBody([{ role: "user", text: "Hello NEXORA" }]);
const guardFor = (env = productionEnv()) => new MemoryUsageGuard(limitsFromEnv(env), { persistent: true });
const groqCalls = () => fetchMock.mock.calls.filter(([url]) => String(url).startsWith("https://api.groq.com/"));

function cookieFrom(res: Response) {
  return res.headers.get("set-cookie")?.split(";")[0] ?? "";
}

describe("production readiness", () => {
  it("is ready only with a cloud provider, Redis, a session secret and the demo enabled", () => {
    expect(productionReadiness(productionEnv()).status).toBe("ready");
    expect(productionReadiness(productionEnv({ PUBLIC_DEMO_ENABLED: "false" })).status).toBe("disabled");
    expect(productionReadiness(productionEnv({ UPSTASH_REDIS_REST_TOKEN: "" })).status).toBe("misconfigured");
    expect(productionReadiness(productionEnv({ SESSION_SECRET: "too-short" })).status).toBe("misconfigured");
    expect(productionReadiness(productionEnv({ GROQ_API_KEY: "" })).status).toBe("misconfigured");
  });

  it("accepts the Vercel Marketplace (KV_*) Redis variable names", () => {
    const env = productionEnv({
      UPSTASH_REDIS_REST_URL: "",
      UPSTASH_REDIS_REST_TOKEN: "",
      KV_REST_API_URL: "https://kv.example.upstash.io",
      KV_REST_API_TOKEN: "kv-token",
    });
    expect(productionReadiness(env).status).toBe("ready");
  });

  it("refuses the mock provider in production", () => {
    expect(productionReadiness(productionEnv({ AI_PROVIDER: "mock" })).status).toBe("misconfigured");
  });

  it("refuses local and private-network inference endpoints in production", () => {
    for (const url of ["http://127.0.0.1:11434", "https://localhost:11434", "https://192.168.1.20", "https://10.0.0.5", "https://my-mac.local"]) {
      expect(productionReadiness(productionEnv({ AI_PROVIDER: "ollama", OLLAMA_BASE_URL: url })).status).toBe("misconfigured");
    }
    expect(
      productionReadiness(
        productionEnv({ AI_PROVIDER: "openai-compatible", HOSTED_AI_BASE_URL: "http://169.254.169.254/v1", HOSTED_AI_API_KEY: "k", AI_MODEL: "m" }),
      ).status,
    ).toBe("misconfigured");
  });

  it("allows Ollama Cloud over https", () => {
    const env = productionEnv({ AI_PROVIDER: "ollama", OLLAMA_BASE_URL: "https://ollama.com", OLLAMA_API_KEY: "k", AI_MODEL: "gpt-oss:20b" });
    expect(productionReadiness(env).status).toBe("ready");
  });

  it("uses tighter limits by default in production", () => {
    const env = productionEnv();
    expect(env.AI_MAX_OUTPUT_TOKENS).toBe(1536);
    expect(env.CHAT_MAX_CONTEXT_CHARS).toBe(8000);
    expect(env.AI_REQUEST_TIMEOUT_MS).toBe(60000);
  });
});

describe("network checks", () => {
  it("classifies endpoints", () => {
    expect(isPrivateEndpoint("http://localhost:3000")).toBe(true);
    expect(isPrivateEndpoint("http://[::1]:11434")).toBe(true);
    expect(isPrivateEndpoint("http://172.20.1.1")).toBe(true);
    expect(isPrivateEndpoint("http://intranet")).toBe(true);
    expect(isPrivateEndpoint("https://api.groq.com/openai/v1")).toBe(false);
    expect(isPrivateEndpoint("https://ollama.com")).toBe(false);
    expect(isPrivateEndpoint("not a url")).toBe(true);
  });
});

describe("guest sessions", () => {
  it("round-trips a signed session and rejects forgeries", () => {
    const { id, cookie } = issueSession(TEST_SESSION_SECRET, true);
    const header = cookie.split(";")[0];
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("Secure");
    expect(readSession(header, TEST_SESSION_SECRET)).toBe(id);
    expect(readSession(header, "a-different-secret-of-sufficient-length!!")).toBeUndefined();
    expect(readSession(`${SESSION_COOKIE}=${id}.forged`, TEST_SESSION_SECRET)).toBeUndefined();
    expect(readSession(`${SESSION_COOKIE}=attacker-chosen`, TEST_SESSION_SECRET)).toBeUndefined();
  });
});

describe("POST /api/chat in production (Groq, fetch stubbed)", () => {
  it("streams a cloud response, issues a guest session and keeps the key server-side", async () => {
    fetchMock.mockResolvedValue(groqStream("Hello from the cloud.", { reasoning: "PRIVATE_REASONING_MARKER" }));
    const res = await handleChatRequest(productionRequest(hi()), productionEnv(), { guard: guardFor(), clientIp: "1.1.1.1" });

    expect(res.status).toBe(200);
    expect(res.headers.get("set-cookie")).toContain(`${SESSION_COOKIE}=`);
    const { text, raw } = await readUIStream(res);
    expect(text).toBe("Hello from the cloud.");
    expect(raw).not.toContain("PRIVATE_REASONING_MARKER");
    expect(raw).not.toContain("gsk_test_fake_key");

    const [[url, init]] = groqCalls();
    expect(String(url)).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer gsk_test_fake_key_for_unit_tests");
    const sent = JSON.parse(String(init?.body));
    expect(sent.model).toBe("openai/gpt-oss-20b");
    expect(sent.reasoning_effort).toBe("low");
    expect(sent.max_tokens).toBe(1536);
    expect(sent.messages[0].content).toContain('"openai/gpt-oss-20b", run by GroqCloud');
  });

  it("ignores client attempts to choose the model or endpoint", async () => {
    fetchMock.mockResolvedValue(groqStream("ok"));
    await handleChatRequest(
      productionRequest(chatBody([{ role: "user", text: "hi" }], { model: "llama-3.3-70b-versatile", baseURL: "http://169.254.169.254" })),
      productionEnv(),
      { guard: guardFor(), clientIp: "1.1.1.1" },
    ).then(readUIStream);
    const [[url, init]] = groqCalls();
    expect(String(url)).toContain("api.groq.com");
    expect(JSON.parse(String(init?.body)).model).toBe("openai/gpt-oss-20b");
  });

  it("explains invalid provider credentials without leaking details", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ error: { message: "Invalid API Key gsk_test", type: "invalid_request_error", code: "invalid_api_key" } }), { status: 401 }),
    );
    const res = await handleChatRequest(productionRequest(hi()), productionEnv(), { guard: guardFor(), clientIp: "1.1.1.1" });
    const { errors, raw } = await readUIStream(res);
    expect(errors[0]).toMatch(/rejected NEXORA's credentials/);
    expect(raw).not.toContain("gsk_test");
  });

  it("explains a provider rate limit and does not retry", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ error: { message: "Rate limit reached", type: "tokens", code: "rate_limit_exceeded" } }), {
        status: 429,
        headers: { "retry-after": "7" },
      }),
    );
    const res = await handleChatRequest(productionRequest(hi()), productionEnv(), { guard: guardFor(), clientIp: "1.1.1.1" });
    const { errors } = await readUIStream(res);
    expect(errors[0]).toMatch(/very busy/);
    expect(groqCalls()).toHaveLength(1);
  });

  it("explains an unavailable model", async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({ error: { message: "The model `x` has been decommissioned", type: "invalid_request_error", code: "model_decommissioned" } }),
        { status: 400 },
      ),
    );
    const res = await handleChatRequest(productionRequest(hi()), productionEnv({ AI_MODEL: "x" }), { guard: guardFor(), clientIp: "1.1.1.1" });
    const { errors } = await readUIStream(res);
    expect(errors[0]).toMatch(/isn't available from the provider/);
  });

  it("times out a provider that never answers", { timeout: 15_000 }, async () => {
    fetchMock.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
        }),
    );
    const res = await handleChatRequest(productionRequest(hi()), productionEnv({ AI_REQUEST_TIMEOUT_MS: "5000" }), {
      guard: guardFor(),
      clientIp: "1.1.1.1",
    });
    const { errors } = await readUIStream(res);
    expect(errors[0]).toMatch(/took too long/);
  });

  it("rejects cross-origin and origin-less requests", async () => {
    const env = productionEnv();
    const evil = await handleChatRequest(productionRequest(hi(), { origin: "https://evil.example" }), env, { guard: guardFor(), clientIp: "1.1.1.1" });
    expect(evil.status).toBe(403);
    const req = new Request("https://nexora.example/api/chat", { method: "POST", headers: { "content-type": "application/json", host: "nexora.example" }, body: hi() });
    expect((await handleChatRequest(req, env, { guard: guardFor(), clientIp: "1.1.1.1" })).status).toBe(403);
    expect(groqCalls()).toHaveLength(0);
  });

  it("rejects oversized input before any limits or provider calls", async () => {
    const guard = guardFor();
    const admit = vi.spyOn(guard, "admit");
    const res = await handleChatRequest(productionRequest(chatBody([{ role: "user", text: "x".repeat(9_000) }])), productionEnv(), { guard, clientIp: "1.1.1.1" });
    expect(res.status).toBe(413);
    expect(admit).not.toHaveBeenCalled();
    expect(groqCalls()).toHaveLength(0);
  });

  it("refuses to run production with a non-persistent (in-memory) guard", async () => {
    const guard = new MemoryUsageGuard(limitsFromEnv(productionEnv()));
    const res = await handleChatRequest(productionRequest(hi()), productionEnv(), { guard, clientIp: "1.1.1.1" });
    expect(res.status).toBe(503);
    expect(groqCalls()).toHaveLength(0);
  });

  it("honours the PUBLIC_DEMO_ENABLED switch", async () => {
    const res = await handleChatRequest(productionRequest(hi()), productionEnv({ PUBLIC_DEMO_ENABLED: "false" }), { guard: guardFor(), clientIp: "1.1.1.1" });
    expect(res.status).toBe(503);
    expect((await res.json()).reason).toBe("disabled");
    expect(groqCalls()).toHaveLength(0);
  });

  it("honours the instant kill switch", async () => {
    const guard = guardFor();
    guard.disabled = true;
    const res = await handleChatRequest(productionRequest(hi()), productionEnv(), { guard, clientIp: "1.1.1.1" });
    expect(res.status).toBe(503);
    expect((await res.json()).error).toMatch(/switched off/);
    expect(groqCalls()).toHaveLength(0);
  });

  it("fails closed when rate-limit storage is unavailable", async () => {
    const guard = guardFor();
    guard.failing = true;
    const res = await handleChatRequest(productionRequest(hi()), productionEnv(), { guard, clientIp: "1.1.1.1" });
    expect(res.status).toBe(503);
    expect((await res.json()).reason).toBe("unavailable");
    expect(groqCalls()).toHaveLength(0);
  });
});

describe("public usage limits", () => {
  it("limits each guest per minute, before calling the provider", async () => {
    fetchMock.mockImplementation(async () => groqStream("ok"));
    const env = productionEnv();
    const guard = guardFor(env);
    let cookie = "";
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      const res = await handleChatRequest(productionRequest(hi(), cookie ? { cookie } : {}), env, { guard, clientIp: "2.2.2.2" });
      cookie ||= cookieFrom(res);
      statuses.push(res.status);
      if (res.status === 200) await readUIStream(res); // completes and releases the guest lock
      else {
        expect(res.headers.get("retry-after")).toBeTruthy();
        expect((await res.json()).reason).toBe("guest-limit");
      }
    }
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
    expect(groqCalls()).toHaveLength(5);
  });

  it("limits by IP even when the cookie is dropped each time", async () => {
    fetchMock.mockImplementation(async () => groqStream("ok"));
    const env = productionEnv({ RATE_LIMIT_IP_PER_MINUTE: "3" });
    const guard = guardFor(env);
    const statuses: number[] = [];
    for (let i = 0; i < 4; i++) {
      const res = await handleChatRequest(productionRequest(hi()), env, { guard, clientIp: "3.3.3.3" });
      statuses.push(res.status);
      if (res.ok) await readUIStream(res);
    }
    expect(statuses).toEqual([200, 200, 200, 429]);
  });

  it("enforces an application-wide request ceiling across different guests", async () => {
    fetchMock.mockImplementation(async () => groqStream("ok"));
    const env = productionEnv({ RATE_LIMIT_GLOBAL_PER_MINUTE: "2" });
    const guard = guardFor(env);
    const statuses: number[] = [];
    for (let i = 0; i < 3; i++) {
      const res = await handleChatRequest(productionRequest(hi()), env, { guard, clientIp: `4.4.4.${i}` });
      statuses.push(res.status);
      if (res.ok) await readUIStream(res);
      else expect((await res.json()).error).toBe("NEXORA has reached its current usage limit. Please try again later.");
    }
    expect(statuses).toEqual([200, 200, 429]);
  });

  it("enforces the application-wide daily token budget", async () => {
    fetchMock.mockImplementation(async () => groqStream("ok"));
    // Each request reserves roughly system prompt/3 + 1,536 output tokens.
    const env = productionEnv({ TOKEN_BUDGET_GLOBAL_PER_DAY: "3000" });
    const guard = guardFor(env);
    const first = await handleChatRequest(productionRequest(hi()), env, { guard, clientIp: "5.5.5.1" });
    expect(first.status).toBe(200);
    await readUIStream(first);
    const second = await handleChatRequest(productionRequest(hi()), env, { guard, clientIp: "5.5.5.2" });
    expect(second.status).toBe(429);
    expect((await second.json()).reason).toBe("global-limit");
  });

  it("reserves TOKEN_RESERVE_OUTPUT instead of the full output cap when configured", async () => {
    fetchMock.mockImplementation(async () => groqStream("ok"));
    // ~900 system tokens + 200 reserved output per request fits twice in 3,000.
    const env = productionEnv({ TOKEN_BUDGET_GLOBAL_PER_DAY: "3000", TOKEN_RESERVE_OUTPUT: "200" });
    const guard = guardFor(env);
    for (const ip of ["8.8.8.1", "8.8.8.2"]) {
      const res = await handleChatRequest(productionRequest(hi()), env, { guard, clientIp: ip });
      expect(res.status).toBe(200);
      await readUIStream(res);
    }
  });

  it("allows only one generation at a time per guest", async () => {
    const guard = guardFor();
    const input = { sessionId: "s1", ip: "6.6.6.6", estimatedTokens: 10 };
    expect((await guard.admit(input)).ok).toBe(true);
    const second = await guard.admit(input);
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.reason).toBe("concurrent");
    await guard.release("s1");
    expect((await guard.admit(input)).ok).toBe(true);
  });

  it("releases the guest lock when the visitor cancels", async () => {
    let releaseCount = 0;
    const guard = guardFor();
    const original = guard.release.bind(guard);
    guard.release = async (id) => {
      releaseCount++;
      return original(id);
    };
    fetchMock.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
        }),
    );
    const controller = new AbortController();
    const req = new Request("https://nexora.example/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://nexora.example", host: "nexora.example" },
      body: hi(),
      signal: controller.signal,
    });
    const res = await handleChatRequest(req, productionEnv(), { guard, clientIp: "7.7.7.7" });
    const reading = res.text().catch(() => "");
    controller.abort();
    await reading;
    await new Promise((r) => setTimeout(r, 50));
    expect(releaseCount).toBeGreaterThanOrEqual(1);
  });

  it("the real Redis guard denies requests when Redis is unreachable", async () => {
    globalThis.fetch = originalFetch;
    const redis = new Redis({ url: "http://127.0.0.1:9", token: "x", retry: { retries: 0 } });
    const guard = new RedisUsageGuard(redis, limitsFromEnv(productionEnv()));
    const result = await guard.admit({ sessionId: "s", ip: "1.2.3.4", estimatedTokens: 10 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("unavailable");
  });
});
