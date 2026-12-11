<div align="center">

# NEXORA AI

**One intelligence. Endless possibilities.**

A modular, open-source AI agent platform that adapts to its users — running on your own computer with open-weight models through [Ollama](https://ollama.com).

</div>

![NEXORA conversation view](docs/screenshots/conversation.png)

> **Status: Milestone 1 (minimum viable chatbot) complete.** NEXORA currently runs locally as a single-user chat assistant. Agents, tools, accounts, knowledge and public deployment are on the [roadmap](docs/ROADMAP.md) and are **not** implemented yet.

## What works today

- Real-time streamed conversations with a local model (default: `qwen3:4b` via Ollama)
- Multi-turn context with server-side limits on history and input size
- Markdown rendering with tables, syntax-highlighted code (with copy), and maths (KaTeX)
- Copy, regenerate, stop, and edit-and-resend
- Conversation history stored in your browser: rename, delete, export to Markdown or plain text
- A model status indicator and clear errors when Ollama isn't running or the model isn't installed
- The model's private "thinking" is filtered out on the server and never shown as the answer
- Dark and light themes, plus a responsive layout for phones
- Branding, colours and welcome prompts controlled from one config file

| Welcome | Light theme | Mobile |
| --- | --- | --- |
| ![Welcome](docs/screenshots/welcome.png) | ![Light theme](docs/screenshots/light-theme.png) | ![Mobile](docs/screenshots/mobile.png) |

## Quick start

Requirements: **Node.js 20.9+** (developed on Node 26), **Ollama**, and roughly 4 GB of free RAM for `qwen3:4b`.

```bash
# 1. Install and start Ollama (macOS shown; see docs/SETUP.md for other systems)
brew install ollama
OLLAMA_CONTEXT_LENGTH=16384 ollama serve   # leave running in its own terminal

# 2. Download the default model (~2.5 GB)
ollama pull qwen3:4b

# 3. Install and run NEXORA
cd nexora-ai
npm install
cp .env.example .env.local   # optional — the defaults already work
npm run dev
```

Open **http://127.0.0.1:3000** and start chatting.

To use a different model, run `ollama pull <model>`, set `OLLAMA_MODEL=<model>` in `.env.local`, and restart `npm run dev`. See [docs/SETUP.md](docs/SETUP.md#choosing-a-model).

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server on 127.0.0.1:3000 |
| `npm run build` / `npm start` | Production build / serve it (bound to 127.0.0.1) |
| `npm run lint` · `npm run typecheck` | ESLint · TypeScript |
| `npm test` | Unit and API tests (Vitest, mock provider — no model needed) |
| `npm run test:e2e` | Build, then browser tests (Playwright, mock provider) |
| `npm run check` | All of the above |

## How it works

```
Browser (React, useChat)  ──POST /api/chat──▶  Next.js route handler
                                                 │ validate (zod) → pick agent → system prompt
                                                 │ → trim context → streamText()
                                                 ▼
                                       Provider layer (server-only)
                                       Ollama · OpenAI-compatible · Mock
```

The browser never sees model endpoints, API keys or the system prompt. More detail is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Documentation

- [Setup and troubleshooting](docs/SETUP.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Development plan, progress and decisions](docs/DEVELOPMENT_PLAN.md)
- [Roadmap](docs/ROADMAP.md)
- [Deployment (not yet supported — read before deploying)](docs/DEPLOYMENT.md)
- [Agent development](docs/AGENT_DEVELOPMENT.md) · [Tool development](docs/TOOL_DEVELOPMENT.md)
- [Contributing](CONTRIBUTING.md) · [Security policy](SECURITY.md) · [Changelog](CHANGELOG.md)

## Known limitations

- **Local and single-user only.** Conversations live in your browser's localStorage, so they don't sync between browsers or devices, and clearing site data deletes them.
- **Hosted mode is deliberately disabled.** With `APP_MODE=hosted`, the chat API returns 503 until authentication and persistent rate limiting exist.
- **No tools, web search, files or memory yet.** The assistant is told this and should say so rather than pretend.
- **Small local models make mistakes.** `qwen3:4b` is fast and light but can be wrong or inconsistent. Larger models give better answers if your hardware allows.
- **Thinking takes time.** `qwen3:4b` reasons before answering. Real replies took 20–110 s on an M4 with 16 GB. `qwen3:4b-instruct` is a faster, non-thinking alternative (see [SETUP](docs/SETUP.md#choosing-a-model)).
- **Ollama's default context window is small (4,096 tokens).** Start it with `OLLAMA_CONTEXT_LENGTH=16384`; NEXORA warns you if the window is too small.

## Licensing

NEXORA's source code is released under the [MIT License](LICENSE).

**Models are licensed separately.** The application's licence does not cover any AI model you run with it. For example, Qwen3 is published under Apache 2.0, and Llama, Gemma and others have their own terms. Check the licence of each model you use (`ollama show <model> --license`), especially for commercial use.

Key third-party dependencies: Next.js, React, Tailwind CSS, zod, KaTeX, clsx and tailwind-merge (MIT); Vercel AI SDK and Streamdown (Apache-2.0); and Lucide (ISC). The [Vercel Chatbot](https://github.com/vercel/chatbot) template (Apache-2.0) was evaluated but not used, and no code was copied from it (see [decision log](docs/DEVELOPMENT_PLAN.md#decision-log)).
