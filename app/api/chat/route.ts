import { handleChatRequest } from "@/lib/ai/orchestration/chat";
import { getEnv } from "@/lib/env";

export const maxDuration = 300;

export async function POST(req: Request) {
  return handleChatRequest(req, getEnv());
}
