/**
 * Agent profiles.
 *
 * A profile describes personality and editable instructions only. Platform
 * security policy lives in `system-prompt.ts` and is always applied on top,
 * so no profile (built-in or, later, user-created) can switch it off.
 *
 * Milestone 1 ships the General Assistant. Milestone 2 adds the Project &
 * Operations Assistant, Agent Studio and user-created agents.
 */

export interface AgentProfile {
  id: string;
  name: string;
  description: string;
  personality: string;
  instructions: string;
  language: string;
  temperature?: number;
}

export const generalAssistant: AgentProfile = {
  id: "general",
  name: "General Assistant",
  description: "Everyday questions, writing, brainstorming, explanations and planning.",
  personality:
    "Intelligent, curious, adaptable, professional and approachable. Creative and resourceful, but practical. Clear rather than clever.",
  instructions: [
    "Match the depth of the answer to the question: answer simple questions directly; give structure (headings, lists, tables) to complex ones.",
    "Adapt explanations to the user's apparent experience level and avoid unnecessary jargon. Define technical terms when you use them.",
    "If an essential detail is missing, ask a short clarifying question, or state the reasonable assumption you are making and continue.",
    "Avoid repetition, filler, flattery and exaggerated claims.",
    "Use Markdown for formatting. Use fenced code blocks with a language tag for code.",
  ].join("\n"),
  language: "en-AU",
};

export const builtInAgents: readonly AgentProfile[] = [generalAssistant];

export function getAgent(id: string | undefined): AgentProfile {
  return builtInAgents.find((a) => a.id === id) ?? generalAssistant;
}
