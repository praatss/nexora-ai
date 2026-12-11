import "server-only";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { LanguageModel } from "ai";
import { ConfigError, type ServerEnv } from "@/lib/env";
import { createMockModel } from "./mock";

/**
 * Model provider layer.
 *
 * Provider choice and endpoints are controlled exclusively by server
 * environment variables. The browser can never supply an endpoint, model ID
 * or credential.
 */

export type ProviderId = ServerEnv["AI_PROVIDER"];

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
  modelId: string;
  capabilities: ProviderCapabilities;
  /** True when responses are not produced by a real AI model. */
  isMock: boolean;
  model: LanguageModel;
}

/** Public-safe description of the active provider (no URLs, no keys). */
export interface ProviderInfo {
  id: ProviderId;
  label: string;
  modelId: string;
  capabilities: ProviderCapabilities;
  isMock: boolean;
}

export function toProviderInfo(p: ResolvedProvider): ProviderInfo {
  return {
    id: p.id,
    label: p.label,
    modelId: p.modelId,
    capabilities: p.capabilities,
    isMock: p.isMock,
  };
}

export function resolveProvider(env: ServerEnv): ResolvedProvider {
  switch (env.AI_PROVIDER) {
    case "ollama": {
      // Ollama exposes an OpenAI-compatible API under /v1.
      const ollama = createOpenAICompatible({
        name: "ollama",
        baseURL: `${env.OLLAMA_BASE_URL.replace(/\/+$/, "")}/v1`,
      });
      return {
        id: "ollama",
        label: "Ollama (local)",
        modelId: env.OLLAMA_MODEL,
        // Conservative defaults: tool calling is not used until Milestone 3 and
        // varies by model, so it is reported as unavailable for now.
        capabilities: { streaming: true, tools: false, vision: false, reasoningChannel: true },
        isMock: false,
        model: ollama.chatModel(env.OLLAMA_MODEL),
      };
    }

    case "openai-compatible": {
      if (!env.HOSTED_AI_BASE_URL || !env.HOSTED_AI_MODEL || !env.HOSTED_AI_API_KEY) {
        throw new ConfigError(
          "AI_PROVIDER=openai-compatible requires HOSTED_AI_BASE_URL, HOSTED_AI_MODEL and HOSTED_AI_API_KEY.",
        );
      }
      const hosted = createOpenAICompatible({
        name: "hosted",
        baseURL: env.HOSTED_AI_BASE_URL,
        apiKey: env.HOSTED_AI_API_KEY,
      });
      return {
        id: "openai-compatible",
        label: "Hosted model",
        modelId: env.HOSTED_AI_MODEL,
        capabilities: { streaming: true, tools: false, vision: false, reasoningChannel: true },
        isMock: false,
        model: hosted.chatModel(env.HOSTED_AI_MODEL),
      };
    }

    case "mock": {
      if (env.APP_MODE !== "local") {
        throw new ConfigError("The mock provider is only available when APP_MODE=local.");
      }
      return {
        id: "mock",
        label: "Mock provider (testing only — not AI)",
        modelId: "mock",
        capabilities: { streaming: true, tools: false, vision: false, reasoningChannel: false },
        isMock: true,
        model: createMockModel(),
      };
    }
  }
}
