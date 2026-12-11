import "server-only";
import { z } from "zod";

/**
 * Server-side environment configuration, validated once per process.
 * Nothing in here is ever sent to the browser.
 */

const booleanString = z
  .enum(["true", "false"])
  .default("false")
  .transform((v) => v === "true");

const envSchema = z.object({
  APP_MODE: z.enum(["local", "hosted"]).default("local"),

  AI_PROVIDER: z.enum(["ollama", "openai-compatible", "mock"]).default("ollama"),

  OLLAMA_BASE_URL: z.url().default("http://127.0.0.1:11434"),
  OLLAMA_MODEL: z.string().min(1).default("qwen3:4b"),

  HOSTED_AI_BASE_URL: z.url().optional(),
  HOSTED_AI_API_KEY: z.string().optional(),
  HOSTED_AI_MODEL: z.string().optional(),

  AI_MAX_OUTPUT_TOKENS: z.coerce.number().int().min(64).max(32_768).default(4096),
  AI_TEMPERATURE: z.coerce.number().min(0).max(2).default(0.6),
  AI_REQUEST_TIMEOUT_MS: z.coerce.number().int().min(5_000).max(600_000).default(180_000),

  CHAT_MAX_INPUT_CHARS: z.coerce.number().int().min(100).max(100_000).default(8_000),
  CHAT_MAX_HISTORY_MESSAGES: z.coerce.number().int().min(2).max(200).default(40),
  CHAT_MAX_CONTEXT_CHARS: z.coerce.number().int().min(1_000).max(1_000_000).default(24_000),

  PUBLIC_DEMO_ENABLED: booleanString,
});

export type ServerEnv = z.infer<typeof envSchema>;

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

/** Treat empty strings in .env files as "not set". */
function clean(source: Record<string, string | undefined>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(source).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string" && entry[1].trim() !== "",
    ),
  );
}

export function parseEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = envSchema.safeParse(clean(source));
  if (!result.success) {
    // Only report variable names and problems, never values.
    const problems = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new ConfigError(`Invalid server configuration — ${problems}`);
  }
  return result.data;
}

let cached: ServerEnv | undefined;

export function getEnv(): ServerEnv {
  cached ??= parseEnv(process.env);
  return cached;
}
