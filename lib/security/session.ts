import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

/**
 * Guest sessions: a random ID issued by the server and signed with
 * SESSION_SECRET, so clients can't pick or forge their own identifier.
 * Clearing cookies yields a fresh session, which is why per-IP and global
 * limits exist as well.
 */

export const SESSION_COOKIE = "nexora_guest";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

function sign(id: string, secret: string) {
  return createHmac("sha256", secret).update(id).digest("base64url");
}

export function readSession(cookieHeader: string | null, secret: string): string | undefined {
  if (!cookieHeader) return undefined;
  const raw = cookieHeader
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);
  if (!raw) return undefined;
  const [id, signature] = decodeURIComponent(raw).split(".");
  if (!id || !signature || !/^[0-9a-f-]{36}$/.test(id)) return undefined;
  const expected = Buffer.from(sign(id, secret));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given) ? id : undefined;
}

export function issueSession(secret: string, secure: boolean): { id: string; cookie: string } {
  const id = randomUUID();
  const value = encodeURIComponent(`${id}.${sign(id, secret)}`);
  const cookie = [
    `${SESSION_COOKIE}=${value}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${MAX_AGE_SECONDS}`,
    secure ? "Secure" : "",
  ]
    .filter(Boolean)
    .join("; ");
  return { id, cookie };
}
