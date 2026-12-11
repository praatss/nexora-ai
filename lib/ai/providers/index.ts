import "server-only";
import { createGroq } from "@ai-sdk/groq";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { LanguageModel } from "ai";
import { ConfigError, type ServerEnv } from "@/lib/env";
import { isPrivateEndpoint } from "@/lib/security/network";
import { createMockModel } from "./mock";

/**
 * Model provider layer.
 *
 * Provider choice, endpoints and model IDs are controlled exclusively by
 * server environment variables. The browser can never supply an endpoint,
 * model ID or credential.
 */

export type ProviderId = ServerEnv["AI_PROVIDER"];

/** Default Groq model: fast, Apache-2.0, production (not preview) on GroqCloud. */
export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-20b";

export interface ProviderCapabilities {
  streaming: boolean;
  tools: boolean;
  vision: boolean;
  /** Model emits a separate reasoning channel that we must not show as the answer. */
  reasoningChannel: boolean;
}

export interface ResolvedProvider {
  id: ProviderId;
  label: string;
  /** Who runs the model, for honest attribution (e.g. "GroqCloud"). */
  host: string;
  modelId: string;
  capabilities: ProviderCapabilities;
  /** True when responses are not produced by a real AI model. */
  isMock: boolean;
  /** True when inference runs on a remote service rather than this machine. */
  isCloud: boolean;
  model: LanguageModel;
  /** Provider-specific request options (e.g. reasoning effort). */
  providerOptions?: Record<string, Record<string, string>>;
}

/** Public-safe description of the active provider (no URLs, no keys). */
export interface ProviderInfo {
  id: ProviderId;
  label: string;
  host: string;
  modelId: string;
  capabilities: ProviderCapabilities;
  isMock: boolean;
  isCloud: boolean;
}

export function toProviderInfo(p: ResolvedProvider): ProviderInfo {
  return {
    id: p.id,
    label: p.label,
    host: p.host,
    modelId: p.modelId,
    capabilities: p.capabilities,
    isMock: p.isMock,
    isCloud: p.isCloud,
  };
}

function assertProductionEndpoint(env: ServerEnv, url: string, name: string) {
  if (env.APP_MODE !== "production") return;
  if (!url.startsWith("https://") || isPrivateEndpoint(url)) {
    throw new ConfigError(`${name} must be a public https endpoint in production (local and private-network endpoints are refused).`);
  }
}

export function resolveProvider(env: ServerEnv): ResolvedProvider {
  switch (env.AI_PROVIDER) {
    case "groq": {
      if (!env.GROQ_API_KEY) throw new ConfigError("AI_PROVIDER=groq requires GROQ_API_KEY.");
      const groq = createGroq({ apiKey: env.GROQ_API_KEY });
      const modelId = env.AI_MODEL ?? DEFAULT_GROQ_MODEL;
      return {
        id: "groq",
        label: "GroqCloud",
        host: "GroqCloud",
        modelId,
        capabilities: { streaming: true, tools: false, vision: false, reasoningChannel: true },
        isMock: false,
        isCloud: true,
        model: groq(modelId),
        providerOptions: { groq: { reasoningEffort: env.AI_REASONING_EFFORT } },
      };
    }

    case "ollama": {
      assertProductionEndpoint(env, env.OLLAMA_BASE_URL, "OLLAMA_BASE_URL");
      const cloud = !isPrivateEndpoint(env.OLLAMA_BASE_URL);
      // Ollama exposes an OpenAI-compatible API under /v1 (locally and on Ollama Cloud).
      const ollama = createOpenAICompatible({
        name: "ollama",
        baseURL: `${env.OLLAMA_BASE_URL.replace(/\/+$/, "")}/v1`,
        apiKey: env.OLLAMA_API_KEY,
      });
      const modelId = env.AI_MODEL ?? env.OLLAMA_MODEL;
      return {
        id: "ollama",
        label: cloud ? "Ollama Cloud" : "Ollama (local)",
        host: cloud ? "Ollama Cloud" : "this computer (Ollama)",
        modelId,
        capabilities: { streaming: true, tools: false, vision: false, reasoningChannel: true },
        isMock: false,
        isCloud: cloud,
        model: ollama.chatModel(modelId),
      };
    }

    case "openai-compatible": {
      if (!env.HOSTED_AI_BASE_URL || !env.AI_MODEL || !env.HOSTED_AI_API_KEY) {
        throw new ConfigError(
          "AI_PROVIDER=openai-compatible requires HOSTED_AI_BASE_URL, AI_MODEL and HOSTED_AI_API_KEY.",
        );
      }
      assertProductionEndpoint(env, env.HOSTED_AI_BASE_URL, "HOSTED_AI_BASE_URL");
      const hosted = createOpenAICompatible({
        name: "hosted",
        baseURL: env.HOSTED_AI_BASE_URL,
        apiKey: env.HOSTED_AI_API_KEY,
      });
      return {
        id: "openai-compatible",
        label: "Hosted model",
        host: "a hosted inference provider",
        modelId: env.AI_MODEL,
        capabilities: { streaming: true, tools: false, vision: false, reasoningChannel: true },
        isMock: false,
        isCloud: true,
        model: hosted.chatModel(env.AI_MODEL),
      };
    }

    case "mock": {
      if (env.APP_MODE !== "local") {
        throw new ConfigError("The mock provider is only available when APP_MODE=local.");
      }
      return {
        id: "mock",
        label: "Mock provider (testing only — not AI)",
        host: "a test double",
        modelId: "mock",
        capabilities: { streaming: true, tools: false, vision: false, reasoningChannel: false },
        isMock: true,
        isCloud: false,
        model: createMockModel(),
      };
    }
  }
}
