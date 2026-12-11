"use client";

import { Moon, Sun, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { setTheme, useTheme } from "@/components/theme/theme-toggle";
import type { ProviderHealth } from "@/lib/hooks/use-provider-status";
import { conversationStore, useConversations } from "@/lib/storage/conversation-store";
import { cn } from "@/lib/utils";

/**
 * Settings, built on the native <dialog> element (focus trapping, Escape to
 * close and an inert background come from the browser).
 */
export function SettingsDialog({
  open,
  onClose,
  health,
  onClearedAll,
}: {
  open: boolean;
  onClose: () => void;
  health: ProviderHealth;
  onClearedAll: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const theme = useTheme();
  const conversations = useConversations();
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const close = () => {
    setConfirming(false);
    onClose();
  };

  return (
    <dialog
      ref={ref}
      onClose={close}
      onClick={(e) => e.target === ref.current && close()}
      aria-labelledby="settings-title"
      className="card m-auto w-[min(28rem,calc(100vw-2rem))] p-0 text-foreground backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    >
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <h2 id="settings-title" className="font-medium">
          Settings
        </h2>
        <button type="button" onClick={close} aria-label="Close settings" className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
          <X className="size-4" />
        </button>
      </div>

      <div className="space-y-6 px-5 py-5 text-sm">
        <section>
          <h3 className="text-xs font-medium tracking-wider text-muted-foreground uppercase">Appearance</h3>
          <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Theme">
            {(["dark", "light"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={theme === t}
                onClick={() => setTheme(t)}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 capitalize transition-colors",
                  theme === t ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground hover:bg-muted",
                )}
              >
                {t === "dark" ? <Moon className="size-4" /> : <Sun className="size-4" />} {t}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h3 className="text-xs font-medium tracking-wider text-muted-foreground uppercase">Model</h3>
          <p className="mt-2 text-muted-foreground">
            {health.provider
              ? health.provider.isMock
                ? "Mock provider (testing only — responses are not AI)."
                : `${health.provider.modelId}, served by ${health.provider.host}.`
              : "Checking…"}{" "}
            The model is chosen by the server and can&apos;t be changed here.
          </p>
        </section>

        <section>
          <h3 className="text-xs font-medium tracking-wider text-muted-foreground uppercase">Your data</h3>
          <p className="mt-2 text-muted-foreground">
            {conversations.length} conversation{conversations.length === 1 ? "" : "s"} saved in this browser only. Messages are sent to the AI
            provider to generate replies — see the <Link href="/privacy" className="text-primary underline-offset-4 hover:underline">privacy page</Link>.
          </p>
          <button
            type="button"
            disabled={conversations.length === 0}
            onClick={() => {
              if (!confirming) return setConfirming(true);
              conversationStore.removeAll();
              setConfirming(false);
              onClearedAll();
            }}
            className="mt-3 inline-flex items-center gap-2 rounded-lg border border-danger/40 px-3 py-2 text-danger transition-colors hover:bg-danger/10 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 className="size-4" /> {confirming ? "Click again to delete everything" : "Delete all conversations"}
          </button>
        </section>
      </div>
    </dialog>
  );
}
