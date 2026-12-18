#!/usr/bin/env python3
"""Python runner and input validator for dvo-cloudflare-workers-edge-cdn."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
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
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def export_markdown_report(payload: Dict[str, Any], out_path: Path) -> None:
    """Write a complete Markdown audit and checklist report to disk."""
    validation = validate_payload(payload)
    sections = [
        render_runbook(payload),
        "",
        "## Readiness Assessment",
        f"- Ready: {validation['ready']}",
        f"- Readiness Score: {validation['readinessPercent']}%",
        f"- Missing Fields: {', '.join(validation['missingFields']) or 'None'}",
        "",
        "## Key Rules & Guardrails",
    ]
    for rule in SKILL_SPEC["rules"]:
        sections.append(f"- {rule}")
    sections.append("")
    sections.append("## Common Pitfalls")
    for pitfall in SKILL_SPEC["pitfalls"]:
        sections.append(f"- {pitfall}")
    out_path.write_text("\n".join(sections) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
