import "server-only";
import { z } from "zod";

/**
 * Server-side environment configuration, validated once per process.
 * Nothing in here is ever sent to the browser.
 *
 * Two operating modes:
 *   local       — development on your computer (Ollama, mock or cloud provider)
 *   production  — public deployment: hosted provider, rate limits and a guest
 *                 session secret are mandatory, and the chat API fails closed
 *                 if any are missing. ("hosted" is accepted as an alias.)
 */

const booleanString = z
  .enum(["true", "false"])
  .default("false")
  .transform((v) => v === "true");

const optionalInt = (min: number, max: number) => z.coerce.number().int().min(min).max(max).optional();

const envSchema = z.object({
  APP_MODE: z
    .enum(["local", "production", "hosted"])
    .default("local")
    .transform((v) => (v === "hosted" ? "production" : v)),

  AI_PROVIDER: z.enum(["groq", "ollama", "openai-compatible", "mock"]).default("ollama"),
  /** Model ID for the selected provider. Falls back to OLLAMA_MODEL for Ollama, or the Groq default. */
  AI_MODEL: z.string().min(1).optional(),
  /** Reasoning effort for reasoning models (Groq gpt-oss: low | medium | high). */
  AI_REASONING_EFFORT: z.enum(["low", "medium", "high"]).default("low"),

  GROQ_API_KEY: z.string().optional(),

  OLLAMA_BASE_URL: z.url().default("http://127.0.0.1:11434"),
  OLLAMA_MODEL: z.string().min(1).default("qwen3:4b"),
  /** Only needed for Ollama Cloud (https://ollama.com). */
  OLLAMA_API_KEY: z.string().optional(),

  HOSTED_AI_BASE_URL: z.url().optional(),
  HOSTED_AI_API_KEY: z.string().optional(),

  AI_MAX_OUTPUT_TOKENS: optionalInt(64, 32_768),
  AI_TEMPERATURE: z.coerce.number().min(0).max(2).default(0.6),
  AI_REQUEST_TIMEOUT_MS: optionalInt(5_000, 600_000),

  CHAT_MAX_INPUT_CHARS: z.coerce.number().int().min(100).max(100_000).default(8_000),
  CHAT_MAX_HISTORY_MESSAGES: optionalInt(2, 200),
  CHAT_MAX_CONTEXT_CHARS: optionalInt(1_000, 1_000_000),

  PUBLIC_DEMO_ENABLED: booleanString,
  /** Secret used to sign guest session cookies (production: at least 32 characters). */
  SESSION_SECRET: z.string().optional(),

  // Upstash Redis — either name pair works (the Vercel Marketplace integration sets KV_*).
  UPSTASH_REDIS_REST_URL: z.url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),
  KV_REST_API_URL: z.url().optional(),
  KV_REST_API_TOKEN: z.string().optional(),

  RATE_LIMIT_GUEST_PER_MINUTE: z.coerce.number().int().min(1).default(5),
  RATE_LIMIT_GUEST_PER_DAY: z.coerce.number().int().min(1).default(20),
  RATE_LIMIT_IP_PER_MINUTE: z.coerce.number().int().min(1).default(8),
  RATE_LIMIT_IP_PER_DAY: z.coerce.number().int().min(1).default(40),
  RATE_LIMIT_GLOBAL_PER_MINUTE: z.coerce.number().int().min(1).default(6),
  RATE_LIMIT_GLOBAL_PER_DAY: z.coerce.number().int().min(1).default(300),
  /** Application-wide estimated token allowance per day (reserved before each request). */
  TOKEN_BUDGET_GLOBAL_PER_DAY: z.coerce.number().int().min(1_000).default(180_000),
  /**
   * Output tokens reserved per request when checking the daily budget. Defaults
   * to AI_MAX_OUTPUT_TOKENS (worst case); set it to typical measured usage to
   * serve more visitors. The provider's own limits remain the hard backstop.
   */
  TOKEN_RESERVE_OUTPUT: z.coerce.number().int().min(0).optional(),
});

type ParsedEnv = z.infer<typeof envSchema>;

export type ServerEnv = Omit<
  ParsedEnv,
  | "APP_MODE"
  | "AI_MAX_OUTPUT_TOKENS"
  | "AI_REQUEST_TIMEOUT_MS"
  | "CHAT_MAX_HISTORY_MESSAGES"
  | "CHAT_MAX_CONTEXT_CHARS"
  | "UPSTASH_REDIS_REST_URL"
  | "UPSTASH_REDIS_REST_TOKEN"
  | "KV_REST_API_URL"
  | "KV_REST_API_TOKEN"
> & {
  APP_MODE: "local" | "production";
  AI_MAX_OUTPUT_TOKENS: number;
  AI_REQUEST_TIMEOUT_MS: number;
  CHAT_MAX_HISTORY_MESSAGES: number;
  CHAT_MAX_CONTEXT_CHARS: number;
  /** Resolved Redis REST credentials, if configured under either name. */
  REDIS_URL?: string;
  REDIS_TOKEN?: string;
};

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

/**
 * Production defaults are tighter: hosted free tiers limit tokens per minute,
 * and a public demo should be cheap and quick.
 */
const MODE_DEFAULTS = {
  local: { maxOutput: 4_096, timeout: 180_000, history: 40, contextChars: 24_000 },
  production: { maxOutput: 1_536, timeout: 60_000, history: 20, contextChars: 8_000 },
} as const;

export function parseEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = envSchema.safeParse(clean(source));
  if (!result.success) {
    // Only report variable names and problems, never values.
    const problems = result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
    throw new ConfigError(`Invalid server configuration — ${problems}`);
  }
  const {
    UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN,
    KV_REST_API_URL,
    KV_REST_API_TOKEN,
    ...env
  } = result.data;
  const mode = env.APP_MODE as "local" | "production";
  const defaults = MODE_DEFAULTS[mode];
  return {
    ...env,
    APP_MODE: mode,
    AI_MAX_OUTPUT_TOKENS: env.AI_MAX_OUTPUT_TOKENS ?? defaults.maxOutput,
    AI_REQUEST_TIMEOUT_MS: env.AI_REQUEST_TIMEOUT_MS ?? defaults.timeout,
    CHAT_MAX_HISTORY_MESSAGES: env.CHAT_MAX_HISTORY_MESSAGES ?? defaults.history,
    CHAT_MAX_CONTEXT_CHARS: env.CHAT_MAX_CONTEXT_CHARS ?? defaults.contextChars,
    REDIS_URL: UPSTASH_REDIS_REST_URL ?? KV_REST_API_URL,
    REDIS_TOKEN: UPSTASH_REDIS_REST_TOKEN ?? KV_REST_API_TOKEN,
  };
}

let cached: ServerEnv | undefined;

export function getEnv(): ServerEnv {
  cached ??= parseEnv(process.env);
  return cached;
}
