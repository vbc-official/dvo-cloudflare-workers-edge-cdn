import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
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

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
