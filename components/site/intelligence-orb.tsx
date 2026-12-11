/**
 * Decorative hero artwork: a glowing core with two slow orbits and a few
 * connected nodes. Pure SVG + CSS; animation is disabled for reduced motion.
 */
export function IntelligenceOrb({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden="true" fill="none">
      <defs>
        <radialGradient id="orb-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="var(--primary)" stopOpacity="0.55" />
          <stop offset="0.45" stopColor="var(--accent)" stopOpacity="0.18" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="orb-core" cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="var(--accent)" />
          <stop offset="1" stopColor="var(--primary)" />
        </radialGradient>
      </defs>
      <circle cx="200" cy="200" r="190" fill="url(#orb-glow)" />
      <g className="orbit-slow">
        <circle cx="200" cy="200" r="150" stroke="var(--primary)" strokeOpacity="0.22" />
        <circle cx="350" cy="200" r="5" fill="var(--accent)" />
        <circle cx="94" cy="94" r="4" fill="var(--primary)" />
        <path d="M200 200L350 200M200 200L94 94" stroke="var(--primary)" strokeOpacity="0.18" />
      </g>
      <g className="orbit-medium">
        <circle cx="200" cy="200" r="104" stroke="var(--accent)" strokeOpacity="0.3" strokeDasharray="3 9" />
        <circle cx="200" cy="96" r="4" fill="var(--accent)" />
        <circle cx="290" cy="252" r="3" fill="var(--primary)" />
      </g>
      <circle className="orb-core" cx="200" cy="200" r="48" fill="url(#orb-core)" />
      <path d="M184 216V184L216 216V184" stroke="#fff" strokeOpacity="0.92" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
