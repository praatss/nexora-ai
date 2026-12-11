"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { LogoTile } from "@/components/brand/logo";
import { generalAssistant } from "@/lib/ai/agents/profiles";
import type { ProviderHealth } from "@/lib/hooks/use-provider-status";
import { conversationStore } from "@/lib/storage/conversation-store";
import { deriveTitle, messageText } from "@/lib/storage/conversations";
import { Composer } from "./composer";
import { Message } from "./message";
import { Welcome } from "./welcome";

/** Must match the server default for CHAT_MAX_INPUT_CHARS; the server enforces the real limit. */
const CLIENT_MAX_INPUT_CHARS = 8_000;

/** Turns transport errors (which may carry a JSON body) into readable text. */
export function readableError(error: Error): string {
  try {
    const parsed = JSON.parse(error.message) as { error?: unknown };
    if (typeof parsed.error === "string") return parsed.error;
  } catch {
    /* not JSON */
  }
  if (/failed to fetch|networkerror|load failed/i.test(error.message)) {
    return "Couldn't reach NEXORA. Check your internet connection and try again.";
  }
  return error.message || "Something went wrong. Please retry.";
}

interface ChatSessionProps {
  conversationId: string;
  health: ProviderHealth;
  /** Called after each response so model status (e.g. context window) stays current. */
  onResponseSettled?: () => void;
}

export function ChatSession({ conversationId, health, onResponseSettled }: ChatSessionProps) {
  const agent = generalAssistant;
  const initial = useMemo(() => conversationStore.load(conversationId), [conversationId]);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);

  const { messages, sendMessage, regenerate, stop, status, error, clearError } = useChat({
    id: conversationId,
    messages: initial?.messages,
    transport: useMemo(
      () => new DefaultChatTransport({ api: "/api/chat", body: { agentId: agent.id } }),
      [agent.id],
    ),
    experimental_throttle: 50,
    onFinish: () => onResponseSettled?.(),
  });

  const isBusy = status === "submitted" || status === "streaming";
  const last = messages.at(-1);
  const waitingForText = isBusy && (last?.role !== "assistant" || messageText(last).length === 0);

  // Persist when the conversation settles, and at most once a second while
  // streaming so a reload mid-response keeps the partial answer.
  const lastStreamingSave = useRef(0);
  useEffect(() => {
    if (messages.length === 0) return;
    if (status === "streaming") {
      if (Date.now() - lastStreamingSave.current < 1_000) return;
      lastStreamingSave.current = Date.now();
    }
    const existing = conversationStore.load(conversationId);
    conversationStore.save({
      id: conversationId,
      title: existing?.title ?? deriveTitle(messages),
      createdAt: existing?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
      agentId: agent.id,
      messages,
    });
  }, [messages, status, conversationId, agent.id]);

  // Auto-scroll while the user is at the bottom.
  useEffect(() => {
    const el = scrollRef.current;
    if (el && messages.length > 0 && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages, status]);

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isBusy) return;
    clearError();
    stickToBottom.current = true;
    setInput("");
    void sendMessage({ text: trimmed });
  };

  const modelBlocked = health.status === "unreachable" || health.status === "model-missing";
  const capabilityNote = health.provider?.isMock ? "Mock provider — responses are not AI" : "Conversation only · no web access";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={scrollRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className="scrollbar-thin flex min-h-0 flex-1 flex-col overflow-y-auto"
      >
        {messages.length === 0 ? (
          <Welcome onPick={send} />
        ) : (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-7 px-4 py-6 sm:py-10" aria-live="polite">
            {messages.map((m, i) => (
              <Message
                key={m.id}
                message={m}
                isStreaming={status === "streaming" && i === messages.length - 1 && m.role === "assistant"}
                isLastAssistant={i === messages.length - 1 && m.role === "assistant"}
                canAct={!isBusy}
                onRegenerate={() => {
                  clearError();
                  void regenerate();
                }}
                onEdit={(messageId, text) => {
                  clearError();
                  void sendMessage({ text, messageId });
                }}
              />
            ))}

            {waitingForText && (
              <div className="flex items-center gap-3" role="status" data-testid="thinking-indicator">
                <LogoTile className="size-7 animate-pulse" />
                <span className="flex items-center gap-1 text-sm text-muted-foreground">
                  Thinking
                  <span className="flex gap-0.5" aria-hidden="true">
                    <span className="size-1 animate-bounce rounded-full bg-current [animation-delay:-0.3s]" />
                    <span className="size-1 animate-bounce rounded-full bg-current [animation-delay:-0.15s]" />
                    <span className="size-1 animate-bounce rounded-full bg-current" />
                  </span>
                </span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                data-testid="chat-error"
                className="flex items-start gap-3 rounded-xl border border-danger/40 bg-danger/10 p-4 text-sm"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />
                <div className="flex-1">
                  <p className="font-medium">The response couldn&apos;t be completed</p>
                  <p className="mt-1 text-muted-foreground">{readableError(error)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    clearError();
                    void regenerate();
                  }}
                  className="flex shrink-0 items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 font-medium hover:bg-muted"
                >
                  <RotateCcw className="size-3.5" /> Retry
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4 sm:pb-4">
        {health.status === "disabled" && (
          <p role="status" className="mx-auto mb-2 max-w-3xl rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs">
            NEXORA&apos;s public demo is switched off at the moment, so new messages won&apos;t be answered. Please check back later.
          </p>
        )}
        {modelBlocked && (
          <p role="status" className="mx-auto mb-2 max-w-3xl rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs">
            {health.status === "unreachable"
              ? "Ollama isn't reachable. Start it (open the Ollama app or run `ollama serve`) — messages will fail until it's running."
              : `The model "${health.provider?.modelId}" isn't installed. Run \`ollama pull ${health.provider?.modelId}\`.`}
          </p>
        )}
        {!modelBlocked && health.contextWarning && (
          <p role="status" className="mx-auto mb-2 max-w-3xl rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs">
            Ollama is giving this model only {health.contextLength?.toLocaleString("en-AU")} tokens of context, so long
            conversations will lose earlier messages. Restart Ollama with <code>OLLAMA_CONTEXT_LENGTH=16384</code> (see
            docs/SETUP.md).
          </p>
        )}
        <Composer
          value={input}
          onChange={setInput}
          onSubmit={() => send(input)}
          onStop={() => void stop()}
          isBusy={isBusy}
          maxChars={CLIENT_MAX_INPUT_CHARS}
          agentName={agent.name}
          capabilityNote={capabilityNote}
        />
      </div>
    </div>
  );
}
