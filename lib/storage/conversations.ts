import type { UIMessage } from "ai";

/**
 * Local development persistence for conversations (browser localStorage).
 *
 * This is deliberately simple and single-user: data stays in this browser on
 * this computer. Milestone 4 replaces it with an authenticated hosted database.
 * Every access is wrapped in try/catch because storage can be unavailable
 * (private windows, blocked site data) and the app must still work without it.
 */

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  agentId: string;
  messages: UIMessage[];
}

export type ConversationSummary = Omit<Conversation, "messages">;

const INDEX_KEY = "nexora:conversations";
const itemKey = (id: string) => `nexora:conversation:${id}`;
export const MAX_TITLE_LENGTH = 80;

function read<T>(key: string): T | undefined {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : undefined;
  } catch {
    return undefined;
  }
}

function write(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function remove(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* storage unavailable — nothing to remove */
  }
}

export function listConversations(): ConversationSummary[] {
  const index = read<ConversationSummary[]>(INDEX_KEY);
  if (!Array.isArray(index)) return [];
  return index
    .filter((c) => c && typeof c.id === "string")
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function loadConversation(id: string): Conversation | undefined {
  const conversation = read<Conversation>(itemKey(id));
  return conversation && Array.isArray(conversation.messages) ? conversation : undefined;
}

export function saveConversation(conversation: Conversation): ConversationSummary[] {
  write(itemKey(conversation.id), conversation);
  const summary: ConversationSummary = {
    id: conversation.id,
    title: conversation.title,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
    agentId: conversation.agentId,
  };
  const index = listConversations().filter((c) => c.id !== conversation.id);
  index.unshift(summary);
  write(INDEX_KEY, index);
  return listConversations();
}

export function renameConversation(id: string, title: string): ConversationSummary[] {
  const conversation = loadConversation(id);
  const cleanTitle = title.trim().slice(0, MAX_TITLE_LENGTH);
  if (!conversation || !cleanTitle) return listConversations();
  return saveConversation({ ...conversation, title: cleanTitle });
}

export function deleteConversation(id: string): ConversationSummary[] {
  remove(itemKey(id));
  write(
    INDEX_KEY,
    listConversations().filter((c) => c.id !== id),
  );
  return listConversations();
}

export function deleteAllConversations(): ConversationSummary[] {
  for (const c of listConversations()) remove(itemKey(c.id));
  remove(INDEX_KEY);
  return [];
}

export function messageText(message: UIMessage): string {
  return message.parts
    .map((part) => (part.type === "text" ? part.text : ""))
    .join("");
}

/**
 * Deterministic title from the first user message — no extra model call.
 */
export function deriveTitle(messages: UIMessage[]): string {
  const first = messages.find((m) => m.role === "user");
  const text = first ? messageText(first).replace(/\s+/g, " ").trim() : "";
  if (!text) return "New conversation";
  if (text.length <= 48) return text;
  const cut = text.slice(0, 48);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 24 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

export function toMarkdown(conversation: Pick<Conversation, "title" | "messages" | "createdAt">, appName: string): string {
  const lines = [
    `# ${conversation.title}`,
    "",
    `_Exported from ${appName} on ${new Date().toLocaleString("en-AU")}. Conversation started ${new Date(conversation.createdAt).toLocaleString("en-AU")}._`,
    "",
  ];
  for (const message of conversation.messages) {
    const text = messageText(message).trim();
    if (!text) continue;
    lines.push(`## ${message.role === "user" ? "You" : appName}`, "", text, "");
  }
  return lines.join("\n");
}

export function toPlainText(conversation: Pick<Conversation, "title" | "messages">, appName: string): string {
  const blocks = [conversation.title, "=".repeat(Math.min(conversation.title.length, 80))];
  for (const message of conversation.messages) {
    const text = messageText(message).trim();
    if (text) blocks.push(`${message.role === "user" ? "You" : appName}:\n${text}`);
  }
  return blocks.join("\n\n") + "\n";
}

export function newConversationId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
