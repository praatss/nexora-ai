import "server-only";
import type { ServerEnv } from "@/lib/env";

export type ProviderStatus = "ready" | "unreachable" | "model-missing" | "mock" | "unchecked";

/**
 * Checks whether the configured model can actually be used.
 * Only Ollama is probed; hosted providers are not called (that would cost money).
 */
export async function checkProviderStatus(env: ServerEnv): Promise<ProviderStatus> {
  if (env.AI_PROVIDER === "mock") return "mock";
  if (env.AI_PROVIDER !== "ollama") return "unchecked";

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
