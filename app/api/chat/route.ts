import { describeChatError } from "@/lib/ai/errors";
import { handleChatRequest } from "@/lib/ai/orchestration/chat";
import { ConfigError, getEnv } from "@/lib/env";

export const maxDuration = 300;

export async function POST(req: Request) {
  let env;
  try {
    env = getEnv();
  } catch (error) {
    if (error instanceof ConfigError) {
      console.error("[chat] configuration error:", error.message);
      return Response.json({ error: describeChatError(error, { provider: "", modelId: "" }) }, { status: 500 });
    }
    throw error;
  }
  return handleChatRequest(req, env);
}
