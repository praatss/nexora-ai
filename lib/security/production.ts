import "server-only";
import { resolveProvider } from "@/lib/ai/providers";
import { ConfigError, type ServerEnv } from "@/lib/env";

export type ReadinessStatus = "ready" | "disabled" | "misconfigured";

export interface Readiness {
  status: ReadinessStatus;
  /** Operator-facing problems (variable names only, never values). Log these; don't send them to visitors. */
  problems: string[];
}

export const MIN_SESSION_SECRET_LENGTH = 32;

/**
 * Production fails closed: every safeguard must be configured before a single
 * public request reaches the AI provider. Local mode is always "ready".
 */
export function productionReadiness(env: ServerEnv): Readiness {
  if (env.APP_MODE !== "production") return { status: "ready", problems: [] };

  const problems: string[] = [];
  if (env.AI_PROVIDER === "mock") problems.push("AI_PROVIDER=mock is not allowed in production");
  try {
    const provider = resolveProvider(env);
    if (!provider.isCloud) problems.push("production requires a cloud inference provider");
  } catch (error) {
    problems.push(error instanceof ConfigError ? error.message : "provider could not be configured");
  }
  if (!env.REDIS_URL || !env.REDIS_TOKEN) {
    problems.push("rate limiting requires UPSTASH_REDIS_REST_URL/TOKEN (or KV_REST_API_URL/TOKEN)");
  }
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < MIN_SESSION_SECRET_LENGTH) {
    problems.push(`SESSION_SECRET must be at least ${MIN_SESSION_SECRET_LENGTH} characters`);
  }

  if (problems.length > 0) return { status: "misconfigured", problems };
  if (!env.PUBLIC_DEMO_ENABLED) return { status: "disabled", problems: ["PUBLIC_DEMO_ENABLED is not true"] };
  return { status: "ready", problems: [] };
}
