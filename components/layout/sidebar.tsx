"use client";

import {
  Check,
  Download,
  FileText,
  Home,
  MessageSquare,
  MoreHorizontal,
  PanelLeftClose,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { Github } from "@/components/brand/github-icon";
import { useEffect, useMemo, useRef, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { appConfig } from "@/config/app.config";
import { conversationStore, useConversations } from "@/lib/storage/conversation-store";
import { MAX_TITLE_LENGTH, toMarkdown, toPlainText, type ConversationSummary } from "@/lib/storage/conversations";
import { cn, downloadFile, slugify } from "@/lib/utils";
import { SettingsDialog } from "./settings-dialog";
import type { ProviderHealth } from "@/lib/hooks/use-provider-status";

interface SidebarProps {
  activeId: string;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDeleted: (id: string) => void;
  onClose: () => void;
  health: ProviderHealth;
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
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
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
          className="min-w-0 flex-1 bg-transparent py-1 text-sm outline-none focus-visible:outline-none"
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
          "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 pr-9 text-left text-sm transition-colors",
          active ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
        )}
      >
        <MessageSquare className={cn("size-3.5 shrink-0", active ? "text-primary" : "opacity-60")} aria-hidden="true" />
        <span className="truncate">{conversation.title}</span>
      </button>
      <button
        type="button"
        aria-label={`Options for ${conversation.title}`}
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        onClick={() => setMenuOpen((v) => !v)}
        className={cn(
          "absolute top-1/2 right-1 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:bg-surface hover:text-foreground",
          menuOpen || active ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus:opacity-100 [@media(hover:none)]:opacity-100",
        )}
      >
        <MoreHorizontal className="size-4" />
      </button>
      {menuOpen && (
        <div role="menu" className="card absolute top-full right-0 z-20 mt-1 w-52 p-1">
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
      className={cn("flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-muted", danger && "text-danger")}
    >
      <Icon className="size-4" aria-hidden="true" />
      {children}
    </button>
  );
}

const iconButton =
  "inline-flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground";

export function Sidebar({ activeId, onSelect, onNew, onDeleted, onClose, health }: SidebarProps) {
  const conversations = useConversations();
  const [query, setQuery] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? conversations.filter((c) => c.title.toLowerCase().includes(q)) : conversations;
  }, [conversations, query]);

  return (
    <nav aria-label="Conversations" className="flex h-full w-[17.5rem] flex-col border-r border-border bg-surface">
      <div className="flex items-center justify-between px-4 pt-4 pb-3">
        <Link href="/" aria-label={`${appConfig.name} home`} className="rounded-lg">
          <Logo />
        </Link>
        <button type="button" onClick={onClose} aria-label="Hide sidebar" className={iconButton}>
          <PanelLeftClose className="size-4.5" />
        </button>
      </div>

      <div className="space-y-2 px-3">
        <button type="button" onClick={onNew} className="btn-primary h-10 w-full rounded-xl text-sm">
          <Plus className="size-4" /> New conversation
        </button>
        {conversations.length > 0 && (
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <label htmlFor="conversation-search" className="sr-only">
              Search conversations
            </label>
            <input
              id="conversation-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search conversations"
              className="h-9 w-full rounded-lg border border-border bg-background/60 pr-3 pl-8 text-sm placeholder:text-muted-foreground focus-visible:border-primary/60 focus-visible:outline-none"
            />
          </div>
        )}
      </div>

      <div className="scrollbar-thin mt-4 min-h-0 flex-1 overflow-y-auto px-3">
        <p className="px-2.5 pb-1.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">History</p>
        {conversations.length === 0 ? (
          <p className="px-2.5 py-2 text-xs leading-relaxed text-muted-foreground">
            Your conversations will appear here. They&apos;re saved only in this browser.
          </p>
        ) : filtered.length === 0 ? (
          <p className="px-2.5 py-2 text-xs text-muted-foreground">No conversations match &ldquo;{query}&rdquo;.</p>
        ) : (
          <ul className="flex flex-col gap-0.5 pb-2">
            {filtered.map((c) => (
              <li key={c.id}>
                <ConversationItem conversation={c} active={c.id === activeId} onSelect={() => onSelect(c.id)} onDeleted={() => onDeleted(c.id)} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-border px-3 py-2.5">
        <div className="flex items-center gap-0.5">
          <Link href="/" aria-label="Home" title="Home" className={iconButton}>
            <Home className="size-4" />
          </Link>
          <a href={appConfig.repositoryUrl} target="_blank" rel="noreferrer" aria-label="NEXORA on GitHub" title="GitHub" className={iconButton}>
            <Github className="size-4" />
          </a>
          <ThemeToggle />
        </div>
        <button type="button" onClick={() => setSettingsOpen(true)} aria-label="Settings" title="Settings" className={iconButton}>
          <Settings className="size-4" />
        </button>
      </div>
      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} health={health} onClearedAll={() => onDeleted(activeId)} />
    </nav>
  );
}
