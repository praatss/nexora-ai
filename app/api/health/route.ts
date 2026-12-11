import { connection } from "next/server";
import { resolveProvider, toProviderInfo } from "@/lib/ai/providers";
import { checkProviderStatus, loadedContextLength, RECOMMENDED_OLLAMA_CONTEXT } from "@/lib/ai/providers/health";
import { ConfigError, getEnv } from "@/lib/env";
import { productionReadiness } from "@/lib/security/production";

/**
 * Reports which model is configured and whether chat is available.
 * Never returns URLs, keys or configuration details, and never calls the paid
 * provider or the rate-limit store (it is polled whenever the window regains focus).
 */
export async function GET() {
  await connection();
  try {
    const env = getEnv();

    if (env.APP_MODE === "production") {
      const readiness = productionReadiness(env);
      if (readiness.status === "misconfigured") {
        return Response.json({ mode: "production", status: "misconfigured" }, { status: 503 });
      }
      const provider = toProviderInfo(resolveProvider(env));
      return Response.json({ mode: "production", provider, status: readiness.status });
    }

    const provider = toProviderInfo(resolveProvider(env));
    const [status, contextLength] = await Promise.all([checkProviderStatus(env), loadedContextLength(env)]);
    return Response.json({
      mode: env.APP_MODE,
      provider,
      status,
      contextLength,
      contextWarning: contextLength !== undefined && contextLength < RECOMMENDED_OLLAMA_CONTEXT,
    });
  } catch (error) {
    if (error instanceof ConfigError) {
      return Response.json({ status: "misconfigured" }, { status: 503 });
    }
    throw error;
  }
}
