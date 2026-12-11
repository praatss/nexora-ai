<div align="center">

<img src="public/brand/nexora-banner.svg" alt="NEXORA AI — Intelligence, reimagined." width="100%" />

# NEXORA AI

**Intelligence, reimagined.** An elegant, open-source AI assistant for thinking, creating, learning, planning and solving problems.

[![CI](https://github.com/praatss/nexora-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/praatss/nexora-ai/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-8175FF.svg)](LICENSE)
![Next.js](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)

### [**→ Try NEXORA live: nexora-ai-puce-two.vercel.app**](https://nexora-ai-puce-two.vercel.app)

</div>

![NEXORA landing page](docs/screenshots/landing.png)

![A real NEXORA conversation on the live site](docs/screenshots/conversation.png)

## What is NEXORA?

NEXORA is an independent AI assistant application: a polished website and chat experience with its own personality and safety layer, built around existing open-weight language models. It didn't train its own foundation model. The public demo runs OpenAI's **gpt-oss-20b** (Apache 2.0) on **GroqCloud**, and you can also run NEXORA on your own computer with **Ollama**.

Visitors don't install anything, create an account or bring an API key. They open the site and start chatting.

## Features (available today)

- **Intelligent conversations** with multi-turn context and real-time streaming
- **Cloud-powered** responses from a fast hosted model, with no dependence on anyone's computer
- **Structured answers:** headings, lists, tables, maths and syntax-highlighted code with copy buttons
- **Conversation management:** regenerate, stop, edit and resend, rename, search, export (Markdown or text) and delete
- **Private by design:** history is stored in your browser only, and the server never logs conversation content
- **Fair-use protection:** signed guest sessions, per-guest, per-IP and global limits, a daily token budget, and a kill switch
- **Responsive and accessible:** works on phones, tablets and desktops, in dark and light themes
- **Open source** under the MIT licence

Not yet available: agents, tools, web search, file uploads, accounts and memory. These are on the [roadmap](docs/ROADMAP.md).

| Welcome | Light theme | Mobile |
| --- | --- | --- |
| ![Chat welcome](docs/screenshots/chat-welcome.png) | ![Light theme](docs/screenshots/conversation-light.png) | ![Mobile chat](docs/screenshots/mobile-chat.png) |

_Screenshots were captured from the live site; the conversations are real responses to sample prompts._

## Technology

| Area | Choice |
| --- | --- |
| App | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| AI | Vercel AI SDK 7, `@ai-sdk/groq` (production), Ollama via `@ai-sdk/openai-compatible` (local) |
| Rendering | Streamdown (streaming Markdown, Shiki code highlighting, KaTeX maths) |
| Protection | Upstash Redis + `@upstash/ratelimit` |
| Hosting | Vercel, deployed from GitHub |
| Tests | Vitest (63 unit and API tests), Playwright (19 browser tests), GitHub Actions |

## How it works

```
Visitor → Vercel (Next.js) → /api/chat: validate → rate-limit (Upstash) → build prompt → GroqCloud → streamed reply
```

The browser never sees API keys, endpoints or the system prompt. Production refuses to run without its safeguards, and refuses local or private-network model endpoints. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Run it locally

Requirements: Node.js 22 or newer.

```bash
git clone https://github.com/praatss/nexora-ai.git
cd nexora-ai
npm install
cp .env.example .env.local
```

Then pick a model source in `.env.local`:

- **Cloud (easiest):** `AI_PROVIDER=groq` and `GROQ_API_KEY=...` (a free key from [console.groq.com](https://console.groq.com/keys))
- **Your own computer:** install [Ollama](https://ollama.com), run `OLLAMA_CONTEXT_LENGTH=16384 ollama serve` and `ollama pull qwen3:4b`, and keep `AI_PROVIDER=ollama`
- **No model (UI work):** `AI_PROVIDER=mock`, which gives clearly labelled test responses

```bash
npm run dev   # http://127.0.0.1:3000
```

More detail: [Setup](docs/SETUP.md) · [Cloud configuration](docs/CLOUD.md)

## Deploy your own

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). In short: import the repository into Vercel, add the Upstash for Redis integration (free plan), set `APP_MODE=production`, `AI_PROVIDER=groq`, `GROQ_API_KEY`, `SESSION_SECRET` and `PUBLIC_DEMO_ENABLED=true`, then deploy. All the services involved have free tiers; check their current terms.

### Key environment variables

| Variable | Purpose |
| --- | --- |
| `APP_MODE` | `local` (default) or `production` (fails closed without safeguards) |
| `AI_PROVIDER` / `AI_MODEL` | `groq`, `ollama`, `openai-compatible` or `mock`, plus the model ID |
| `GROQ_API_KEY` | Groq key (server-side only) |
| `SESSION_SECRET` | Signs guest-session cookies (32+ characters) |
| `KV_REST_API_URL` / `KV_REST_API_TOKEN` | Upstash Redis (or the `UPSTASH_REDIS_REST_*` names) |
| `PUBLIC_DEMO_ENABLED` | Master switch for public chat |
| `RATE_LIMIT_*`, `TOKEN_BUDGET_GLOBAL_PER_DAY` | Usage limits |

The full list, with defaults, is in [`.env.example`](.env.example).

## Customise

- **Branding:** `config/app.config.ts` (name, taglines, prompts, attribution), colour tokens in `app/globals.css`, and the logo in `components/brand/logo.tsx`
- **Personality:** `lib/ai/agents/profiles.ts`. The non-editable safety rules live in `lib/ai/agents/system-prompt.ts`
- **Model:** `AI_MODEL` (plus `modelAttribution` in the config)

## Testing

```bash
npm run lint && npm run typecheck
npm test            # Vitest. Groq is stubbed; no paid calls
npm run test:e2e    # production build + Playwright (mock provider)
npm run check       # everything
```

## Security and privacy

- Messages are sent to the AI provider (GroqCloud) to generate replies. Avoid sharing sensitive information.
- History stays in your browser. The server stores only short-lived rate-limit counters.
- To report a vulnerability, see [SECURITY.md](SECURITY.md). The public pages include [Privacy](app/privacy/page.tsx) and [Usage terms](app/terms/page.tsx).

## Known limitations

- The public demo runs on free tiers and can answer roughly 120 short messages a day across all visitors (fewer for long conversations). When a limit is reached, NEXORA asks you to try again later. Limits reset daily at 00:00 UTC.
- Conversations don't sync between devices yet.
- AI responses can be wrong. The model has no internet access and can't take actions.

## Roadmap

Agent Studio → intelligent tools → optional accounts and knowledge → advanced AI ecosystem. See [docs/ROADMAP.md](docs/ROADMAP.md) and [docs/DEVELOPMENT_PLAN.md](docs/DEVELOPMENT_PLAN.md).

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and run `npm run check` before opening a pull request.

## Licence and attribution

NEXORA's code is released under the [MIT License](LICENSE). The NEXORA name, logo and design are original to this project.

Models are licensed separately. `gpt-oss-20b` is published by OpenAI under Apache 2.0 and served by GroqCloud under Groq's terms. Local models such as Qwen3 have their own licences.

Key dependencies: Next.js, React, Tailwind CSS, zod, KaTeX (MIT); Vercel AI SDK, `@vercel/functions`, Streamdown (Apache-2.0); Upstash SDKs (MIT); Lucide (ISC). The GitHub mark is used only to link to the repository.
