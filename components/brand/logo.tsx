import { appConfig } from "@/config/app.config";
import { cn } from "@/lib/utils";

/**
 * NEXORA mark: an "N" drawn as a neural path whose diagonal passes through a
 * central node, enclosed by an open orbit. Colours come from theme tokens, so
 * the same mark works on dark and light backgrounds. Static copies for the
 * favicon and social image live in app/icon.svg and public/brand/.
 */
export function LogoMark({ className = "size-8", mono = false }: { className?: string; mono?: boolean }) {
  const line = mono ? "currentColor" : "var(--primary)";
  const node = mono ? "currentColor" : "var(--accent)";
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" fill="none">
      <circle cx="16" cy="16" r="13.5" stroke={line} strokeOpacity="0.35" strokeWidth="1.4" strokeDasharray="62 9" strokeLinecap="round" transform="rotate(-38 16 16)" />
      <path d="M10 21.5V10.5L22 21.5V10.5" stroke={line} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="16" cy="16" r="2.6" fill={node} />
      <circle cx="10" cy="10.5" r="1.7" fill={node} />
      <circle cx="22" cy="21.5" r="1.7" fill={node} />
      <circle cx="26.6" cy="7.6" r="1.3" fill={node} />
    </svg>
  );
}

/** Mark on a gradient tile with white strokes — used for the assistant avatar. */
export function LogoTile({ className = "size-8" }: { className?: string }) {
  return (
    <span className={cn("brand-gradient inline-flex shrink-0 items-center justify-center rounded-[30%] text-white", className)}>
      <LogoMark mono className="size-[78%]" />
    </span>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark className="size-8" />
      <span className="text-[15px] font-semibold tracking-[0.14em]">
        {appConfig.shortName}
        <span className="brand-gradient-text ml-1.5 tracking-normal">AI</span>
      </span>
    </span>
  );
}
