import { connection } from "next/server";
import { resolveProvider, toProviderInfo } from "@/lib/ai/providers";
import { checkProviderStatus, loadedContextLength, RECOMMENDED_OLLAMA_CONTEXT } from "@/lib/ai/providers/health";
import { ConfigError, getEnv } from "@/lib/env";

/** Reports which model is configured and whether it is usable. No secrets or URLs. */
export async function GET() {
  await connection();
  try {
    const env = getEnv();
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
      return Response.json({ status: "misconfigured", error: "Server configuration is invalid." }, { status: 500 });
    }
    throw error;
  }
}
