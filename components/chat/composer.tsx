"use client";

import { ArrowUp, Square } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface ComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  isBusy: boolean;
  disabled?: boolean;
  maxChars: number;
  agentName: string;
  capabilityNote: string;
}

export function Composer({
  value,
  onChange,
  onSubmit,
  onStop,
  isBusy,
  disabled,
  maxChars,
  agentName,
  capabilityNote,
}: ComposerProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const tooLong = value.length > maxChars;
  const canSend = !isBusy && !disabled && value.trim().length > 0 && !tooLong;

  // Grow with content up to a max height.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 240)}px`;
  }, [value]);

  // Autofocus only with a precise pointer: on phones it would pop the keyboard over the welcome screen.
  useEffect(() => {
    if (window.matchMedia("(pointer: fine)").matches) ref.current?.focus();
  }, []);

  return (
    <form
      className="mx-auto w-full max-w-3xl"
      onSubmit={(e) => {
        e.preventDefault();
        if (canSend) onSubmit();
      }}
    >
      <div
        className={cn(
          "rounded-3xl border bg-surface shadow-[var(--shadow-soft)] transition-[border-color,box-shadow] duration-200 focus-within:border-primary/60 focus-within:shadow-[0_0_0_4px_color-mix(in_oklab,var(--primary)_14%,transparent)]",
          tooLong ? "border-danger" : "border-border",
        )}
      >
        <label htmlFor="composer" className="sr-only">
          Message {agentName}
        </label>
        <textarea
          id="composer"
          ref={ref}
          rows={1}
          value={value}
          placeholder="Ask NEXORA anything…"
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              if (canSend) onSubmit();
            }
            if (e.key === "Escape" && isBusy) onStop();
          }}
          className="block max-h-60 w-full resize-none bg-transparent px-5 pt-4 pb-2 text-base leading-relaxed outline-none placeholder:text-muted-foreground focus-visible:outline-none sm:text-[15px]"
        />
        <div className="flex items-center justify-between gap-2 px-3 pb-3">
          <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
            <span className="truncate rounded-full border border-border px-2 py-0.5">{agentName}</span>
            <span className="hidden truncate sm:inline">{capabilityNote}</span>
          </div>
          <div className="flex items-center gap-2">
            {value.length > maxChars * 0.8 && (
              <span className={cn("text-xs tabular-nums", tooLong ? "text-danger" : "text-muted-foreground")}>
                {value.length.toLocaleString("en-AU")}/{maxChars.toLocaleString("en-AU")}
              </span>
            )}
            {isBusy ? (
              <button
                type="button"
                onClick={onStop}
                aria-label="Stop generating"
                title="Stop generating (Esc)"
                className="flex size-10 items-center justify-center rounded-full bg-foreground text-background transition-opacity hover:opacity-85"
              >
                <Square className="size-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!canSend}
                aria-label="Send message"
                title="Send (Enter)"
                className="brand-gradient flex size-10 items-center justify-center rounded-full text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ArrowUp className="size-4.5" />
              </button>
            )}
          </div>
        </div>
      </div>
      <p className="mt-2 text-center text-[11px] leading-relaxed text-muted-foreground">
        <span className="hidden sm:inline">Enter to send · Shift+Enter for a new line · </span>
        NEXORA can make mistakes. Chats are saved in this browser only — don&apos;t share sensitive information.{" "}
        <Link href="/privacy" className="underline underline-offset-2 hover:text-foreground">
          Privacy
        </Link>
      </p>
    </form>
  );
}
