import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

/** Simple, readable layout for text pages (About, Privacy, Terms). */
export function ProsePage({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="relative">
        <div className="aurora pointer-events-none absolute inset-x-0 top-0 h-72" aria-hidden="true" />
        <article className="relative mx-auto max-w-2xl px-4 py-16 sm:px-6 sm:py-20">
          <h1 className="text-4xl font-semibold tracking-tight">{title}</h1>
          {intro && <p className="mt-4 text-lg text-muted-foreground">{intro}</p>}
          <div className="mt-10 space-y-8 text-[15px] leading-relaxed text-muted-foreground [&_a]:text-primary [&_a]:underline-offset-4 hover:[&_a]:underline [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-medium [&_h2]:text-foreground [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">
            {children}
          </div>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
