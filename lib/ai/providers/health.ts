import "server-only";
import type { ServerEnv } from "@/lib/env";

export type ProviderStatus = "ready" | "unreachable" | "model-missing" | "mock" | "unchecked";

function isLocalOllama(env: ServerEnv) {
  return env.AI_PROVIDER === "ollama" && !env.OLLAMA_API_KEY;
}

/**
 * Checks whether the configured model can actually be used.
 * Only Ollama is probed; hosted providers are not called (that would cost money).
 */
export async function checkProviderStatus(env: ServerEnv): Promise<ProviderStatus> {
  if (env.AI_PROVIDER === "mock") return "mock";
  // Cloud providers are not probed: that would spend quota on every page focus.
  if (!isLocalOllama(env)) return "unchecked";

  try {
    const res = await fetch(`${env.OLLAMA_BASE_URL.replace(/\/+$/, "")}/api/tags`, {
      signal: AbortSignal.timeout(2_000),
      cache: "no-store",
    });
    if (!res.ok) return "unreachable";
    const body = (await res.json()) as { models?: { name?: string; model?: string }[] };
    const wanted = normaliseModelName(env.OLLAMA_MODEL);
    const installed = (body.models ?? []).some(
      (m) => normaliseModelName(m.name ?? m.model ?? "") === wanted,
    );
    return installed ? "ready" : "model-missing";
  } catch {
    return "unreachable";
  }
}

/** Ollama treats `llama3` and `llama3:latest` as the same model. */
export function normaliseModelName(name: string): string {
  return name.includes(":") ? name : `${name}:latest`;
}

/** Below this, a thinking model plus history plus answer will not fit comfortably. */
export const RECOMMENDED_OLLAMA_CONTEXT = 8_192;

/**
 * Context window Ollama allocated for the model, if it is currently loaded.
 * Ollama defaults to a small window (4,096 tokens) unless OLLAMA_CONTEXT_LENGTH
 * is set, and silently drops older tokens when a prompt overflows it.
 */
export async function loadedContextLength(env: ServerEnv): Promise<number | undefined> {
  if (!isLocalOllama(env)) return undefined;
  try {
    const res = await fetch(`${env.OLLAMA_BASE_URL.replace(/\/+$/, "")}/api/ps`, {
      signal: AbortSignal.timeout(2_000),
      cache: "no-store",
    });
    if (!res.ok) return undefined;
    const body = (await res.json()) as { models?: { name?: string; context_length?: number }[] };
    const wanted = normaliseModelName(env.OLLAMA_MODEL);
    const model = (body.models ?? []).find((m) => normaliseModelName(m.name ?? "") === wanted);
    return typeof model?.context_length === "number" ? model.context_length : undefined;
  } catch {
    return undefined;
  }
}
