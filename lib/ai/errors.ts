import { APICallError } from "ai";
import { ConfigError } from "@/lib/env";

/**
 * Maps provider and configuration errors to messages that are safe and useful
 * to show in the chat. Never include URLs, keys or raw provider bodies.
 */
export function describeChatError(error: unknown, ctx: { provider: string; modelId: string }): string {
  if (error instanceof ConfigError) {
    return "NEXORA's server configuration is incomplete. Check the server logs and your .env.local file.";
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
    return "The AI provider is rate-limiting requests right now. Wait a moment and try again.";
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
    current = (current as { cause?: unknown }).cause;
  }
  return chain;
}
