import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import type { ServerEnv } from "@/lib/env";

/**
 * Public usage protection.
 *
 * Order of checks for each chat request:
 *   1. Kill switch (Redis flag — flips instantly without a redeploy)
 *   2. Per-guest and per-IP limits (checked before global ones so an abuser
 *      who is already over their own limit doesn't consume global quota)
 *   3. One generation at a time per guest (lock with a TTL)
 *   4. Application-wide request limits and an estimated daily token budget,
 *      reserved atomically in Redis before the provider is called
 *
 * Every Redis failure or timeout DENIES the request (fail closed).
 */

export type DenyReason = "disabled" | "guest-limit" | "ip-limit" | "concurrent" | "global-limit" | "unavailable";

export type AdmitResult =
  | { ok: true }
  | { ok: false; reason: DenyReason; status: number; message: string; retryAfterSeconds?: number };

export interface AdmitInput {
  sessionId: string;
  ip: string;
  estimatedTokens: number;
}

export interface UsageGuard {
  /** Persistent guards share state across serverless instances. Production requires one. */
  readonly persistent: boolean;
  admit(input: AdmitInput): Promise<AdmitResult>;
  release(sessionId: string): Promise<void>;
}

export const KILL_SWITCH_KEY = "nexora:demo:disabled";
const LOCK_TTL_SECONDS = 120; // longer than the function's maxDuration
const PREFIX = "nexora:rl";

export interface UsageLimits {
  guestPerMinute: number;
  guestPerDay: number;
  ipPerMinute: number;
  ipPerDay: number;
  globalPerMinute: number;
  globalPerDay: number;
  globalTokensPerDay: number;
}

export function limitsFromEnv(env: ServerEnv): UsageLimits {
  return {
    guestPerMinute: env.RATE_LIMIT_GUEST_PER_MINUTE,
    guestPerDay: env.RATE_LIMIT_GUEST_PER_DAY,
    ipPerMinute: env.RATE_LIMIT_IP_PER_MINUTE,
    ipPerDay: env.RATE_LIMIT_IP_PER_DAY,
    globalPerMinute: env.RATE_LIMIT_GLOBAL_PER_MINUTE,
    globalPerDay: env.RATE_LIMIT_GLOBAL_PER_DAY,
    globalTokensPerDay: env.TOKEN_BUDGET_GLOBAL_PER_DAY,
  };
}

const MESSAGES = {
  disabled: "NEXORA's public demo is switched off at the moment. Please check back later.",
  guestMinute: "You're sending messages a little quickly. Please wait a moment and try again.",
  guestDay: "You've reached today's message limit for the public demo. Please come back tomorrow.",
  concurrent: "NEXORA is still answering your previous message. Please wait for it to finish.",
  global: "NEXORA has reached its current usage limit. Please try again later.",
  unavailable: "NEXORA's usage protection is temporarily unavailable, so new messages are paused. Please try again shortly.",
};

function retryAfter(resetMs: number) {
  return Math.max(1, Math.ceil((resetMs - Date.now()) / 1000));
}

// ---------------------------------------------------------------------------
// Upstash Redis implementation (production)
// ---------------------------------------------------------------------------

interface Limiters {
  guestMinute: Ratelimit;
  guestDay: Ratelimit;
  ipMinute: Ratelimit;
  ipDay: Ratelimit;
  globalMinute: Ratelimit;
  globalDay: Ratelimit;
  globalTokens: Ratelimit;
}

export class RedisUsageGuard implements UsageGuard {
  readonly persistent = true;
  private readonly limiters: Limiters;

  constructor(
    private readonly redis: Redis,
    limits: UsageLimits,
  ) {
    const make = (prefix: string, limiter: ReturnType<typeof Ratelimit.slidingWindow>, ephemeral = true) =>
      new Ratelimit({
        redis,
        limiter,
        prefix: `${PREFIX}:${prefix}`,
        timeout: 3_000,
        analytics: false,
        // Global limiters must always consult Redis so reservations stay exact.
        ephemeralCache: ephemeral ? new Map() : false,
      });
    this.limiters = {
      guestMinute: make("guest-m", Ratelimit.slidingWindow(limits.guestPerMinute, "1 m")),
      guestDay: make("guest-d", Ratelimit.fixedWindow(limits.guestPerDay, "1 d")),
      ipMinute: make("ip-m", Ratelimit.slidingWindow(limits.ipPerMinute, "1 m")),
      ipDay: make("ip-d", Ratelimit.fixedWindow(limits.ipPerDay, "1 d")),
      globalMinute: make("global-m", Ratelimit.fixedWindow(limits.globalPerMinute, "1 m"), false),
      globalDay: make("global-d", Ratelimit.fixedWindow(limits.globalPerDay, "1 d"), false),
      globalTokens: make("global-tokens-d", Ratelimit.fixedWindow(limits.globalTokensPerDay, "1 d"), false),
    };
  }

