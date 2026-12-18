---
name: dvo-cloudflare-workers-edge-cdn
description: >-
  Use when: Origin servers face high bandwidth costs or latency for globally distributed users. Implements low-latency Cloudflare Workers, Cache Rules, WAF custom rules, and origin shielding to offload origin servers and block abusive traffic at the edge. Produces: Full (Strict) TLS and origin IP protection verified. | Kích hoạt khi cần: Tính toán biên, Cache Rules và WAF với Cloudflare Workers - Triển khai Cloudflare Workers độ trễ thấp, Cache Rules, luật WAF tùy chỉnh và origin shielding để giảm tải máy chủ gốc và chặn lưu lượng xấu ngay tại biên..
---

# Edge Compute, Caching Rules, and WAF with Cloudflare Workers (Tính toán biên, Cache Rules và WAF với Cloudflare Workers)

> **Language Rule / Quy tắc ngôn ngữ:** Respond in the user's language (English or Vietnamese) or bilingually when requested.
> **Category / Danh mục:** Cloud, DevOps & Platform | **Repository:** `vbc-official/dvo-cloudflare-workers-edge-cdn`
> **VI Summary:** Triển khai Cloudflare Workers độ trễ thấp, Cache Rules, luật WAF tùy chỉnh và origin shielding để giảm tải máy chủ gốc và chặn lưu lượng xấu ngay tại biên.

## 1. When to Use / Khi nào kích hoạt
- Origin servers face high bandwidth costs or latency for globally distributed users.
- Implementing edge redirects, A/B routing, JWT verification, or custom cache keys without touching origin code.
- Mitigating credential stuffing, scraper bots, or L7 DDoS bursts using Cloudflare WAF and Rate Limiting.

## 2. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn
- Cache aggressively at the edge using explicit Cache-Control, stale-while-revalidate, and normalized Cache Keys, while bypassing cache strictly on personalized/auth routes.
- Keep Workers stateless, sub-5ms CPU time, and avoid buffering large response bodies unnecessarily.
- Protect the origin IP completely via Authenticated Origin Pulls (mTLS) or firewall allowlisting of Cloudflare IP ranges.

## 3. Required Inputs / Dữ liệu đầu vào
| Input Field | Requirement & Format |
| :--- | :--- |
| **Zone & Origin Setup** | Domain name, origin server IP/hostname, and SSL/TLS mode (Full Strict). |
| **Caching Matrix** | Static assets, cacheable HTML/API paths, and bypass rules (cookies, /api/auth, /admin). |
| **Edge Logic** | Worker responsibilities (headers, redirects, auth check, KV/R2 lookup) and Wrangler config. |
| **WAF & Rate Limits** | Protected endpoints (login, checkout, search), geo/ASN rules, and bot challenge thresholds. |

## 4. Step-by-Step Workflow / Quy trình thực hiện
### Step 1: Enforce Full (Strict) TLS and Origin Lockdown
  - Set Cloudflare SSL/TLS mode to Full (Strict) with an Origin CA cert or valid Let's Encrypt cert on the origin.
  - Configure Authenticated Origin Pulls or origin firewall rules so attackers cannot bypass Cloudflare.

### Step 2: Define Cache Rules and Normalization
  - Create Cache Rules for immutable hashed assets (long edge TTL) and stale-while-revalidate for semi-static pages.
  - Strip tracking query parameters (utm_*, fbclid) from cache keys to maximize cache hit ratio.

### Step 3: Develop and Test Cloudflare Worker
  - Scaffold Worker with wrangler.toml, TypeScript types, and environment bindings (KV, R2, Durable Objects).
  - Stream responses where possible and handle upstream errors with graceful fallback or stale cache.

### Step 4: Configure WAF and Rate Limiting Rules
  - Enable Cloudflare Managed Ruleset and add custom WAF rules for admin path protection and bad user-agents.
  - Add rate-limiting rules on POST /login, /api/auth/*, and expensive search endpoints.

### Step 5: Verify Cache Hit Ratio and Edge Headers
  - Inspect CF-Cache-Status (HIT, MISS, BYPASS, DYNAMIC) across representative URLs.
  - Run wrangler tail and monitor Cloudflare Analytics for 4xx/5xx spikes and WAF block false positives.

## 5. Rules, Formulas & Guardrails / Quy tắc kiểm soát
- Always use SSL/TLS 'Full (Strict)' - never 'Flexible', which sends plaintext HTTP between Cloudflare and origin.
- Target edge cache hit ratio >= 85% for static/media workloads and >= 60% for cacheable SSR/API responses.
- Never cache Set-Cookie responses at the edge unless explicitly stripped on public static routes.

## 6. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu
### Common Pitfalls to Avoid
- [!] Caching HTML pages that contain user session state or CSRF tokens, leaking one user's session to another.
- [!] Leaving origin IP exposed in DNS history or MX/subdomains, allowing attackers to bypass Cloudflare WAF.
- [!] Setting SSL mode to Flexible when the origin forces HTTPS redirects, causing an infinite ERR_TOO_MANY_REDIRECTS loop.

### Verification Checklist
- [ ] Full (Strict) TLS and origin IP protection verified
- [ ] Cache Rules with query-string normalization and auth bypass
- [ ] Tested Cloudflare Worker (wrangler.toml + source) deployed to staging/prod
- [ ] WAF and rate-limiting rules verified with zero false-positive blocks
