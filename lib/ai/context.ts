import type { PlainMessage } from "@/lib/validation/chat";

export interface ContextLimits {
  maxMessages: number;
  maxChars: number;
}

/**
 * Short-term memory: keep the most recent turns that fit within the limits.
 *
 * Always keeps the latest message. Older turns are dropped from the front, and
 * the window is trimmed so it starts with a user turn (some chat templates
 * misbehave when the history opens with an assistant message).
 */
export function selectContextWindow(messages: PlainMessage[], limits: ContextLimits): PlainMessage[] {
  if (messages.length === 0) return [];

  const selected: PlainMessage[] = [];
  let chars = 0;
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    const isLatest = i === messages.length - 1;
    if (!isLatest && (selected.length >= limits.maxMessages || chars + message.content.length > limits.maxChars)) {
      break;
    }
    selected.unshift(message);
    chars += message.content.length;
  }

  while (selected.length > 1 && selected[0].role !== "user") {
    selected.shift();
  }
  return selected;
}
