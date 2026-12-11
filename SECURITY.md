# Security policy

## Reporting a vulnerability

Please **do not** open a public issue for security problems.

Report privately through GitHub's **"Report a vulnerability"** button (Security → Advisories) on this repository. If that isn't available, contact the maintainer through the address on their GitHub profile. Include steps to reproduce, the impact, and the affected version or commit.

You can expect an acknowledgement within 7 days. Please allow reasonable time for a fix before disclosing publicly.

## Scope and current posture

NEXORA is at an early stage (Milestone 1) and is designed to run **locally, for a single user**.

- Hosted mode is disabled by design. The chat API returns 503 until authentication and rate limiting exist.
- Model endpoints and API keys are read only from server environment variables and are never sent to the browser.
- The system prompt is built on the server, and client-sent `system` messages are rejected.
- The model has no tools, file access, web access or code execution.
- Conversations are stored in the user's browser (localStorage). Anyone with access to that browser profile can read them.
- Ollama has no authentication. Keep it bound to `127.0.0.1` and never expose it to a network.

## Data and third parties

In local mode with Ollama, prompts and responses stay on your computer. If you configure a hosted provider (`AI_PROVIDER=openai-compatible`), messages are sent to that provider and are subject to its data-retention policy.
