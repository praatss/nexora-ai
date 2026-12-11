# Cloud configuration guide

A short guide to running NEXORA with a hosted model. The full production checklist is in [DEPLOYMENT.md](DEPLOYMENT.md).

## Use Groq locally (development)

```bash
# .env.local
AI_PROVIDER=groq
GROQ_API_KEY=gsk_...            # from https://console.groq.com/keys, never commit it
AI_MODEL=openai/gpt-oss-20b
```

Run `npm run dev`. Local mode has no rate limits and no guest sessions; those only apply with `APP_MODE=production`.

## Switch models or providers

| Want | Set |
| --- | --- |
| A different Groq model | `AI_MODEL=<id>` from https://console.groq.com/docs/models. Prefer *production* models over preview ones |
| Ollama Cloud | `AI_PROVIDER=ollama`, `OLLAMA_BASE_URL=https://ollama.com`, `OLLAMA_API_KEY=...`, `AI_MODEL=<cloud model>` |
| Another OpenAI-compatible API (OpenRouter, etc.) | `AI_PROVIDER=openai-compatible`, `HOSTED_AI_BASE_URL`, `HOSTED_AI_API_KEY`, `AI_MODEL` |
| Your own computer | `AI_PROVIDER=ollama` (local mode only; production refuses local endpoints) |

After changing the production model, update `modelAttribution` in `config/app.config.ts`, so the footer and the privacy page stay accurate.

To add a new provider, add a case to `resolveProvider()` in `lib/ai/providers/index.ts`. Return the model, its host name for attribution, and whether it's a cloud provider.

## Rate limiting

Production uses Upstash Redis (`UPSTASH_REDIS_REST_*` or `KV_REST_API_*`). The checks, in order, are:

1. Kill switch (`scripts/demo-switch.mjs`, see DEPLOYMENT.md)
2. Per-guest and per-IP limits per minute and per day
3. One generation at a time per guest
4. Global requests per minute and per day, plus an estimated daily token budget

If Redis is unreachable or slow, requests are **refused**, never let through.

## Personality and branding

- Personality and instructions: `lib/ai/agents/profiles.ts` (`generalAssistant`).
- Non-editable safety rules: `platformPolicy()` in `lib/ai/agents/system-prompt.ts`.
- Name, taglines, welcome prompts and attribution: `config/app.config.ts`.
- Colours: tokens at the top of `app/globals.css`. Logo: `components/brand/logo.tsx` and `app/icon.svg`.
