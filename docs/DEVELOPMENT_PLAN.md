# Development plan, progress and decisions

This document is the project's memory: where we are, what's verified, and why things are the way they are. Update it whenever a meaningful piece of work lands.

## Current status

| | |
| --- | --- |
| **Current milestone** | Milestone 1 complete. Next is **Milestone 2: customisable agents** |
| **Last updated** | 12 December 2026 |
| **Runs on** | macOS (Apple M4, 16 GB), Node 26.15, Ollama 0.40.21, `qwen3:4b` |

## Environment assessment (Milestone 0)

The environment was inspected on 12 December 2026:

- macOS 27.2.1 on an Apple M4 (10 cores, 16 GB RAM), with about 131 GB of free disk.
- Already present: Git 2.54, Homebrew 7.0, GitHub CLI 2.101 and Python 3.15.
- Missing: Node.js and Ollama. Both were installed with Homebrew (`brew install node ollama`). Ollama runs with `ollama serve`, bound to 127.0.0.1, and was **not** registered as a login service.
- Docker is not installed. It isn't needed until the optional self-hosting work in Milestone 7.
- Model: `qwen3:4b` (2.5 GB) was pulled. It suits 16 GB of RAM comfortably.
- No existing project. The app was created fresh in `~/nexora-ai` with a local Git repository. Nothing has been pushed anywhere.

## Milestone 1: minimum viable chatbot (complete)

| Requirement | Status | Where |
| --- | --- | --- |
| Next.js + TypeScript + Tailwind app | ✅ | `app/`, `components/` |
| Ollama integration with configurable model | ✅ | `lib/ai/providers/index.ts`, `.env.example` |
| Real-time streaming | ✅ verified with `qwen3:4b` | `lib/ai/orchestration/chat.ts` |
| Multi-turn context with limits | ✅ | `lib/ai/context.ts` |
| General Assistant personality, platform policy kept separate | ✅ | `lib/ai/agents/` |
| Original branding from central config | ✅ | `config/app.config.ts`, `app/globals.css`, `components/brand/logo.tsx` |
| Responsive UI (sidebar drawer on mobile) | ✅ | `components/layout/` |
| Markdown, tables, code highlighting and copy, maths | ✅ | Streamdown in `components/chat/message.tsx` |
| Copy, regenerate, stop, edit-and-resend | ✅ | `components/chat/` |
| History: titles, new, rename, delete, export (.md/.txt) | ✅ localStorage | `lib/storage/` |
| Clear errors when the model or Ollama is unavailable, with retry | ✅ | `lib/ai/errors.ts`, `/api/health` |
| Private reasoning never shown | ✅ tested | `sendReasoning: false` |
| Hosted mode fails closed | ✅ tested | `handleChatRequest` |
| Mock provider for tests (labelled, local only) | ✅ | `lib/ai/providers/mock.ts` |
| Optional hosted OpenAI-compatible provider | ⚠️ Implemented and config-tested, **not** tested against a live endpoint | `lib/ai/providers/index.ts` |
| CI workflow | ⚠️ Written, not yet run on GitHub (repo not pushed) | `.github/workflows/ci.yml` |

### Verification record (12 December 2026)

| Check | Result |
| --- | --- |
| `npm run lint` | ✅ no warnings |
| `npm run typecheck` | ✅ |
| `npm test`: 35 Vitest tests (config, providers, prompt, context window, API validation, JSON content-type, errors, reasoning leak, length-limit metadata, Ollama unreachable via refused port, export) | ✅ all pass |
| `npm run build` (production) | ✅ |
| Playwright: 11 tests (10 desktop, 1 mobile), run against the production build with the mock provider. Includes raw HTML in responses not executing, and the empty answer at the length limit being explained | ✅ all pass |
| **Real model**: `curl` to `/api/chat` with `qwen3:4b`, streamed in about 12 s including thinking. No reasoning in the output | ✅ manual |
| **Real model in browser**: table, code block and project plan rendered. Screenshots are in `docs/screenshots/` | ✅ manual |
| **Real model, unmodified welcome prompts plus brief Example 6** (`qwen3:4b`, 16k context): all finished with `stop`. Times: plan 63 s, quantum 112 s, brainstorm 94 s, team email 36 s, "send this email" 20 s | ✅. Example 6 drafted the email and said it cannot send it |
| **Ollama context window** measured with `ollama ps` and the server log: the default is **4,096 tokens**. Restarted with `OLLAMA_CONTEXT_LENGTH=16384`, confirmed via `/api/ps` | ✅. The UI now warns when the window is under 8k |

Brief scenarios covered so far: 1 (launches), 2 (streamed reply), 3 (Ollama unavailable), 4 (context), 13 (no credentials in the client), 14 (build), 15 (mobile) and 16 (unsafe hosted activation blocked). The others belong to later milestones.

### Manual smoke test against a real model

