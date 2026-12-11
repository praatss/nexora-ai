import { APICallError } from "ai";
import { ConfigError } from "@/lib/env";

/**
 * Maps provider and configuration errors to messages that are safe and useful
 * to show in the chat. Never include URLs, keys or raw provider bodies.
 */
export function describeChatError(error: unknown, ctx: { provider: string; modelId: string }): string {
  if (error instanceof ConfigError) {
    return "NEXORA's server configuration is incomplete, so it can't answer right now. (Administrators: check the server logs.)";
  }

  const chain = errorChain(error);
  const text = chain.map((e) => `${e.name} ${e.message}`).join(" | ").toLowerCase();

  if (chain.some((e) => e.name === "AbortError" || e.name === "TimeoutError")) {
    return "The model took too long to respond, so the request was stopped. Try again, or ask for a shorter answer.";
  }

  const apiError = chain.find((e): e is APICallError => APICallError.isInstance(e));
  if (apiError?.statusCode === 404 || /model .*not found/.test(text)) {
    return ctx.provider === "ollama"
      ? `The model "${ctx.modelId}" isn't installed in Ollama. Run \`ollama pull ${ctx.modelId}\` and try again.`
      : `The configured model "${ctx.modelId}" was not found by the provider.`;
  }
  if (apiError?.statusCode === 401 || apiError?.statusCode === 403) {
    return "The AI provider rejected NEXORA's credentials. An administrator needs to check the server configuration.";
  }
  if (apiError?.statusCode === 429) {
    return "NEXORA is very busy right now — the AI provider's usage limit was reached. Please try again in a minute.";
  }
  if (apiError?.statusCode === 413) {
    return "This conversation has become too long for the AI model. Please start a new conversation.";
  }
  if (apiError?.statusCode === 400 && /decommission|not supported|does not exist|model/.test(text)) {
    return `The configured model "${ctx.modelId}" isn't available from the provider. An administrator needs to update the model setting.`;
  }
  if (apiError?.statusCode !== undefined && apiError.statusCode >= 500) {
    return "The AI provider is having problems right now. Please try again shortly.";
  }

  if (/econnrefused|fetch failed|cannot connect|connect.*refused|enotfound|socket|network/.test(text)) {
    return ctx.provider === "ollama"
      ? "NEXORA can't reach Ollama. Make sure Ollama is running (open the Ollama app or run `ollama serve`), then retry."
      : "NEXORA can't reach the AI provider right now. Please retry shortly.";
  }

  return "Something went wrong while generating a response. Your conversation is saved — please retry.";
}

function errorChain(error: unknown): Error[] {
  const chain: Error[] = [];
  let current: unknown = error;
  while (current instanceof Error && chain.length < 6) {
    chain.push(current);
    // RetryError keeps the provider error in `lastError` rather than `cause`.
    const next = current as { cause?: unknown; lastError?: unknown };
    current = next.cause ?? next.lastError;
  }
  return chain;
}
