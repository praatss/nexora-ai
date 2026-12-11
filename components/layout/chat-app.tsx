"use client";

import { PanelLeftOpen, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { LogoMark } from "@/components/brand/logo";
import { ChatSession } from "@/components/chat/chat-session";
import { useIsClient } from "@/lib/hooks/use-client";
import { useProviderStatus, type ProviderHealth } from "@/lib/hooks/use-provider-status";
import { newConversationId } from "@/lib/storage/conversations";
import { cn } from "@/lib/utils";
import { Sidebar } from "./sidebar";

/**
 * The chat workspace keeps conversations in localStorage, so it renders only
 * after hydration.
 */
export function ChatApp() {
  const isClient = useIsClient();
  if (!isClient) {
    return (
      <div className="flex h-dvh items-center justify-center" aria-busy="true">
        <LogoMark className="size-10 animate-pulse" />
      </div>
    );
  }
  return <Workspace />;
}

const STATUS: Record<ProviderHealth["status"], { dot: string; text: string }> = {
  ready: { dot: "bg-success", text: "Online" },
  mock: { dot: "bg-warning", text: "Mock provider (not AI)" },
  unchecked: { dot: "bg-success", text: "Cloud model" },
  disabled: { dot: "bg-warning", text: "Paused" },
  unreachable: { dot: "bg-danger", text: "Ollama not reachable" },
  "model-missing": { dot: "bg-danger", text: "Model not installed" },
  misconfigured: { dot: "bg-danger", text: "Unavailable" },
  loading: { dot: "bg-muted-foreground animate-pulse", text: "Connecting…" },
};

function ModelStatus({ health }: { health: ProviderHealth }) {
  const { dot, text } = STATUS[health.status];
  return (
    <div
      data-testid="model-status"
      className="flex min-w-0 items-center gap-2 rounded-full border border-border bg-surface/70 px-3 py-1.5 text-xs"
      title={health.provider ? `${health.provider.modelId} via ${health.provider.host}` : undefined}
    >
      <span className={cn("size-2 shrink-0 rounded-full", dot)} aria-hidden="true" />
      <span className="font-medium">{text}</span>
      {health.provider && (
        <span className="hidden truncate text-muted-foreground sm:inline">
          · {health.provider.isMock ? health.provider.label : `${health.provider.modelId.replace(/^.*\//, "")} · ${health.provider.host}`}
        </span>
      )}
    </div>
  );
}

function Workspace() {
  const [activeId, setActiveId] = useState(() => newConversationId());
  const [sidebarOpen, setSidebarOpen] = useState(() => window.matchMedia("(min-width: 768px)").matches);
  const { health, refresh: refreshHealth } = useProviderStatus();

  const isMobile = () => !window.matchMedia("(min-width: 768px)").matches;
  const select = (id: string) => {
    setActiveId(id);
    if (isMobile()) setSidebarOpen(false);
  };
  const startNew = () => select(newConversationId());

  return (
    <div className="flex h-dvh overflow-hidden">
      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[2px] md:hidden" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
      )}
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-40 transition-transform duration-200 md:static md:z-auto",
          sidebarOpen ? "translate-x-0" : "-translate-x-full md:hidden",
        )}
      >
        <Sidebar
          activeId={activeId}
          onSelect={select}
          onNew={startNew}
          onDeleted={(id) => id === activeId && startNew()}
          onClose={() => setSidebarOpen(false)}
          health={health}
        />
      </div>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-1 border-b border-border/60 px-2 sm:px-3">
          {!sidebarOpen && (
            <>
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Show sidebar"
                className="inline-flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <PanelLeftOpen className="size-4.5" />
              </button>
              <button
                type="button"
                onClick={startNew}
                aria-label="New conversation"
                className="inline-flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <Plus className="size-4.5" />
              </button>
              <Link href="/" aria-label="NEXORA home" className="ml-1 rounded-lg md:hidden">
                <LogoMark className="size-7" />
              </Link>
            </>
          )}
          <div className="ml-auto flex min-w-0 items-center">
            <ModelStatus health={health} />
          </div>
        </header>
        <ChatSession key={activeId} conversationId={activeId} health={health} onResponseSettled={refreshHealth} />
      </main>
    </div>
  );
}
