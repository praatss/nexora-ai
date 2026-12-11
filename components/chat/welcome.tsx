"use client";

import { BookOpen, Braces, FolderKanban, Lightbulb, PenLine, Puzzle, type LucideIcon } from "lucide-react";
import { LogoTile } from "@/components/brand/logo";
import { appConfig, type SuggestionIcon } from "@/config/app.config";

const icons: Record<SuggestionIcon, LucideIcon> = {
  plan: FolderKanban,
  learn: BookOpen,
  write: PenLine,
  idea: Lightbulb,
  code: Braces,
  solve: Puzzle,
};

/** Empty-conversation screen. Clicking a suggestion sends it straight away. */
export function Welcome({ onPick }: { onPick: (prompt: string) => void }) {
  return (
    <div className="relative flex flex-1 flex-col items-center px-4 py-8 sm:py-12">
      <div className="aurora pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative my-auto flex w-full max-w-3xl flex-col items-center text-center">
        <LogoTile className="fade-up size-14 shadow-lg shadow-primary/25" />
        <h1 className="fade-up mt-6 text-2xl font-semibold tracking-tight sm:text-4xl">{appConfig.welcome.headline}</h1>
        <p className="fade-up mt-3 max-w-lg text-[15px] text-muted-foreground">{appConfig.welcome.subheadline}</p>
        <ul className="mt-8 grid w-full gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {appConfig.welcome.suggestions.map((s, i) => {
            const Icon = icons[s.icon];
            return (
              <li key={s.title} className={i >= 4 ? "hidden sm:block" : undefined}>
                <button
                  type="button"
                  onClick={() => onPick(s.prompt)}
                  className="group card flex h-full w-full items-start gap-3 p-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-primary/50 sm:p-4"
                >
                  <span className="rounded-lg bg-primary/12 p-2 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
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
