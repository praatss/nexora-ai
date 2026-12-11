import { ArrowRight, Menu } from "lucide-react";
import Link from "next/link";
import { Github } from "@/components/brand/github-icon";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { appConfig } from "@/config/app.config";

const links = [
  { href: "/", label: "Home" },
  { href: "/chat", label: "Chat" },
  { href: "/#features", label: "Features" },
  { href: "/about", label: "About" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/75 backdrop-blur-md">
      <nav aria-label="Main" className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" aria-label={`${appConfig.name} home`} className="rounded-lg">
          <Logo />
        </Link>

        <ul className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="rounded-full px-3.5 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground">
                {l.label}
              </Link>
            </li>
          ))}
          <li>
            <a
              href={appConfig.repositoryUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <Github className="size-4" aria-hidden="true" /> GitHub
            </a>
          </li>
        </ul>

        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          <Link href="/chat" className="btn-primary hidden h-9 px-4 text-sm sm:inline-flex">
            Start chatting <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <details className="group relative md:hidden">
            <summary
              aria-label="Open menu"
              className="flex size-9 cursor-pointer list-none items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground [&::-webkit-details-marker]:hidden"
            >
              <Menu className="size-5" aria-hidden="true" />
            </summary>
            <div className="card absolute right-0 mt-2 flex w-52 flex-col p-2">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="rounded-lg px-3 py-2.5 text-sm hover:bg-muted">
                  {l.label}
                </Link>
              ))}
              <a href={appConfig.repositoryUrl} target="_blank" rel="noreferrer" className="rounded-lg px-3 py-2.5 text-sm hover:bg-muted">
                GitHub
              </a>
            </div>
          </details>
        </div>
      </nav>
    </header>
  );
}
