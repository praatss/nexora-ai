import "server-only";
import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";

/**
 * Deterministic mock model for automated tests and UI development.
 *
 * Every response is prefixed with a clear label so it can never be mistaken
 * for a real AI answer. It is refused outside APP_MODE=local.
 *
 * Test hooks (in the user message):
 *   `mock:error`     — the model fails, to exercise error handling end to end.
 *   `mock:reasoning` — the model emits a private reasoning channel first, to
 *                      prove reasoning is never streamed to the browser.
 *   `mock:length`    — the model "thinks" and hits the token limit before
 *                      producing any answer text.
 */

export const MOCK_LABEL = "[Mock provider — not a real AI response]";

interface PromptLike {
  role: string;
  content: string | ReadonlyArray<{ type: string; text?: string }>;
}

function lastUserText(prompt: ReadonlyArray<PromptLike>): string {
  const message = prompt.findLast((m) => m.role === "user");
  if (!message) return "";
  if (typeof message.content === "string") return message.content;
  return message.content.map((part) => (part.type === "text" ? (part.text ?? "") : "")).join("");
}

const usage = {
  inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 1, text: 1, reasoning: undefined },
};

export function createMockModel() {
  return new MockLanguageModelV4({
    provider: "mock",
    modelId: "mock",
    doStream: async (options) => {
      const text = lastUserText(options.prompt);
      if (text.includes("mock:error")) {
        throw new Error("Mock provider failure requested by test.");
      }
      if (text.includes("mock:length")) {
        return {
          stream: simulateReadableStream({
            chunks: [
              { type: "reasoning-start" as const, id: "r1" },
              { type: "reasoning-delta" as const, id: "r1", delta: "thinking…" },
              { type: "reasoning-end" as const, id: "r1" },
              {
                type: "finish" as const,
                finishReason: { unified: "length" as const, raw: "length" },
                logprobs: undefined,
                usage,
              },
            ],
          }),
        };
      }
      const reply = `${MOCK_LABEL}\n\nYou said: **${text.slice(0, 200)}**\n\nThis deterministic reply exists so the interface can be tested without a model.`;
      const words = reply.split(/(?<= )/);
      return {
        stream: simulateReadableStream({
          initialDelayInMs: 50,
          chunkDelayInMs: 15,
          chunks: [
            ...(text.includes("mock:reasoning")
              ? [
                  { type: "reasoning-start" as const, id: "r1" },
                  { type: "reasoning-delta" as const, id: "r1", delta: "PRIVATE_REASONING_MARKER" },
                  { type: "reasoning-end" as const, id: "r1" },
                ]
              : []),
            { type: "text-start" as const, id: "t1" },
            ...words.map((delta) => ({ type: "text-delta" as const, id: "t1", delta })),
            { type: "text-end" as const, id: "t1" },
            {
              type: "finish" as const,
              finishReason: { unified: "stop" as const, raw: undefined },
              logprobs: undefined,
              usage,
            },
          ],
        }),
      };
    },
  });
}
