import type { UIMessage } from "ai";
import { describe, expect, it } from "vitest";
import { describeChatError } from "@/lib/ai/errors";
import { deriveTitle, toMarkdown, toPlainText } from "@/lib/storage/conversations";
import { APICallError } from "ai";

const msg = (role: "user" | "assistant", text: string): UIMessage => ({
  id: Math.random().toString(36),
  role,
  parts: [{ type: "text", text }],
});

describe("conversation helpers", () => {
  it("derives a short title from the first user message without a model call", () => {
    expect(deriveTitle([])).toBe("New conversation");
    expect(deriveTitle([msg("user", "Plan my week")])).toBe("Plan my week");
    const long = deriveTitle([msg("user", "Help me plan the rollout of a new employee onboarding system for the whole company")]);
    expect(long.length).toBeLessThanOrEqual(49);
    expect(long.endsWith("…")).toBe(true);
  });

  it("exports Markdown and plain text with both speakers", () => {
    const conversation = {
      title: "Test",
      createdAt: Date.now(),
      messages: [msg("user", "Question?"), msg("assistant", "**Answer.**")],
    };
    const md = toMarkdown(conversation, "NEXORA");
    expect(md).toContain("# Test");
    expect(md).toContain("## You\n\nQuestion?");
    expect(md).toContain("## NEXORA\n\n**Answer.**");
    const txt = toPlainText(conversation, "NEXORA");
    expect(txt).toContain("You:\nQuestion?");
    expect(txt).toContain("NEXORA:\n**Answer.**");
  });
});

describe("error descriptions", () => {
  const ctx = { provider: "ollama", modelId: "qwen3:4b" };
  const apiError = (statusCode: number) =>
    new APICallError({
      message: "boom",
      url: "http://secret-host:1234/v1/chat",
      requestBodyValues: {},
      statusCode,
      responseBody: "sk-leaked",
    });

  it("tells the user how to install a missing model", () => {
    expect(describeChatError(apiError(404), ctx)).toContain("ollama pull qwen3:4b");
  });

  it("never includes URLs or response bodies", () => {
    for (const code of [401, 404, 429, 500]) {
      const text = describeChatError(apiError(code), ctx);
      expect(text).not.toContain("secret-host");
      expect(text).not.toContain("sk-leaked");
    }
  });

  it("recognises connection failures", () => {
    const error = new TypeError("fetch failed", { cause: new Error("connect ECONNREFUSED 127.0.0.1:11434") });
    expect(describeChatError(error, ctx)).toMatch(/can't reach Ollama/);
  });
});
