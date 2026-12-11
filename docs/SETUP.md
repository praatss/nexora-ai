# Setup

## 1. Prerequisites

| Tool | Why | Check |
| --- | --- | --- |
| Node.js 20.9 or newer | Runs Next.js | `node --version` |
| Ollama | Runs the AI model locally | `ollama --version` |
| Git | Version control | `git --version` |

**macOS (Homebrew):**

```bash
brew install node ollama
```

**Windows:** install Node.js LTS from https://nodejs.org and Ollama from https://ollama.com/download.

**Linux:** install Node via your package manager or [nvm](https://github.com/nvm-sh/nvm). For Ollama, follow the official instructions at https://ollama.com/download. Read any install script before you run it.

## 2. Start Ollama and download a model

```bash
OLLAMA_CONTEXT_LENGTH=16384 ollama serve   # keeps running; use a separate terminal (see "Context window" below)
ollama pull qwen3:4b  # about 2.5 GB, downloaded once
ollama run qwen3:4b "Say hello"   # optional sanity check (type /bye to exit)
```

Ollama listens on `http://127.0.0.1:11434`. **Do not** expose it to your network or the internet, because it has no authentication.

## 3. Run NEXORA

```bash
npm install
cp .env.example .env.local   # optional; edit to change the model or limits
npm run dev
```

Open http://127.0.0.1:3000 for the landing page, or http://127.0.0.1:3000/chat for the chat. The status pill in the chat's top bar shows whether the model is ready.

**No Ollama?** You can develop against the cloud instead: set `AI_PROVIDER=groq` and `GROQ_API_KEY` in `.env.local` (see [CLOUD.md](CLOUD.md)), or use `AI_PROVIDER=mock` for a labelled test double.

## Choosing a model

Any chat model available in Ollama works. Pull it, then set it in `.env.local`:

```bash
ollama pull llama3.2:3b
echo 'OLLAMA_MODEL=llama3.2:3b' >> .env.local
# restart npm run dev
```

Models below were checked on ollama.com/library on 12 December 2026. Tags and sizes change, so re-check before pulling.

| Model tag | Download | Notes |
| --- | --- | --- |
| `qwen3:4b` (default) | 2.5 GB | "Thinking" build (2507). Good quality for its size, but slow: replies took 20–110 s on a 16 GB Apple-silicon laptop, because it reasons first |
| `qwen3:4b-instruct` | 2.5 GB | Non-thinking build of the same size. Should answer much faster. **Recommended if speed matters** (not yet tested with NEXORA) |
| `qwen3:1.7b` | 1.4 GB | For 8 GB machines. Limited quality |
| `qwen3:8b` | 5.2 GB | Better quality, needs about 16 GB of RAM |
| `llama3.2:3b` | 2.0 GB | Meta's Llama licence. Tools capable |
| `gemma3:4b` | 3.4 GB | Gemma Terms of Use. Accepts images (NEXORA doesn't use vision yet) |
| `gpt-oss:20b` | 14 GB | Apache 2.0, thinking model. Needs 16 GB or more and will be tight on 16 GB |

Don't download very large models (30B+) unless you know your machine can run them.

### Context window (important)

Ollama gives models a **4,096-token** context window by default. The prompt, conversation history, hidden thinking and the answer all have to fit inside it, and older messages are silently dropped when they don't. Start Ollama with a bigger window:

```bash
OLLAMA_CONTEXT_LENGTH=16384 ollama serve
```

With the Ollama desktop app, set the context length in its settings instead. With `qwen3:4b`, a 16k window uses about 5 GB of memory. NEXORA shows a warning above the composer if the loaded model has less than 8,192 tokens.

**Licences:** each model has its own licence. Check with `ollama show <model> --license` before using a model commercially.

**Thinking models:** models such as `qwen3` reason before answering. NEXORA hides that reasoning and shows "Thinking…" until the answer starts. `AI_MAX_OUTPUT_TOKENS` includes thinking tokens, so raise it if long answers get cut off.

## Testing without a model

```bash
AI_PROVIDER=mock npm run dev
```

Every reply is prefixed **[Mock provider — not a real AI response]**. The mock provider is only allowed when `APP_MODE=local`.

## Running the tests

```bash
npm test                    # Vitest unit + API tests
npx playwright install chromium   # first time only
npm run test:e2e            # production build + browser tests (mock provider)
npm run check               # lint + typecheck + all tests
```

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Sidebar shows **Ollama not reachable** | Start Ollama (`ollama serve` or the desktop app). Check with `curl http://127.0.0.1:11434/api/tags`. |
| **Model not installed** | `ollama pull <model>` using the name in `OLLAMA_MODEL`. `ollama list` shows what's installed. |
| First reply is very slow | The model loads into memory on first use (10–30 s). Later replies are faster. |
| Answers stop mid-sentence, or a "length limit" notice appears | Raise `AI_MAX_OUTPUT_TOKENS` in `.env.local`, or switch to `qwen3:4b-instruct` (no thinking tokens). |
| Warning about the context window | Restart Ollama with `OLLAMA_CONTEXT_LENGTH=16384`. |
| Replies take a minute or more | That's `qwen3:4b` thinking. Try `qwen3:4b-instruct`. |
| "The model took too long" | Use a smaller model, or raise `AI_REQUEST_TIMEOUT_MS`. |
| "Invalid server configuration" in the server log | A value in `.env.local` is malformed. The log names the variable. |
| Port 3000 in use | `npm run dev -- -p 3001` |
| History disappeared | History is stored in this browser only. Another browser, a private window or cleared site data all start empty. |
