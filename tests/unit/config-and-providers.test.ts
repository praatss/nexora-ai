import { describe, expect, it } from "vitest";
import { ConfigError, parseEnv } from "@/lib/env";
import { resolveProvider, toProviderInfo } from "@/lib/ai/providers";
import { normaliseModelName } from "@/lib/ai/providers/health";

describe("environment configuration", () => {
  it("uses safe local defaults when nothing is set", () => {
    const env = parseEnv({});
    expect(env.APP_MODE).toBe("local");
    expect(env.AI_PROVIDER).toBe("ollama");
    expect(env.OLLAMA_BASE_URL).toBe("http://127.0.0.1:11434");
    expect(env.OLLAMA_MODEL).toBe("qwen3:4b");
    expect(env.PUBLIC_DEMO_ENABLED).toBe(false);
  });

  it("treats empty strings as unset", () => {
    const env = parseEnv({ OLLAMA_MODEL: "", HOSTED_AI_API_KEY: "  " });
    expect(env.OLLAMA_MODEL).toBe("qwen3:4b");
    expect(env.HOSTED_AI_API_KEY).toBeUndefined();
  });

  it("rejects invalid values without echoing secrets", () => {
    expect(() => parseEnv({ AI_PROVIDER: "skynet", HOSTED_AI_API_KEY: "sk-secret-123" })).toThrow(ConfigError);
    try {
      parseEnv({ OLLAMA_BASE_URL: "not a url sk-secret-123" });
    } catch (error) {
      expect((error as Error).message).toContain("OLLAMA_BASE_URL");
      expect((error as Error).message).not.toContain("sk-secret-123");
    }
  });
});

describe("provider resolution", () => {
  it("builds an Ollama provider from server config", () => {
    const provider = resolveProvider(parseEnv({ OLLAMA_MODEL: "llama3.2:3b" }));
    expect(provider.id).toBe("ollama");
    expect(provider.modelId).toBe("llama3.2:3b");
    expect(provider.isMock).toBe(false);
    expect(provider.capabilities.tools).toBe(false);
  });

  it("public provider info never contains endpoints or keys", () => {
    const env = parseEnv({
      AI_PROVIDER: "openai-compatible",
      HOSTED_AI_BASE_URL: "https://inference.example.com/v1",
      HOSTED_AI_MODEL: "some-model",
      HOSTED_AI_API_KEY: "sk-super-secret",
    });
    const info = JSON.stringify(toProviderInfo(resolveProvider(env)));
    expect(info).not.toContain("sk-super-secret");
    expect(info).not.toContain("inference.example.com");
  });

  it("requires full credentials for the hosted provider", () => {
    const env = parseEnv({ AI_PROVIDER: "openai-compatible", HOSTED_AI_MODEL: "x" });
    expect(() => resolveProvider(env)).toThrow(ConfigError);
  });

  it("refuses the mock provider outside local mode", () => {
    const env = parseEnv({ AI_PROVIDER: "mock", APP_MODE: "hosted" });
    expect(() => resolveProvider(env)).toThrow(ConfigError);
  });

  it("labels the mock provider clearly", () => {
    const provider = resolveProvider(parseEnv({ AI_PROVIDER: "mock" }));
    expect(provider.isMock).toBe(true);
    expect(provider.label).toMatch(/not AI/i);
  });

  it("normalises Ollama model tags", () => {
    expect(normaliseModelName("llama3")).toBe("llama3:latest");
    expect(normaliseModelName("qwen3:4b")).toBe("qwen3:4b");
  });
});
