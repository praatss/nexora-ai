/**
 * Central branding and product configuration.
 *
 * Everything user-visible about the product identity lives here so the app can
 * be renamed or re-skinned without touching components. This file is imported
 * by both server and client code, so it must never contain secrets.
 * Colours live in `app/globals.css` as CSS variables (see the "Brand" block).
 */
export const appConfig = {
  name: "NEXORA AI",
  shortName: "NEXORA",
  tagline: "One intelligence. Endless possibilities.",
  description:
    "A modular, open-source AI agent platform that adapts to its users.",
  repositoryUrl: "https://github.com/your-username/nexora-ai",
  defaultLocale: "en-AU",
  defaultTimeZone: "Australia/Sydney",

  welcome: {
    headline: "What will you accomplish today?",
    subheadline:
      "Ask a question, plan some work or think something through. NEXORA runs on your own machine.",
    suggestions: [
      {
        title: "Plan a project",
        prompt:
          "Help me plan the rollout of a new employee onboarding system. Start with objectives, phases and key risks.",
      },
      {
        title: "Explain a complex topic",
        prompt:
          "Explain quantum computing in a way a beginner can understand.",
      },
      {
        title: "Brainstorm an idea",
        prompt:
          "Brainstorm ten names and one-line pitches for a community gardening app.",
      },
      {
        title: "Write something",
        prompt:
          "Draft a short, friendly email to my team announcing a new weekly planning meeting.",
      },
    ],
  },
} as const;

export type AppConfig = typeof appConfig;
