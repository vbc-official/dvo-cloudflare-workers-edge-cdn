#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
  "id": "136",
  "slug": "dvo-cloudflare-workers-edge-cdn",
  "title": "Edge Compute, Caching Rules, and WAF with Cloudflare Workers",
  "description": "Implements low-latency Cloudflare Workers, Cache Rules, WAF custom rules, and origin shielding to offload origin servers and block abusive traffic at the edge.",
  "category": "Cloud, DevOps & Platform",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Zone & Origin Setup",
      "detail": "Domain name, origin server IP/hostname, and SSL/TLS mode (Full Strict)."
    },
    {
      "field": "Caching Matrix",
      "detail": "Static assets, cacheable HTML/API paths, and bypass rules (cookies, /api/auth, /admin)."
    },
    {
      "field": "Edge Logic",
      "detail": "Worker responsibilities (headers, redirects, auth check, KV/R2 lookup) and Wrangler config."
    },
    {
      "field": "WAF & Rate Limits",
      "detail": "Protected endpoints (login, checkout, search), geo/ASN rules, and bot challenge thresholds."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Enforce Full (Strict) TLS and Origin Lockdown",
      "actions": [
        "Set Cloudflare SSL/TLS mode to Full (Strict) with an Origin CA cert or valid Let's Encrypt cert on the origin.",
        "Configure Authenticated Origin Pulls or origin firewall rules so attackers cannot bypass Cloudflare."
      ]
    },
    {
      "stepTitle": "Define Cache Rules and Normalization",
      "actions": [
        "Create Cache Rules for immutable hashed assets (long edge TTL) and stale-while-revalidate for semi-static pages.",
        "Strip tracking query parameters (utm_*, fbclid) from cache keys to maximize cache hit ratio."
      ]
    },
    {
      "stepTitle": "Develop and Test Cloudflare Worker",
      "actions": [
        "Scaffold Worker with wrangler.toml, TypeScript types, and environment bindings (KV, R2, Durable Objects).",
        "Stream responses where possible and handle upstream errors with graceful fallback or stale cache."
      ]
    },
    {
      "stepTitle": "Configure WAF and Rate Limiting Rules",
      "actions": [
        "Enable Cloudflare Managed Ruleset and add custom WAF rules for admin path protection and bad user-agents.",
        "Add rate-limiting rules on POST /login, /api/auth/*, and expensive search endpoints."
      ]
    },
    {
      "stepTitle": "Verify Cache Hit Ratio and Edge Headers",
      "actions": [
        "Inspect CF-Cache-Status (HIT, MISS, BYPASS, DYNAMIC) across representative URLs.",
        "Run wrangler tail and monitor Cloudflare Analytics for 4xx/5xx spikes and WAF block false positives."
      ]
    }
  ],
  "rules": [
    "Always use SSL/TLS 'Full (Strict)' - never 'Flexible', which sends plaintext HTTP between Cloudflare and origin.",
    "Target edge cache hit ratio >= 85% for static/media workloads and >= 60% for cacheable SSR/API responses.",
    "Never cache Set-Cookie responses at the edge unless explicitly stripped on public static routes."
  ],
  "pitfalls": [
    "Caching HTML pages that contain user session state or CSRF tokens, leaking one user's session to another.",
    "Leaving origin IP exposed in DNS history or MX/subdomains, allowing attackers to bypass Cloudflare WAF.",
    "Setting SSL mode to Flexible when the origin forces HTTPS redirects, causing an infinite ERR_TOO_MANY_REDIRECTS loop."
  ],
  "checklist": [
    "Full (Strict) TLS and origin IP protection verified",
    "Cache Rules with query-string normalization and auth bypass",
    "Tested Cloudflare Worker (wrangler.toml + source) deployed to staging/prod",
    "WAF and rate-limiting rules verified with zero false-positive blocks"
  ]
};

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
