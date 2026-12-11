import { ImageResponse } from "next/og";
import { appConfig } from "@/config/app.config";

export const alt = `${appConfig.name} — ${appConfig.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Social sharing preview, generated at build time from brand config. */
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background:
            "radial-gradient(60% 70% at 15% 0%, rgba(129,117,255,0.35), transparent 70%), radial-gradient(50% 60% at 90% 10%, rgba(167,139,250,0.25), transparent 70%), #08090F",
          color: "#F4F5FA",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <svg width="120" height="120" viewBox="0 0 32 32" fill="none">
            <circle cx="16" cy="16" r="13.5" stroke="#8175FF" strokeOpacity="0.5" strokeWidth="1.4" strokeDasharray="62 9" strokeLinecap="round" transform="rotate(-38 16 16)" />
            <path d="M10 21.5V10.5L22 21.5V10.5" stroke="#8175FF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="16" cy="16" r="2.6" fill="#A78BFA" />
            <circle cx="10" cy="10.5" r="1.7" fill="#A78BFA" />
            <circle cx="22" cy="21.5" r="1.7" fill="#A78BFA" />
            <circle cx="26.6" cy="7.6" r="1.3" fill="#A78BFA" />
          </svg>
          <div style={{ display: "flex", fontSize: 84, fontWeight: 700, letterSpacing: 12 }}>
            NEXORA<span style={{ marginLeft: 24, color: "#A78BFA", letterSpacing: 0 }}>AI</span>
          </div>
        </div>
        <div style={{ marginTop: 40, fontSize: 52, fontWeight: 600 }}>{appConfig.tagline}</div>
        <div style={{ marginTop: 18, fontSize: 30, color: "#9DA4B8", maxWidth: 900 }}>
          An open-source AI assistant for thinking, creating, learning and planning.
        </div>
      </div>
    ),
    size,
  );
}