1. Run `ollama serve`, then `ollama list` and check that `qwen3:4b` appears.
2. Run `npm run dev` and open http://127.0.0.1:3000. The sidebar should show **Model ready**.
3. Ask *"Explain quantum computing in a way a beginner can understand."* The reply should stream, with no visible reasoning text.
4. Ask a follow-up such as *"Give me a shorter version."* It should use the earlier context.
5. Stop Ollama (Ctrl+C in its terminal) and send a message. A "can't reach Ollama" error should appear, with a **Retry** button, and your message should still be there.
6. Restart Ollama and click **Retry**. The reply should complete.

### Observations from real-model testing

- `qwen3:4b` is a thinking build, which makes it slow (20–110 s per reply on an M4 with 16 GB). The non-thinking `qwen3:4b-instruct` (same size) should be much faster. It hasn't been downloaded or tested yet; that's the owner's choice.
- Small-model mistakes were seen: an off-by-one-week date ("Friday is 11 December" when that day had already passed), and illustrative targets in the project plan (for example "reduce time-to-productivity by 30%"). Milestone 2's Project & Operations Assistant should mark unknowns as assumptions, and Milestone 3's date tool will help with dates.

## Decision log

| # | Decision | Why |
| --- | --- | --- |
| D1 | **Built on `create-next-app` + AI SDK, not the Vercel Chatbot template.** | The template (v3.1, Apache-2.0) needs Postgres, Redis, Vercel Blob, AI Gateway and next-auth just to boot, and its build runs DB migrations. That contradicts "minimise local infrastructure". We kept its choices where they help: AI SDK v7, Streamdown for markdown, and the same Next/React majors. |
| D2 | **Ollama via `@ai-sdk/openai-compatible`** pointed at `OLLAMA_BASE_URL/v1`. | It's first-party, maintained alongside the AI SDK, avoids a community dependency, and works for hosted OpenAI-compatible APIs too (Ollama Cloud, OpenRouter, Groq). |
| D3 | **Keep qwen3 thinking on and drop it server-side** (`sendReasoning: false`). | We tested it: with `reasoning_effort: none` or `think: false`, `qwen3:4b` writes its chain of thought *into the answer*. With thinking on, Ollama returns reasoning in a separate field, which the provider maps to reasoning parts that we don't forward. |
| D4 | **Conversations stored in browser localStorage** in local mode. | This needs no database for Milestone 1 and keeps data on the user's machine. Milestone 4 replaces it with Supabase for hosted multi-user use. |
| D5 | **No component library (shadcn not installed).** | The UI needed only a few primitives. Hand-written Tailwind components keep dependencies down. This can be revisited for Agent Studio forms in Milestone 2. |
| D6 | **Hosted mode returns 503 from the chat API.** | Public operation without auth and persistent rate limits would be unsafe. Failing closed is required by the brief. |
| D7 | **Mock provider refused outside `APP_MODE=local`**, and every reply is prefixed "[Mock provider — not a real AI response]". | Tests need determinism, but a mock must never be mistaken for real AI. |
| D8 | **Conversation titles derived from the first message**, not generated by the model. | This avoids hidden model calls for trivial work. |
| D9 | **Dev and prod servers bound to 127.0.0.1.** | They aren't reachable from the local network by default. |
| D11 | **Recommend `OLLAMA_CONTEXT_LENGTH=16384` and warn in the UI**, rather than shrinking app limits to fit 4k. | 4k can't hold a thinking model's reasoning plus history. Users get a clear, verifiable fix instead of silent truncation. |
| D12 | **Chat API accepts only `application/json`** (otherwise 415). | Stops other websites from driving the local model with no-preflight cross-site POSTs. |
| D10 | **MIT licence** for NEXORA's code. | It's compatible with every dependency (MIT, Apache-2.0, ISC). Model licences are documented separately. |

## Known issues and outstanding tasks

- The CI workflow hasn't run yet because there's no GitHub remote. It needs a first push, with approval.
- `.env.local` isn't required; the defaults work. A hosted deploy would need real configuration (see `DEPLOYMENT.md`).
- `repositoryUrl` in `config/app.config.ts` is a placeholder until the GitHub repo exists.
- No in-process rate limiting exists yet. That's acceptable for a single local user, but it's required before hosted mode (Milestone 6).
- The client-side input limit (8,000 characters) is hard-coded to match the server default. If you change `CHAT_MAX_INPUT_CHARS`, the server still enforces it, and the UI will show the server's error message.

## Next steps (Milestone 2)

1. Agent schema (zod) based on the brief's example: id, name, description, version, instructions, personality, language, temperature, tools (allow-list), memoryEnabled and visibility.
2. Project & Operations Assistant as a second built-in profile, with an agent selector in the composer.
3. Agent Studio: create, edit, duplicate, delete and reset agents, with a live test pane. Persist to localStorage for now.
4. JSON import and export, validated as untrusted data. Strip unknown fields and reject executable content and credentials.
5. Server-side check that an agent's model and tools never exceed what the server allows.
