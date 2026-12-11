import { parseEnv, type ServerEnv } from "@/lib/env";

export function testEnv(overrides: Record<string, string> = {}): ServerEnv {
  return parseEnv({ AI_PROVIDER: "mock", APP_MODE: "local", ...overrides });
}

export function chatBody(messages: { role: string; text: string }[], extra: Record<string, unknown> = {}) {
  return JSON.stringify({
    id: "test-chat",
    messages: messages.map((m, i) => ({ id: `m${i}`, role: m.role, parts: [{ type: "text", text: m.text }] })),
    ...extra,
  });
}

export function chatRequest(body: string) {
  return new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });
}

/** Reads a UI message stream response and returns the concatenated text and any error text. */
export async function readUIStream(res: Response) {
  const raw = await res.text();
  let text = "";
  const errors: string[] = [];
  const types: string[] = [];
  for (const line of raw.split("\n")) {
    if (!line.startsWith("data: ") || line === "data: [DONE]") continue;
    const chunk = JSON.parse(line.slice(6)) as { type: string; delta?: string; errorText?: string };
    types.push(chunk.type);
    if (chunk.type === "text-delta") text += chunk.delta ?? "";
    if (chunk.type === "error") errors.push(chunk.errorText ?? "");
  }
  return { text, errors, types, raw };
}

export const TEST_SESSION_SECRET = "test-session-secret-0123456789abcdef-not-real";
export const PROD_ORIGIN = "https://nexora.example";

/** A complete, valid production configuration using the Groq provider with a fake key. */
export function productionEnv(overrides: Record<string, string> = {}): ServerEnv {
  return parseEnv({
    APP_MODE: "production",
    AI_PROVIDER: "groq",
    GROQ_API_KEY: "gsk_test_fake_key_for_unit_tests",
    UPSTASH_REDIS_REST_URL: "https://redis.example.upstash.io",
    UPSTASH_REDIS_REST_TOKEN: "fake-redis-token",
    SESSION_SECRET: TEST_SESSION_SECRET,
    PUBLIC_DEMO_ENABLED: "true",
    ...overrides,
  });
}

export function productionRequest(body: string, headers: Record<string, string> = {}) {
  return new Request(`${PROD_ORIGIN}/api/chat`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: PROD_ORIGIN, host: "nexora.example", ...headers },
    body,
  });
}

/** Builds a Groq (OpenAI-compatible) streaming response. */
export function groqStream(text: string, options: { reasoning?: string; finish?: string } = {}) {
  const chunk = (delta: Record<string, unknown>, finish: string | null = null) =>
    `data: ${JSON.stringify({
      id: "chatcmpl-test",
      object: "chat.completion.chunk",
      created: 1,
      model: "openai/gpt-oss-20b",
      choices: [{ index: 0, delta, finish_reason: finish }],
    })}\n\n`;
  const parts = [chunk({ role: "assistant", content: "" })];
  if (options.reasoning) parts.push(chunk({ reasoning: options.reasoning }));
  for (const word of text.split(/(?<= )/)) parts.push(chunk({ content: word }));
  parts.push(chunk({}, options.finish ?? "stop"));
  parts.push("data: [DONE]\n\n");
  return new Response(parts.join(""), { status: 200, headers: { "content-type": "text/event-stream" } });
}
