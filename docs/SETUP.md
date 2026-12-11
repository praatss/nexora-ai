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
ollama serve          # keeps running; use a separate terminal, or open the Ollama desktop app instead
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

Open http://127.0.0.1:3000. The sidebar footer shows whether the model is ready.

## Choosing a model

Any chat model available in Ollama works. Pull it, then set it in `.env.local`:

```bash
ollama pull llama3.2:3b
echo 'OLLAMA_MODEL=llama3.2:3b' >> .env.local
# restart npm run dev
```

Rough guidance for Apple Silicon or other machines (always check the model page for current sizes and licences):

| RAM | Suggested starting models | Notes |
| --- | --- | --- |
| 8 GB | `qwen3:1.7b`, `llama3.2:3b`, `gemma3:1b` | Fast, but limited reasoning |
| 16 GB | `qwen3:4b` (default), `qwen3:8b`, `gemma3:4b` | A good balance |
| 32 GB+ | `qwen3:14b`, `gpt-oss:20b`, `mistral-small` | Better quality, slower |

Don't download very large models (30B+) unless you know your machine can run them. See the model sizes at https://ollama.com/library.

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
| Answers stop mid-sentence | Raise `AI_MAX_OUTPUT_TOKENS` in `.env.local`. |
| "The model took too long" | Use a smaller model, or raise `AI_REQUEST_TIMEOUT_MS`. |
| "Invalid server configuration" in the server log | A value in `.env.local` is malformed. The log names the variable. |
| Port 3000 in use | `npm run dev -- -p 3001` |
| History disappeared | History is stored in this browser only. Another browser, a private window or cleared site data all start empty. |
