"use client";

import { PanelLeftOpen, Plus } from "lucide-react";
import { useState } from "react";
import { LogoMark } from "@/components/brand/logo";
import { ChatSession } from "@/components/chat/chat-session";
import { useIsClient } from "@/lib/hooks/use-client";
import { useProviderStatus } from "@/lib/hooks/use-provider-status";
import { newConversationId } from "@/lib/storage/conversations";
import { cn } from "@/lib/utils";
import { Sidebar } from "./sidebar";

function readTheme(): "dark" | "light" {
  return document.documentElement.classList.contains("light") ? "light" : "dark";
}

/**
 * The chat workspace is entirely client-side in local mode (conversations live
 * in localStorage), so it renders only after hydration.
 */
export function ChatApp() {
  const isClient = useIsClient();
  if (!isClient) {
    return (
      <div className="flex h-full items-center justify-center" aria-busy="true">
        <LogoMark className="size-10 animate-pulse" />
      </div>
    );
  }
  return <Workspace />;
}

function Workspace() {
  const [activeId, setActiveId] = useState(() => newConversationId());
  const [sidebarOpen, setSidebarOpen] = useState(() => window.matchMedia("(min-width: 768px)").matches);
  const [theme, setTheme] = useState<"dark" | "light">(readTheme);
  const { health, refresh: refreshHealth } = useProviderStatus();

  const isMobile = () => !window.matchMedia("(min-width: 768px)").matches;
  const select = (id: string) => {
    setActiveId(id);
    if (isMobile()) setSidebarOpen(false);
  };
  const startNew = () => select(newConversationId());

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.classList.remove("dark", "light");
    document.documentElement.classList.add(next);
    try {
      localStorage.setItem("nexora:theme", next);
    } catch {
      /* preference just won't persist */
    }
    setTheme(next);
  };

  return (
    <div className="flex h-full">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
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
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      </div>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 shrink-0 items-center gap-1 px-2">
          {!sidebarOpen && (
            <>
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Show sidebar"
                className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <PanelLeftOpen className="size-4.5" />
              </button>
              <button
                type="button"
                onClick={startNew}
                aria-label="New conversation"
                className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <Plus className="size-4.5" />
              </button>
            </>
          )}
        </header>
        <ChatSession key={activeId} conversationId={activeId} health={health} onResponseSettled={refreshHealth} />
      </main>
    </div>
  );
}
