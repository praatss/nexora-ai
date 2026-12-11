import { z } from "zod";

/**
 * Validation for the /api/chat request body.
 *
 * The browser sends AI SDK UI messages. We accept only what Milestone 1 needs
 * (text from user and assistant turns) and ignore everything else. Client-sent
 * `system` messages are rejected: the system prompt is built on the server only.
 */

const textPart = z.object({ type: z.literal("text"), text: z.string() });
const otherPart = z.object({ type: z.string() }).loose();

const uiMessage = z.object({
  id: z.string().max(200),
  role: z.enum(["user", "assistant"]),
  parts: z.array(z.union([textPart, otherPart])).max(200),
});

export const chatRequestSchema = z.object({
  id: z.string().min(1).max(200),
  messages: z.array(uiMessage).min(1).max(500),
  agentId: z.string().max(100).optional(),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;

export interface PlainMessage {
  role: "user" | "assistant";
  content: string;
}

/** Collapse validated UI messages to plain text turns, dropping empty ones. */
export function toPlainMessages(messages: ChatRequest["messages"]): PlainMessage[] {
  return messages
    .map((m) => ({
      role: m.role,
      content: m.parts
        .filter((p): p is z.infer<typeof textPart> => p.type === "text" && typeof p.text === "string")
        .map((p) => p.text)
        .join(""),
    }))
    .filter((m) => m.content.trim().length > 0);
}
