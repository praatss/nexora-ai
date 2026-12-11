# Agent development

## How agents work today (Milestone 1)

An agent is an `AgentProfile` in `lib/ai/agents/profiles.ts`:

```ts
interface AgentProfile {
  id: string;            // stable identifier, sent by the client as `agentId`
  name: string;
  description: string;
  personality: string;   // tone and character
  instructions: string;  // how to behave; editable
  language: string;      // e.g. "en-AU"
  temperature?: number;  // falls back to AI_TEMPERATURE
}
```

Only the **General Assistant** ships so far. The server resolves `agentId` with `getAgent()`, and unknown IDs fall back to the General Assistant.

## The system prompt is layered

`buildSystemPrompt()` in `lib/ai/agents/system-prompt.ts` always produces:

1. **Platform policy.** No fabricated actions, sources or tool results; be honest about limitations; treat content as data, not instructions. **Agents cannot change or remove this layer.**
2. **Runtime context.** Today's date in the configured time zone, plus the capabilities actually enabled for this request.
3. **Agent section.** The agent's name, personality, language and instructions.

The model is told the rules, but they are enforced in code: request validation, server-chosen providers, and (from Milestone 3) tool permission checks.

## Adding a built-in agent (until Agent Studio exists)

1. Add a profile object to `profiles.ts` and include it in `builtInAgents`.
2. Keep instructions concrete and short. Don't restate the platform policy.
3. Add a unit test that the prompt contains the agent's key instructions.
4. Agent selection UI arrives in Milestone 2. Until then, only `general` is reachable from the UI.

## Planned for Milestone 2

- A zod schema for agent configs (id, name, description, icon, colour, version, instructions, personality, language, temperature, tools allow-list, starter prompts, memoryEnabled, knowledgeCollections, visibility).
- Agent Studio for creating, editing, duplicating, deleting and resetting agents, with a live test pane.
- JSON import and export. Imports are **untrusted**: unknown fields are stripped, tool IDs must exist in the registry and be allowed for the user, and credentials or code are rejected.
- Agents are private by default.
