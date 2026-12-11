# Tool development

> Tools are **not implemented yet** (Milestone 3). This document is the contract they will follow, so the design can be reviewed before code is written. The current provider capabilities report `tools: false`.

## Tool contract

Each tool will be registered with:

| Field | Purpose |
| --- | --- |
| `id` | Unique, stable identifier (for example `calculator`) |
| `name`, `description` | For people and for the model |
| `inputSchema`, `outputSchema` | zod schemas. Arguments from the model are validated before execution |
| `permissions` | What the caller must be allowed to do |
| `risk` | `safe` (deterministic, no side effects), `read` (external reads) or `act` (changes something) |
| `requiresConfirmation` | `act` tools always require explicit user confirmation |
| `timeoutMs` | Hard limit per execution |
| `execute()` | Server-only implementation |

## Rules

- **Permissions are checked in code** before `execute()`: the tool must be enabled for the agent, allowed for the user, and its arguments must be valid. The model's request alone is never authorisation.
- **No arbitrary code execution, shell, file system or unrestricted network access.** For example, the calculator uses a safe expression parser, never `eval`.
- **Bounded orchestration:** a maximum number of steps and tool calls per request, a timeout, and cancellation through the request's abort signal.
- **Honest activity:** the UI shows only the tool calls that actually happened, with their real results.
- **External integrations** are optional, disabled by default and configured server-side.

## Initial catalogue (Milestone 3)

Calculator · Date and time · Task planner · Risk register (deterministic scoring) · Unit converter · Text utilities · CSV analyser (size-limited)
