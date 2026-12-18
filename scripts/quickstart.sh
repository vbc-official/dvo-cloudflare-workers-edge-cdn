#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="136"
SKILL_SLUG="dvo-cloudflare-workers-edge-cdn"
REPO_URL="https://github.com/vbc-official/dvo-cloudflare-workers-edge-cdn.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Zone & Origin Setup" "Domain name, origin server IP/hostname, and SSL/TLS mode (Full Strict)."
  printf '  - %s: %s\n' "Caching Matrix" "Static assets, cacheable HTML/API paths, and bypass rules (cookies, /api/auth, /admin)."
  printf '  - %s: %s\n' "Edge Logic" "Worker responsibilities (headers, redirects, auth check, KV/R2 lookup) and Wrangler config."
  printf '  - %s: %s\n' "WAF & Rate Limits" "Protected endpoints (login, checkout, search), geo/ASN rules, and bot challenge thresholds."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Full (Strict) TLS and origin IP protection verified"
  printf '%s\n' "2. [ ] Cache Rules with query-string normalization and auth bypass"
  printf '%s\n' "3. [ ] Tested Cloudflare Worker (wrangler.toml + source) deployed to staging/prod"
  printf '%s\n' "4. [ ] WAF and rate-limiting rules verified with zero false-positive blocks"
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
