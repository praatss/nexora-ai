import "server-only";
import { createUIMessageStreamResponse, streamText, toUIMessageStream } from "ai";
import { appConfig } from "@/config/app.config";
import { getAgent } from "@/lib/ai/agents/profiles";
import { buildSystemPrompt } from "@/lib/ai/agents/system-prompt";
import { selectContextWindow } from "@/lib/ai/context";
import { describeChatError } from "@/lib/ai/errors";
import { resolveProvider } from "@/lib/ai/providers";
import { ConfigError, type ServerEnv } from "@/lib/env";
import { chatRequestSchema, toPlainMessages } from "@/lib/validation/chat";

const MAX_BODY_BYTES = 1_000_000;

function jsonError(status: number, error: string, extra: Record<string, unknown> = {}) {
  return Response.json({ error, ...extra }, { status });
}

/**
 * Handles one chat turn: validate → pick agent → assemble context → stream.
 * Kept separate from the route file so it can be tested without Next.js.
 */
export async function handleChatRequest(req: Request, env: ServerEnv): Promise<Response> {
  // Hosted mode needs accounts, persistent rate limiting and abuse protection,
  // which arrive in Milestones 4 and 6. Until then, fail closed.
  if (env.APP_MODE === "hosted") {
    return jsonError(
      503,
      "Hosted mode is not available yet: authentication and rate limiting must be configured first. See docs/DEPLOYMENT.md.",
    );
  }

  // Requiring JSON forces browsers to send a CORS preflight for cross-site
  // requests, so other websites can't silently drive the local model.
  const contentType = req.headers.get("content-type") ?? "";
  if (!/^application\/json\b/i.test(contentType)) {
    return jsonError(415, "Requests must be sent as application/json.");
  }

  const contentLength = Number(req.headers.get("content-length") ?? 0);
  if (contentLength > MAX_BODY_BYTES) return jsonError(413, "Request is too large.");

  let raw: unknown;
  try {
    const text = await req.text();
    if (text.length > MAX_BODY_BYTES) return jsonError(413, "Request is too large.");
    raw = JSON.parse(text);
  } catch {
    return jsonError(400, "Request body must be valid JSON.");
  }

  const parsed = chatRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return jsonError(400, "Invalid chat request.", {
      issues: parsed.error.issues.slice(0, 5).map((i) => `${i.path.join(".")}: ${i.message}`),
    });
  }

  const messages = toPlainMessages(parsed.data.messages);
  const latest = messages.at(-1);
  if (!latest || latest.role !== "user") {
    return jsonError(400, "The last message must be a non-empty user message.");
  }
  if (latest.content.length > env.CHAT_MAX_INPUT_CHARS) {
    return jsonError(413, `Messages are limited to ${env.CHAT_MAX_INPUT_CHARS.toLocaleString("en-AU")} characters.`);
  }

  let provider;
  try {
    provider = resolveProvider(env);
  } catch (error) {
    if (error instanceof ConfigError) {
      console.error("[chat] configuration error:", error.message);
      return jsonError(500, describeChatError(error, { provider: env.AI_PROVIDER, modelId: "" }));
    }
    throw error;
  }

  const agent = getAgent(parsed.data.agentId);
  const system = buildSystemPrompt(agent, {
    now: new Date(),
    timeZone: appConfig.defaultTimeZone,
    enabledCapabilities: [],
  });
  const context = selectContextWindow(messages, {
    maxMessages: env.CHAT_MAX_HISTORY_MESSAGES,
    maxChars: env.CHAT_MAX_CONTEXT_CHARS,
  });

  const result = streamText({
    model: provider.model,
    system,
    messages: context,
    temperature: agent.temperature ?? env.AI_TEMPERATURE,
    maxOutputTokens: env.AI_MAX_OUTPUT_TOKENS,
    maxRetries: 1,
    // Stops generation when the user presses Stop / closes the tab, or on timeout.
    abortSignal: AbortSignal.any([req.signal, AbortSignal.timeout(env.AI_REQUEST_TIMEOUT_MS)]),
    onError: ({ error }) => {
      console.error("[chat] generation error:", error instanceof Error ? error.message : error);
    },
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      // Model "thinking" is private working, not part of the answer.
      sendReasoning: false,
      // Lets the UI explain truncated or empty answers (e.g. thinking used the whole budget).
      messageMetadata: ({ part }) => (part.type === "finish" ? { finishReason: part.finishReason } : undefined),
      onError: (error) =>
        describeChatError(error, { provider: provider.id, modelId: provider.modelId }),
    }),
  });
}
