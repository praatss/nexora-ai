"use client";

import { useSyncExternalStore } from "react";
import * as storage from "./conversations";

/**
 * Tiny reactive wrapper around the localStorage conversation index so React
 * components re-render when conversations are saved, renamed or deleted.
 */

type Listener = () => void;
const listeners = new Set<Listener>();
let snapshot: storage.ConversationSummary[] | undefined;
const EMPTY: storage.ConversationSummary[] = [];

function emit(next: storage.ConversationSummary[]) {
  snapshot = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: Listener) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key?.startsWith("nexora:")) emit(storage.listConversations());
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot() {
  snapshot ??= storage.listConversations();
  return snapshot;
}

export function useConversations() {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}

export const conversationStore = {
  save: (c: storage.Conversation) => emit(storage.saveConversation(c)),
  rename: (id: string, title: string) => emit(storage.renameConversation(id, title)),
  remove: (id: string) => emit(storage.deleteConversation(id)),
  removeAll: () => emit(storage.deleteAllConversations()),
  load: storage.loadConversation,
};
