"use client";

import { BookOpen, FolderKanban, Lightbulb, PenLine, type LucideIcon } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { appConfig } from "@/config/app.config";

const icons: Record<string, LucideIcon> = {
  "Plan a project": FolderKanban,
  "Explain a complex topic": BookOpen,
  "Brainstorm an idea": Lightbulb,
  "Write something": PenLine,
};

export function Welcome({ onPick }: { onPick: (prompt: string) => void }) {
  return (
    <div className="relative flex flex-1 flex-col items-center px-4 py-8 sm:py-10">
      <div className="welcome-glow pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative my-auto flex w-full max-w-2xl flex-col items-center text-center">
        <LogoMark className="size-12" />
        <h1 className="mt-5 text-2xl font-semibold tracking-tight sm:text-4xl">
          {appConfig.welcome.headline}
        </h1>
        <p className="mt-3 max-w-lg text-[15px] text-muted-foreground">{appConfig.welcome.subheadline}</p>
        <ul className="mt-6 grid w-full gap-3 sm:mt-8 sm:grid-cols-2">
          {appConfig.welcome.suggestions.map((s, i) => {
            const Icon = icons[s.title] ?? Lightbulb;
            return (
              <li key={s.title} className={i >= 2 ? "hidden sm:block" : undefined}>
                <button
                  type="button"
                  onClick={() => onPick(s.prompt)}
                  className="group flex h-full w-full items-start gap-3 rounded-xl border border-border bg-surface/70 p-3 sm:p-4 text-left backdrop-blur transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:bg-surface"
                >
                  <span className="rounded-lg bg-primary/15 p-2 text-primary">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-medium">{s.title}</span>
                    <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">{s.prompt}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
