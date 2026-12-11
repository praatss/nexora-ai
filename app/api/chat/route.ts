import { describeChatError } from "@/lib/ai/errors";
import { handleChatRequest } from "@/lib/ai/orchestration/chat";
import { ConfigError, getEnv } from "@/lib/env";

// Groq answers in seconds; this caps cost and frees the guest lock quickly.
export const maxDuration = 60;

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
