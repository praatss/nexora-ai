import "server-only";
import { ipAddress } from "@vercel/functions";
import { createUIMessageStreamResponse, streamText, toUIMessageStream, type UIMessageChunk } from "ai";
import { appConfig } from "@/config/app.config";
import { getAgent } from "@/lib/ai/agents/profiles";
import { buildSystemPrompt } from "@/lib/ai/agents/system-prompt";
import { selectContextWindow } from "@/lib/ai/context";
import { describeChatError } from "@/lib/ai/errors";
import { resolveProvider } from "@/lib/ai/providers";
import { ConfigError, type ServerEnv } from "@/lib/env";
import { productionReadiness } from "@/lib/security/production";
import { issueSession, readSession } from "@/lib/security/session";
import { getProductionGuard, type UsageGuard } from "@/lib/security/usage-guard";
import { chatRequestSchema, toPlainMessages } from "@/lib/validation/chat";

const MAX_BODY_BYTES = 1_000_000;

export interface ChatDependencies {
  /** Overrides the usage guard (tests). Production otherwise uses Upstash Redis. */
  guard?: UsageGuard;
  /** Overrides client IP detection (tests). */
  clientIp?: string;
}

function jsonError(status: number, error: string, extra: Record<string, unknown> = {}, headers: HeadersInit = {}) {
  return Response.json({ error, ...extra }, { status, headers });
}

/** Only trust the platform-provided IP header when actually running on Vercel. */
function clientIp(req: Request): string {
  if (process.env.VERCEL) return ipAddress(req) ?? "unknown";
  return "local";
}

function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/**
 * Token estimate used to reserve budget before calling the provider.
 * ≈4 characters per token matched production measurements for gpt-oss-20b
 * (2,646-character system prompt → 610 input tokens measured, 662 estimated).
 */
export function estimateTokens(systemChars: number, contextChars: number, outputTokens: number): number {
  return Math.ceil((systemChars + contextChars) / 4) + outputTokens;
}

/**
 * Handles one chat turn:
 *   readiness → transport checks → validate → usage guard → context → stream.
 * Kept separate from the route file so it can be tested without Next.js.
 */
export async function handleChatRequest(req: Request, env: ServerEnv, deps: ChatDependencies = {}): Promise<Response> {
  const production = env.APP_MODE === "production";

  // 1. Production fails closed until every safeguard is configured.
  const readiness = productionReadiness(env);
  if (readiness.status !== "ready") {
    if (readiness.status === "misconfigured") console.error("[chat] production not ready:", readiness.problems.join("; "));
    return jsonError(
      503,
      readiness.status === "disabled"
        ? "NEXORA's public demo is switched off at the moment. Please check back later."
        : "NEXORA isn't available right now. Please try again later.",
      { reason: readiness.status },
    );
  }

  // 2. Transport checks. Requiring JSON forces a CORS preflight for cross-site
  //    requests; in production we additionally require a same-origin Origin header.
  const contentType = req.headers.get("content-type") ?? "";
  if (!/^application\/json\b/i.test(contentType)) {
    return jsonError(415, "Requests must be sent as application/json.");
  }
  if (production && !isSameOrigin(req)) {
    return jsonError(403, "Cross-origin requests are not allowed.");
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

  // 3. Validation (before touching rate-limit storage).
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
    model: { id: provider.modelId, host: provider.host },
  });
  const context = selectContextWindow(messages, {
    maxMessages: env.CHAT_MAX_HISTORY_MESSAGES,
    maxChars: env.CHAT_MAX_CONTEXT_CHARS,
  });

  // 4. Usage guard: guest session + IP + global limits (always in production).
  const responseHeaders = new Headers();
  const guard = deps.guard ?? (production ? getProductionGuard(env) : undefined);
  let sessionId: string | undefined;
  if (production && (!guard || !guard.persistent)) {
    console.error("[chat] production requires a persistent usage guard");
    return jsonError(503, "NEXORA isn't available right now. Please try again later.", { reason: "misconfigured" });
  }
  if (guard) {
    const secret = env.SESSION_SECRET ?? "local-development-only-secret-not-for-production";
    sessionId = readSession(req.headers.get("cookie"), secret);
    if (!sessionId) {
      const issued = issueSession(secret, production);
      sessionId = issued.id;
      responseHeaders.append("set-cookie", issued.cookie);
    }
    const contextChars = context.reduce((n, m) => n + m.content.length, 0);
    const admitted = await guard.admit({
      sessionId,
      ip: deps.clientIp ?? clientIp(req),
      estimatedTokens: estimateTokens(system.length, contextChars, env.TOKEN_RESERVE_OUTPUT ?? env.AI_MAX_OUTPUT_TOKENS),
    });
    if (!admitted.ok) {
      if (admitted.retryAfterSeconds) responseHeaders.set("retry-after", String(admitted.retryAfterSeconds));
      return jsonError(admitted.status, admitted.message, { reason: admitted.reason }, responseHeaders);
    }
  }

  let released = false;
  const release = () => {
    if (released || !guard || !sessionId) return;
    released = true;
    void guard.release(sessionId);
  };

  // 5. Generate. Conversation content is never logged.
  const timeoutSignal = AbortSignal.timeout(env.AI_REQUEST_TIMEOUT_MS);
  const result = streamText({
    model: provider.model,
    system,
    messages: context,
    temperature: agent.temperature ?? env.AI_TEMPERATURE,
    maxOutputTokens: env.AI_MAX_OUTPUT_TOKENS,
    // Retrying a provider rate limit only burns quota and adds delay.
    maxRetries: production ? 0 : 1,
    providerOptions: provider.providerOptions,
    // Stops generation when the user presses Stop / closes the tab, or on timeout.
    abortSignal: AbortSignal.any([req.signal, timeoutSignal]),
    onEnd: ({ totalUsage: u }) => {
      release();
      // Token counts only (never content) so limits can be sized from real usage.
      console.info(
        `[chat] usage input=${u.inputTokens ?? "?"} output=${u.outputTokens ?? "?"} reasoning=${u.outputTokenDetails?.reasoningTokens ?? "?"}`,
      );
    },
    onAbort: release,
    onError: ({ error }) => {
      release();
      console.error("[chat] generation error:", error instanceof Error ? error.name : "unknown");
    },
  });

  const uiStream = toUIMessageStream({
    stream: result.stream,
    // Model "thinking" is private working, not part of the answer.
    sendReasoning: false,
    // Lets the UI explain truncated or empty answers (e.g. thinking used the whole budget).
    messageMetadata: ({ part }) => (part.type === "finish" ? { finishReason: part.finishReason } : undefined),
    onEnd: release,
    onError: (error) => describeChatError(error, { provider: provider.id, modelId: provider.modelId }),
  });

  // A server-side timeout surfaces as an "abort"; show it to the visitor as an error instead.
  const timeoutAware = uiStream.pipeThrough(
    new TransformStream<UIMessageChunk, UIMessageChunk>({
      transform(chunk, controller) {
        if (chunk.type === "abort" && timeoutSignal.aborted && !req.signal.aborted) {
          controller.enqueue({
            type: "error",
            errorText: "The model took too long to respond, so the request was stopped. Try again, or ask for a shorter answer.",
          });
          return;
        }
        controller.enqueue(chunk);
      },
    }),
  );

  return createUIMessageStreamResponse({ headers: responseHeaders, stream: timeoutAware });
}
