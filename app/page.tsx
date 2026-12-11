import {
  ArrowRight,
  BookOpen,
  Braces,
  Cloud,
  FileText,
  History,
  Lightbulb,
  ListChecks,
  MessagesSquare,
  Smartphone,
  Sparkles,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { Github } from "@/components/brand/github-icon";
import { LogoTile } from "@/components/brand/logo";
import { IntelligenceOrb } from "@/components/site/intelligence-orb";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { appConfig } from "@/config/app.config";

const features = [
  { icon: MessagesSquare, title: "Intelligent conversations", body: "Multi-turn chat that keeps the thread of the conversation and adapts to how you write." },
  { icon: Cloud, title: "Cloud-powered responses", body: "Answers come from a fast open-weight model in the cloud — nothing to install, no API key needed." },
  { icon: Zap, title: "Real-time streaming", body: "Words appear as they're generated, and you can stop a response at any moment." },
  { icon: FileText, title: "Structured formatting", body: "Headings, lists, tables and maths render cleanly, so answers are easy to scan and reuse." },
  { icon: Braces, title: "Coding assistance", body: "Syntax-highlighted code blocks with one-click copy for explanations, snippets and debugging help." },
  { icon: Lightbulb, title: "Creative thinking", body: "Brainstorm names, angles and ideas, then refine them together." },
  { icon: ListChecks, title: "Productivity support", body: "Plans, checklists, emails and summaries — with unknowns flagged rather than invented." },
  { icon: History, title: "Conversation management", body: "Rename, search, export or delete chats. History stays in your browser." },
  { icon: Smartphone, title: "Responsive design", body: "Designed for phones, tablets and desktops, in dark and light themes." },
  { icon: Github, title: "Open source", body: "Every line is on GitHub under the MIT licence. Read it, run it, or build on it." },
];

const roadmap = [
  { title: "Agent Studio", body: "Create your own assistants with custom personalities and instructions." },
  { title: "Intelligent tools", body: "Calculators, planners and risk registers the assistant can actually use." },
  { title: "Accounts & knowledge", body: "Optional sign-in, synced history and answers grounded in your documents." },
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main id="main">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="aurora pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black_60%,transparent)]" aria-hidden="true" />
          <div className="grid-fade pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pt-16 pb-20 sm:px-6 md:pt-24 lg:grid-cols-[1.1fr_0.9fr] lg:pb-28">
            <div className="fade-up">
              <p className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/70 px-3 py-1 text-xs text-muted-foreground">
                <Sparkles className="size-3.5 text-accent" aria-hidden="true" /> {appConfig.tagline} Open source and free to try.
              </p>
              <h1 className="mt-6 text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                Meet the next dimension of <span className="brand-gradient-text">intelligence.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">{appConfig.hero.body}</p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link href="/chat" className="btn-primary h-12 px-7 text-base">
                  Start chatting <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <a href={appConfig.repositoryUrl} target="_blank" rel="noreferrer" className="btn-secondary h-12 px-7 text-base">
                  <Github className="size-4" aria-hidden="true" /> Explore on GitHub
                </a>
              </div>
              <p className="mt-5 text-xs text-muted-foreground">No sign-up. Free public demo with fair-use limits.</p>
            </div>
            <div className="relative mx-auto w-full max-w-md lg:max-w-none">
              <IntelligenceOrb className="w-full" />
            </div>
          </div>
        </section>

        {/* Product preview */}
        <section aria-labelledby="preview-heading" className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 id="preview-heading" className="text-3xl font-semibold tracking-tight sm:text-4xl">
              One conversation. Many kinds of help.
            </h2>
            <p className="mt-4 text-muted-foreground">
              Plan a project, learn a concept, draft an email or debug some code — all in the same calm workspace.
            </p>
          </div>
          <figure className="card mx-auto mt-12 max-w-3xl overflow-hidden">
            <div className="flex items-center gap-2 border-b border-border px-4 py-3">
              <span className="size-2.5 rounded-full bg-border" />
              <span className="size-2.5 rounded-full bg-border" />
              <span className="size-2.5 rounded-full bg-border" />
              <span className="ml-3 text-xs text-muted-foreground">nexora · chat</span>
              <span className="ml-auto rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">Illustrative example</span>
            </div>
            <div className="space-y-6 p-5 sm:p-8">
              <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-surface-raised px-4 py-2.5 text-[15px]">
                Help me plan a two-week product launch for a small team.
              </div>
              <div className="flex gap-3">
                <LogoTile className="size-7" />
                <div className="min-w-0 flex-1 space-y-3 text-[15px] leading-relaxed">
                  <p>Here&apos;s a lean two-week plan. I&apos;ve left owners and dates as placeholders for you to fill in.</p>
                  <div className="overflow-x-auto rounded-lg border border-border">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-surface-raised text-muted-foreground">
                        <tr>
                          <th className="px-3 py-2 font-medium">Week</th>
                          <th className="px-3 py-2 font-medium">Focus</th>
                          <th className="px-3 py-2 font-medium">Owner</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        <tr><td className="px-3 py-2">1</td><td className="px-3 py-2">Finalise messaging, prepare assets, brief support</td><td className="px-3 py-2 text-muted-foreground">[TBC]</td></tr>
                        <tr><td className="px-3 py-2">2</td><td className="px-3 py-2">Launch, monitor feedback, fix the top issues</td><td className="px-3 py-2 text-muted-foreground">[TBC]</td></tr>
                      </tbody>
                    </table>
                  </div>
                  <p className="text-muted-foreground">Want me to turn this into a day-by-day checklist?</p>
                </div>
              </div>
            </div>
            <figcaption className="border-t border-border px-5 py-3 text-xs text-muted-foreground">
              A static example showing how responses are formatted. It was written for this page, not generated live.
            </figcaption>
          </figure>
        </section>

        {/* Features */}
        <section id="features" aria-labelledby="features-heading" className="scroll-mt-20 border-t border-border/70 bg-surface/30">
          <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-accent">Available today</p>
              <h2 id="features-heading" className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                Everything you need for a great conversation.
              </h2>
              <p className="mt-4 text-muted-foreground">Only what works right now is listed here. Future plans are below, clearly marked.</p>
            </div>
            <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(({ icon: Icon, title, body }) => (
                <li key={title} className="card p-6 transition-colors hover:border-primary/40">
                  <span className="inline-flex rounded-xl bg-primary/12 p-2.5 text-primary">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-medium">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{body}</p>
                </li>
              ))}
            </ul>

            <div className="mt-16">
              <h3 className="text-sm font-medium text-muted-foreground">On the roadmap — not available yet</h3>
              <ul className="mt-4 grid gap-4 md:grid-cols-3">
                {roadmap.map((r) => (
                  <li key={r.title} className="rounded-[var(--radius)] border border-dashed border-border p-5">
                    <p className="font-medium">{r.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{r.body}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Open source */}
        <section aria-labelledby="oss-heading" className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
          <div className="card relative overflow-hidden p-8 sm:p-12">
            <div className="aurora pointer-events-none absolute inset-0 opacity-80" aria-hidden="true" />
            <div className="relative grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:items-center">
              <div>
                <h2 id="oss-heading" className="text-3xl font-semibold tracking-tight">Built in the open.</h2>
                <p className="mt-4 max-w-xl text-muted-foreground">
                  NEXORA is an evolving open-source project: the app, design and assistant personality are original, built around
                  existing open-weight language models. Explore the code, run it on your own computer with Ollama, or help shape
                  what comes next.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <a href={appConfig.repositoryUrl} target="_blank" rel="noreferrer" className="btn-primary h-11 px-6 text-sm">
                    <Github className="size-4" aria-hidden="true" /> View repository
                  </a>
                  <a href={`${appConfig.repositoryUrl}#readme`} target="_blank" rel="noreferrer" className="btn-secondary h-11 px-6 text-sm">
                    <BookOpen className="size-4" aria-hidden="true" /> Documentation
                  </a>
                </div>
              </div>
              <ul className="space-y-3 text-sm">
                <li className="flex gap-3"><span className="text-accent">→</span><a className="hover:underline" href={`${appConfig.repositoryUrl}/blob/main/CONTRIBUTING.md`} target="_blank" rel="noreferrer">How to contribute</a></li>
                <li className="flex gap-3"><span className="text-accent">→</span><a className="hover:underline" href={`${appConfig.repositoryUrl}/blob/main/docs/ROADMAP.md`} target="_blank" rel="noreferrer">Development roadmap</a></li>
                <li className="flex gap-3"><span className="text-accent">→</span><a className="hover:underline" href={`${appConfig.repositoryUrl}/blob/main/docs/SETUP.md`} target="_blank" rel="noreferrer">Run it locally</a></li>
                <li className="flex gap-3"><span className="text-accent">→</span><a className="hover:underline" href={`${appConfig.repositoryUrl}/blob/main/SECURITY.md`} target="_blank" rel="noreferrer">Security policy</a></li>
              </ul>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto max-w-3xl px-4 pb-28 text-center sm:px-6">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">{appConfig.supportingTagline}</h2>
          <p className="mt-4 text-muted-foreground">Ask your first question in seconds — no account required.</p>
          <Link href="/chat" className="btn-primary mt-8 h-12 px-8 text-base">
            Start chatting <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
