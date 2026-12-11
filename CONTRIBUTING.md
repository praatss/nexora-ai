# Contributing to NEXORA AI

Thanks for your interest! NEXORA is built milestone by milestone. See [docs/ROADMAP.md](docs/ROADMAP.md) and [docs/DEVELOPMENT_PLAN.md](docs/DEVELOPMENT_PLAN.md) for what's in progress.

## Getting started

1. Follow [docs/SETUP.md](docs/SETUP.md).
2. Create a branch: `git checkout -b feature/short-description`.
3. Make your change, including tests.
4. Run `npm run check` (lint, typecheck, unit and E2E tests). All of it must pass.
5. Open a pull request describing what changed, why, and how you verified it.

## Guidelines

- **Never fabricate capability.** Don't add UI for features that don't work. Never make the model claim actions it didn't take.
- **Security in code, not prompts.** Permissions, limits and validation belong on the server.
- **No secrets** in code, tests, fixtures or logs. Configuration goes through `lib/env.ts`.
- **Tests use the mock provider** and must not call real or paid model APIs.
- Prefer small, readable changes and reuse what exists before adding dependencies.
- Use Australian English in user-facing text.
- Update `CHANGELOG.md` and the relevant docs.

## Licence

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
