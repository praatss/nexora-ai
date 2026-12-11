"use client";

import {
  Check,
  Download,
  FileText,
  MessageSquare,
  Moon,
  MoreHorizontal,
  PanelLeftClose,
  Pencil,
  Plus,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { appConfig } from "@/config/app.config";
import type { ProviderHealth } from "@/lib/hooks/use-provider-status";
import { conversationStore, useConversations } from "@/lib/storage/conversation-store";
import { MAX_TITLE_LENGTH, toMarkdown, toPlainText, type ConversationSummary } from "@/lib/storage/conversations";
import { cn, downloadFile, slugify } from "@/lib/utils";

interface SidebarProps {
  activeId: string;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDeleted: (id: string) => void;
  onClose: () => void;
  health: ProviderHealth;
  theme: "dark" | "light";
  onToggleTheme: () => void;
}

function exportConversation(id: string, format: "md" | "txt") {
  const conversation = conversationStore.load(id);
  if (!conversation) return;
  const name = slugify(conversation.title);
  if (format === "md") downloadFile(`${name}.md`, toMarkdown(conversation, appConfig.shortName), "text/markdown");
  else downloadFile(`${name}.txt`, toPlainText(conversation, appConfig.shortName), "text/plain");
}

function ConversationItem({
  conversation,
  active,
  onSelect,
  onDeleted,
}: {
  conversation: ConversationSummary;
  active: boolean;
  onSelect: () => void;
  onDeleted: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [title, setTitle] = useState(conversation.title);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) {
        setMenuOpen(false);
        setConfirmDelete(false);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuOpen]);

  if (renaming) {
    return (
      <form
        className="flex items-center gap-1 rounded-lg bg-muted px-2 py-1"
        onSubmit={(e) => {
          e.preventDefault();
          conversationStore.rename(conversation.id, title);
          setRenaming(false);
        }}
      >
        <label htmlFor={`rename-${conversation.id}`} className="sr-only">
          Conversation title
        </label>
        <input
          id={`rename-${conversation.id}`}
          value={title}
          maxLength={MAX_TITLE_LENGTH}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && setRenaming(false)}
          className="min-w-0 flex-1 bg-transparent py-1 text-sm outline-none"
          autoFocus
        />
        <button type="submit" aria-label="Save title" className="rounded p-1 hover:bg-surface">
          <Check className="size-4" />
        </button>
        <button type="button" aria-label="Cancel rename" onClick={() => setRenaming(false)} className="rounded p-1 hover:bg-surface">
          <X className="size-4" />
        </button>
      </form>
    );
  }

  return (
    <div ref={menuRef} className="group relative">
      <button
        type="button"
        onClick={onSelect}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 pr-8 text-left text-sm transition-colors",
          active ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
        )}
      >
        <MessageSquare className="size-3.5 shrink-0 opacity-60" aria-hidden="true" />
        <span className="truncate">{conversation.title}</span>
      </button>
      <button
        type="button"
        aria-label={`Options for ${conversation.title}`}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((v) => !v)}
        className={cn(
          "absolute top-1/2 right-1 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-surface hover:text-foreground",
          menuOpen || active ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus:opacity-100",
        )}
      >
        <MoreHorizontal className="size-4" />
      </button>
      {menuOpen && (
        <div role="menu" className="absolute top-full right-0 z-20 mt-1 w-48 rounded-xl border border-border bg-surface-raised p-1 shadow-xl">
          <MenuItem icon={Pencil} onClick={() => { setTitle(conversation.title); setRenaming(true); setMenuOpen(false); }}>
            Rename
          </MenuItem>
          <MenuItem icon={Download} onClick={() => { exportConversation(conversation.id, "md"); setMenuOpen(false); }}>
            Export as Markdown
          </MenuItem>
          <MenuItem icon={FileText} onClick={() => { exportConversation(conversation.id, "txt"); setMenuOpen(false); }}>
            Export as text
          </MenuItem>
          <MenuItem
            icon={Trash2}
            danger
            onClick={() => {
              if (!confirmDelete) return setConfirmDelete(true);
              conversationStore.remove(conversation.id);
              setMenuOpen(false);
              onDeleted();
            }}
          >
            {confirmDelete ? "Click again to delete" : "Delete"}
          </MenuItem>
        </div>
      )}
    </div>
  );
}

function MenuItem({
  icon: Icon,
  children,
  onClick,
  danger,
}: {
  icon: typeof Pencil;
  children: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-muted",
        danger && "text-danger",
      )}
    >
      <Icon className="size-4" aria-hidden="true" />
      {children}
    </button>
  );
}

function StatusBadge({ health }: { health: ProviderHealth }) {
  const map: Record<ProviderHealth["status"], { color: string; text: string }> = {
    ready: { color: "bg-success", text: "Model ready" },
    mock: { color: "bg-warning", text: "Mock provider (not AI)" },
    unchecked: { color: "bg-muted-foreground", text: "Hosted model" },
    unreachable: { color: "bg-danger", text: "Ollama not reachable" },
    "model-missing": { color: "bg-danger", text: "Model not installed" },
    misconfigured: { color: "bg-danger", text: "Configuration error" },
    loading: { color: "bg-muted-foreground animate-pulse", text: "Checking model…" },
  };
  const { color, text } = map[health.status];
  return (
    <div className="flex items-center gap-2.5 rounded-lg border border-border px-3 py-2" data-testid="model-status">
      <span className={cn("size-2 shrink-0 rounded-full", color)} aria-hidden="true" />
      <div className="min-w-0 text-xs">
        <p className="font-medium">{text}</p>
        {health.provider && (
          <p className="truncate text-muted-foreground">
            {health.provider.label} · {health.provider.modelId}
          </p>
        )}
      </div>
    </div>
  );
}

export function Sidebar({ activeId, onSelect, onNew, onDeleted, onClose, health, theme, onToggleTheme }: SidebarProps) {
  const conversations = useConversations();

  return (
    <nav aria-label="Conversations" className="flex h-full w-72 flex-col border-r border-border bg-surface/60">
      <div className="flex items-center justify-between px-4 pt-4 pb-3">
        <Logo />
        <button type="button" onClick={onClose} aria-label="Hide sidebar" className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
          <PanelLeftClose className="size-4.5" />
        </button>
      </div>

      <div className="px-3">
        <button
          type="button"
          onClick={onNew}
          className="flex w-full items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2.5 text-sm font-medium transition-colors hover:border-primary/50 hover:bg-muted"
        >
          <Plus className="size-4" /> New conversation
        </button>
      </div>

      <div className="scrollbar-thin mt-4 min-h-0 flex-1 overflow-y-auto px-3">
        <p className="px-2.5 pb-1.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">History</p>
        {conversations.length === 0 ? (
          <p className="px-2.5 py-2 text-xs text-muted-foreground">Your conversations will appear here. They&apos;re stored only in this browser.</p>
        ) : (
          <ul className="flex flex-col gap-0.5 pb-2">
            {conversations.map((c) => (
              <li key={c.id}>
                <ConversationItem
                  conversation={c}
                  active={c.id === activeId}
                  onSelect={() => onSelect(c.id)}
                  onDeleted={() => onDeleted(c.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-2 border-t border-border p-3">
        <StatusBadge health={health} />
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] text-muted-foreground">{appConfig.tagline}</span>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
        </div>
      </div>
    </nav>
  );
}
