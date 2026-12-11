# Security policy

## Reporting a vulnerability

Please **do not** open a public issue for security problems.

Report privately through GitHub's **Security → Report a vulnerability** on this repository. Include steps to reproduce, the impact, and the affected commit or URL. You can expect an acknowledgement within 7 days. Please allow reasonable time for a fix before disclosing publicly.

## Current security posture

- **Secrets stay on the server.** Provider keys, Redis credentials and the session secret come from server environment variables and are never sent to the browser. A browser test scans the shipped bundles.
- **The model and endpoint are chosen by the server.** Production refuses local and private-network inference endpoints, and the mock provider.
- **Fail closed.** If any production safeguard is missing, or if the rate-limit store errors or times out, chat requests are refused.
- **Public usage protection.** Signed guest sessions; per-guest, per-IP and global request limits; an estimated daily token budget; one generation at a time per guest; an instant kill switch.
- **Request hygiene.** JSON only, same-origin `Origin` check in production, body size cap, zod validation, and client-sent `system` messages rejected.
- **Output rendering.** Markdown is rendered with HTML hardening. Raw HTML from the model is not executed.
- **Privacy.** Conversation content isn't logged or stored on the server. History stays in the visitor's browser. Messages are sent to the configured AI provider (GroqCloud in the public deployment) to generate replies.
- **No tools.** The assistant has no web access, file access, code execution or external actions.

## Known limitations

- Someone rotating many IP addresses can use up the global daily allowance (denial of service). The provider's free-plan limits stop this from turning into charges.
- Guest identity relies on a cookie plus IP. There are no accounts yet.
- Automated tests and reviews reduce risk but don't prove the absence of vulnerabilities.
