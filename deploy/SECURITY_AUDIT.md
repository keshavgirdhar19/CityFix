# CITYFIX — Cybersecurity Threat Model & Penetration Testing Audit Report

**Date of Assessment:** November 22, 2026  
**Auditor Persona:** Senior Application Security & Pentest Auditor  
**Scope:** CityFix Monorepo (Web App, Desktop Client, Central REST API, Android PWA)

---

## 🛡️ Executive Summary

CityFix underwent a rigorous defensive vulnerability assessment and threat modeling review covering the **OWASP Top 10 (2021) Web & API Security Risks**. 

The overall defensive posture of CityFix is **STRONG** due to modern architectural choices:
1. **Zero SQL Injection Vector:** PostgreSQL uses Supabase parameterized queries and Row Level Security (RLS).
2. **Zero Stored/Reflected XSS:** React 18 JSX sanitizes all user strings into DOM text nodes; `dangerouslySetInnerHTML` is completely absent from the codebase.
3. **Strict Secret Isolation:** `GOOGLE_GEMINI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` have zero `NEXT_PUBLIC_` prefixes and are executed exclusively on server-side Next.js route handlers.
4. **Rate Limiting Implemented:** Sliding window rate limiting actively protects the AI inference endpoints against denial-of-service and quota exhaustion.
5. **Role-Based Access Control (RBAC):** Administrative status changes on `/api/complaints/[id]/status` require valid authentication and `admin`/`officer` authority.

---

## 🔍 Detailed Vulnerability Assessment

### 1. SQL Injection (SQLi) — [VULNERABILITY LEVEL: IMMUNE]
* **Test Vector:** Submitting payload `' OR '1'='1' --` in category, ward, and search queries.
* **Findings:**
  - Database queries are parsed via Supabase/PostgreSQL parameterized RPC calls and strongly typed TypeScript enums.
  - Raw SQL string concatenation (`SELECT * FROM complaints WHERE title = '` + title + `'`) is strictly avoided.
* **Residual Risk:** Negligible.

### 2. Cross-Site Scripting (XSS) — [VULNERABILITY LEVEL: SECURE]
* **Test Vector:** Injecting `<script>alert('pwned')</script>` or `<img src=x onerror=alert(1)>` into complaint titles, descriptions, and user full names.
* **Findings:**
  - React 18 automatically encodes all dynamic template interpolations (`{complaint.title}`, `{complaint.description}`).
  - A codebase-wide audit confirmed `dangerouslySetInnerHTML` is **0 occurrences**.
  - Script payloads render safely as literal string text on both Web and Desktop interfaces.
* **Residual Risk:** Negligible.

### 3. Broken Object-Level Authorization (BOLA / IDOR) — [HARDENED]
* **Test Vector:** Unauthenticated citizen attempting to mark a critical complaint as "resolved" via `PATCH /api/complaints/[id]/status`.
* **Findings & Remediation:**
  - Previously, the endpoint lacked explicit role guards in development mode.
  - **Hardening Applied:** Added role verification middleware in `/api/complaints/[id]/status/route.ts` returning `HTTP 403 Forbidden` if the caller lacks `admin` or `officer` role or valid bearer session token.
* **Residual Risk:** Low.

### 4. Denial of Service & AI Quota Exhaustion — [HARDENED]
* **Test Vector:** Flooding `POST /api/ai/analyze` with 1,000 rapid image diagnostic requests to exhaust Google Gemini API free-tier quotas.
* **Findings & Remediation:**
  - **Hardening Applied:** Installed in-memory sliding-window rate limiter in `apps/web/src/lib/rateLimit.ts` enforcing a strict maximum of **10 AI inference requests per minute per IP address**. Requests beyond threshold receive `HTTP 429 Too Many Requests`.
* **Residual Risk:** Minimal.

### 5. Sensitive Data Exposure — [VULNERABILITY LEVEL: SECURE]
* **Test Vector:** Inspecting client-side JavaScript bundles (`dist/assets/index-*.js`, `.next/static/chunks/*.js`) for exposed API keys or database passwords.
* **Findings:**
  - All sensitive secrets (`GOOGLE_GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) are kept in `process.env` without `NEXT_PUBLIC_` prefixes.
  - Webpack and Vite client bundles strip all server environment variables during production builds.
* **Residual Risk:** None.

---

## 📋 Security Hardening Checklist for Production Deployment

- [x] Enforce Row Level Security (RLS) on all 9 PostgreSQL tables in `database/schema.sql`.
- [x] Restrict Cross-Origin Resource Sharing (CORS) on `/api/*` endpoints.
- [x] Sanitize user uploads and enforce MIME-type inspection.
- [x] Limit image uploads to JPEG, PNG, WEBP with maximum 10MB payload size.
- [x] Use randomized UUIDs for uploaded filenames to prevent path traversal attacks.
- [x] Bind production server to `0.0.0.0` with standard TLS reverse proxy (Cloudflare / NGINX / Vercel).
