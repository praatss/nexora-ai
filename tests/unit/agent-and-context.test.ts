import { describe, expect, it } from "vitest";
import { generalAssistant, getAgent } from "@/lib/ai/agents/profiles";
import { buildSystemPrompt, platformPolicy } from "@/lib/ai/agents/system-prompt";
import { selectContextWindow } from "@/lib/ai/context";
import type { PlainMessage } from "@/lib/validation/chat";

describe("system prompt", () => {
  const prompt = buildSystemPrompt(generalAssistant, {
    now: new Date("2026-12-12T00:00:00Z"),
    timeZone: "Australia/Sydney",
    enabledCapabilities: [],
  });

  it("puts platform policy before the editable agent section", () => {
    expect(prompt.indexOf(platformPolicy())).toBe(0);
    expect(prompt.indexOf("Active agent:")).toBeGreaterThan(platformPolicy().length);
  });

  it("states that no tools are available when none are enabled", () => {
    expect(prompt).toMatch(/no tools, web search, file access or memory are enabled/);
  });

  it("includes the date in the configured time zone", () => {
    expect(prompt).toMatch(/Saturday,? 12 December 2026/);
  });

  it("defaults to Australian English", () => {
    expect(prompt).toContain("Australian English");
  });

  it("falls back to the General Assistant for unknown agent IDs", () => {
    expect(getAgent("does-not-exist").id).toBe("general");
    expect(getAgent(undefined).id).toBe("general");
  });
});

describe("context window", () => {
  const msgs = (n: number): PlainMessage[] =>
    Array.from({ length: n }, (_, i) => ({ role: i % 2 === 0 ? "user" : "assistant", content: `message ${i}` }));

  it("keeps everything when under the limits", () => {
    expect(selectContextWindow(msgs(5), { maxMessages: 10, maxChars: 10_000 })).toHaveLength(5);
  });

  it("drops the oldest messages beyond the message limit and starts with a user turn", () => {
    const window = selectContextWindow(msgs(11), { maxMessages: 4, maxChars: 10_000 });
    expect(window.at(-1)?.content).toBe("message 10");
    expect(window[0].role).toBe("user");
    expect(window.length).toBeLessThanOrEqual(4);
  });

  it("respects the character budget but always keeps the latest message", () => {
    const big: PlainMessage[] = [
      { role: "user", content: "a".repeat(500) },
      { role: "assistant", content: "b".repeat(500) },
      { role: "user", content: "c".repeat(2_000) },
    ];
    const window = selectContextWindow(big, { maxMessages: 10, maxChars: 1_000 });
    expect(window).toHaveLength(1);
    expect(window[0].content[0]).toBe("c");
  });
});