  async admit({ sessionId, ip, estimatedTokens }: AdmitInput): Promise<AdmitResult> {
    const unavailable: AdmitResult = { ok: false, reason: "unavailable", status: 503, message: MESSAGES.unavailable };
    try {
      if (await this.redis.get(KILL_SWITCH_KEY)) {
        return { ok: false, reason: "disabled", status: 503, message: MESSAGES.disabled };
      }

      const l = this.limiters;
      const [gm, gd, im, id] = await Promise.all([
        l.guestMinute.limit(sessionId),
        l.guestDay.limit(sessionId),
        l.ipMinute.limit(ip),
        l.ipDay.limit(ip),
      ]);
      // The SDK lets requests through when Redis times out; we refuse instead.
      if ([gm, gd, im, id].some((r) => r.reason === "timeout")) return unavailable;
      if (!gm.success) return deny("guest-limit", MESSAGES.guestMinute, gm.reset);
      if (!im.success) return deny("ip-limit", MESSAGES.guestMinute, im.reset);
      if (!gd.success) return deny("guest-limit", MESSAGES.guestDay, gd.reset);
      if (!id.success) return deny("ip-limit", MESSAGES.guestDay, id.reset);

      const locked = await this.redis.set(this.lockKey(sessionId), "1", { nx: true, ex: LOCK_TTL_SECONDS });
      if (locked !== "OK") return { ok: false, reason: "concurrent", status: 429, message: MESSAGES.concurrent };

      const globalMinute = await l.globalMinute.limit("all");
      const globalDay = globalMinute.success ? await l.globalDay.limit("all") : undefined;
      const tokens = globalDay?.success ? await l.globalTokens.limit("all", { rate: estimatedTokens }) : undefined;
      const results = [globalMinute, globalDay, tokens].filter((r) => r !== undefined);
      if (results.some((r) => r.reason === "timeout")) {
        await this.release(sessionId);
        return unavailable;
      }
      const blocked = results.find((r) => !r.success);
      if (blocked) {
        await this.release(sessionId);
        return deny("global-limit", MESSAGES.global, blocked.reset);
      }
      return { ok: true };
    } catch (error) {
      console.error("[usage-guard] Redis error:", error instanceof Error ? error.message : "unknown");
      return unavailable;
    }
  }

  async release(sessionId: string) {
    try {
      await this.redis.del(this.lockKey(sessionId));
    } catch {
      /* the lock expires on its own */
    }
  }

  private lockKey(sessionId: string) {
    return `nexora:active:${sessionId}`;
  }
}

function deny(reason: DenyReason, message: string, resetMs: number): AdmitResult {
  return { ok: false, reason, status: 429, message, retryAfterSeconds: retryAfter(resetMs) };
}

// ---------------------------------------------------------------------------
// In-memory implementation (tests and local development only)
// ---------------------------------------------------------------------------

export class MemoryUsageGuard implements UsageGuard {
  /**
   * Not persistent: state lives in one process. `persistent: true` exists only
   * so tests can exercise production code paths; it cannot be set from env.
   */
  readonly persistent: boolean;
  disabled = false;
  failing = false;
  private readonly hits = new Map<string, number[]>();
  private readonly active = new Set<string>();
  private tokensUsed = 0;

  constructor(
    private readonly limits: UsageLimits,
    options: { persistent?: boolean } = {},
  ) {
    this.persistent = options.persistent ?? false;
  }

  async admit({ sessionId, ip, estimatedTokens }: AdmitInput): Promise<AdmitResult> {
    if (this.failing) return { ok: false, reason: "unavailable", status: 503, message: MESSAGES.unavailable };
    if (this.disabled) return { ok: false, reason: "disabled", status: 503, message: MESSAGES.disabled };
    const now = Date.now();
    const count = (key: string, windowMs: number) => (this.hits.get(key) ?? []).filter((t) => t > now - windowMs).length;
    const MIN = 60_000;
    const DAY = 86_400_000;
    const L = this.limits;

    if (count(`g:${sessionId}`, MIN) >= L.guestPerMinute || count(`i:${ip}`, MIN) >= L.ipPerMinute) {
      return deny("guest-limit", MESSAGES.guestMinute, now + MIN);
    }
    if (count(`g:${sessionId}`, DAY) >= L.guestPerDay || count(`i:${ip}`, DAY) >= L.ipPerDay) {
      return deny("guest-limit", MESSAGES.guestDay, now + DAY);
    }
    this.record(`g:${sessionId}`, now);
    this.record(`i:${ip}`, now);
    if (this.active.has(sessionId)) return { ok: false, reason: "concurrent", status: 429, message: MESSAGES.concurrent };
    if (
      count("global", MIN) >= L.globalPerMinute ||
      count("global", DAY) >= L.globalPerDay ||
      this.tokensUsed + estimatedTokens > L.globalTokensPerDay
    ) {
      return deny("global-limit", MESSAGES.global, now + MIN);
    }
    this.record("global", now);
    this.tokensUsed += estimatedTokens;
    this.active.add(sessionId);
    return { ok: true };
  }

  async release(sessionId: string) {
    this.active.delete(sessionId);
  }

  private record(key: string, now: number) {
    const list = this.hits.get(key) ?? [];
    list.push(now);
    this.hits.set(key, list);
  }
}

// ---------------------------------------------------------------------------

let productionGuard: RedisUsageGuard | undefined;

/** Module-scoped so the limiters' ephemeral caches survive across requests in a warm instance. */
export function getProductionGuard(env: ServerEnv): RedisUsageGuard | undefined {
  if (!env.REDIS_URL || !env.REDIS_TOKEN) return undefined;
  productionGuard ??= new RedisUsageGuard(new Redis({ url: env.REDIS_URL, token: env.REDIS_TOKEN }), limitsFromEnv(env));
  return productionGuard;
}
