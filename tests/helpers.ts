import { parseEnv, type ServerEnv } from "@/lib/env";

export function testEnv(overrides: Record<string, string> = {}): ServerEnv {
  return parseEnv({ AI_PROVIDER: "mock", APP_MODE: "local", ...overrides });
}

export function chatBody(messages: { role: string; text: string }[], extra: Record<string, unknown> = {}) {
  return JSON.stringify({
    id: "test-chat",
    messages: messages.map((m, i) => ({ id: `m${i}`, role: m.role, parts: [{ type: "text", text: m.text }] })),
    ...extra,
  });
}

export function chatRequest(body: string) {
  return new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });
}

/** Reads a UI message stream response and returns the concatenated text and any error text. */
export async function readUIStream(res: Response) {
  const raw = await res.text();
  let text = "";
  const errors: string[] = [];
  const types: string[] = [];
  for (const line of raw.split("\n")) {
    if (!line.startsWith("data: ") || line === "data: [DONE]") continue;
    const chunk = JSON.parse(line.slice(6)) as { type: string; delta?: string; errorText?: string };
    types.push(chunk.type);
    if (chunk.type === "text-delta") text += chunk.delta ?? "";
    if (chunk.type === "error") errors.push(chunk.errorText ?? "");
  }
  return { text, errors, types, raw };
}
