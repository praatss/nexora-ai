#!/usr/bin/env node
/**
 * Instantly turn NEXORA's public chat off or on, without redeploying.
 *
 *   node scripts/demo-switch.mjs off      # visitors see "the public demo is switched off"
 *   node scripts/demo-switch.mjs on
 *   node scripts/demo-switch.mjs status
 *
 * Needs the production Redis credentials (UPSTASH_REDIS_REST_URL/TOKEN or
 * KV_REST_API_URL/TOKEN). Keep them out of .env.local (which would switch your
 * dev server to production mode):
 *   npx vercel env pull .env.vercel-production --environment=production
 *   node --env-file=.env.vercel-production scripts/demo-switch.mjs off
 *   rm .env.vercel-production
 * For a permanent shutdown, set PUBLIC_DEMO_ENABLED=false in Vercel and redeploy.
 */
import { readFileSync, existsSync } from "node:fs";

const KEY = "nexora:demo:disabled";

function loadEnvFile(path) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
  }
}
loadEnvFile(".env.local");

const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
if (!url || !token) {
  console.error("Redis credentials not found. See the comment at the top of scripts/demo-switch.mjs.");
  process.exit(1);
}

async function redis(...command) {
  const res = await fetch(url, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(command),
  });
  if (!res.ok) throw new Error(`Redis request failed (HTTP ${res.status})`);
  return (await res.json()).result;
}

const action = process.argv[2];
if (action === "off") {
  await redis("SET", KEY, "1");
  console.log("Public chat is now OFF. Visitors will see a friendly 'switched off' message.");
} else if (action === "on") {
  await redis("DEL", KEY);
  console.log("Public chat is now ON (subject to PUBLIC_DEMO_ENABLED and rate limits).");
} else if (action === "status") {
  console.log((await redis("GET", KEY)) ? "Public chat: OFF (kill switch set)" : "Public chat: ON (kill switch not set)");
} else {
  console.error("Usage: node scripts/demo-switch.mjs on|off|status");
  process.exit(1);
}
