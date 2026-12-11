# Changelog

All notable changes to this project are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en-AU/1.1.0/).

## [0.1.0] — 2026-12-12

### Added — Milestone 1: minimum viable chatbot

- Next.js 16 + React 19 + Tailwind 4 application with original NEXORA branding, driven by `config/app.config.ts`.
- Ollama provider through `@ai-sdk/openai-compatible`, with configurable model (default `qwen3:4b`), plus an optional hosted OpenAI-compatible provider (untested against a live endpoint) and a labelled mock provider for tests.
- Streaming chat API with zod validation, server-built layered system prompt, context-window limits, token/time limits, abort on stop, and safe error messages.
- Private model reasoning filtered on the server.
- General Assistant personality (Australian English).
- Chat UI: welcome screen, Markdown/tables/code/maths rendering, copy, regenerate, stop, edit-and-resend, "Thinking…" indicator, model status, error with retry.
- Local conversation history: deterministic titles, rename, delete, export to Markdown/text.
- Dark/light themes and a responsive mobile layout.
- `/api/health` endpoint reporting provider status without exposing endpoints.
- Hosted mode fails closed until auth and rate limiting exist.
- Vitest (33) and Playwright (9) test suites; GitHub Actions CI workflow.
- Documentation: README, CLAUDE.md, SECURITY, CONTRIBUTING, and docs/ (plan, architecture, setup, deployment, roadmap, agent and tool development).
