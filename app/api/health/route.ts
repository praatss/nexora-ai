import { connection } from "next/server";
import { resolveProvider, toProviderInfo } from "@/lib/ai/providers";
import { checkProviderStatus } from "@/lib/ai/providers/health";
import { ConfigError, getEnv } from "@/lib/env";

/** Reports which model is configured and whether it is usable. No secrets or URLs. */
export async function GET() {
  await connection();
  try {
    const env = getEnv();
    const provider = toProviderInfo(resolveProvider(env));
    const status = await checkProviderStatus(env);
    return Response.json({ mode: env.APP_MODE, provider, status });
  } catch (error) {
    if (error instanceof ConfigError) {
      return Response.json({ status: "misconfigured", error: "Server configuration is invalid." }, { status: 500 });
    }
    throw error;
  }
}
