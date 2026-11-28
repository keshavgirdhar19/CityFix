<div align="center">

# CityFix — Worldwide Civic Issue Map & Emergency Navigation Platform

**Live Location • Real-Time OpenStreetMap Routing • Shared Cloud Databases • Web + Windows EXE + Native Android APK**

[![Live Web App](https://img.shields.io/badge/Website-Live%20on%20Vercel-0d9488?style=for-the-badge&logo=vercel&logoColor=white)](https://cityfix-civic.vercel.app)
[![Download Android APK](https://img.shields.io/badge/Android-Download%20APK-16a34a?style=for-the-badge&logo=android&logoColor=white)](https://cityfix-civic.vercel.app/CityFix.apk)
[![OpenStreetMap](https://img.shields.io/badge/Maps-OpenStreetMap%20%2B%20OSRM-2563eb?style=for-the-badge&logo=openstreetmap&logoColor=white)](https://www.openstreetmap.org)
[![Neon Postgres](https://img.shields.io/badge/Problems%20DB-Neon%20Postgres-00e599?style=for-the-badge&logo=postgresql&logoColor=black)](https://neon.tech)
[![Upstash Redis](https://img.shields.io/badge/Auth%20DB-Upstash%20Redis-00e9a3?style=for-the-badge&logo=redis&logoColor=black)](https://upstash.com)

[Open Live Web Portal](https://cityfix-civic.vercel.app) · [Open Interactive Map](https://cityfix-civic.vercel.app/map) · [Sign Up](https://cityfix-civic.vercel.app/signup) · [Download Android APK](https://cityfix-civic.vercel.app/CityFix.apk)

</div>

---

> **GitHub & GitHub Pages Ready:** This `README.md` serves directly as both the repository landing page on GitHub and the home page when **GitHub Pages** is enabled (`Settings` → `Pages` → **Deploy from a branch** → `main` / `/ (root)`). No extra Jekyll theme or Liquid configuration is required.

---

## Overview

**CityFix** is a multi-platform civic hazard mapping and real-time emergency navigation ecosystem built around a **single shared backend** hosted on Vercel. Citizens across **Web**, **Windows Desktop (`.exe`)**, and **Native Android (`.apk`)** share the same live map pins and citizen authentication credentials while keeping administrative triage isolated strictly on the website server side.

### Key Capabilities

- **Two Physically Separate Server-Side Databases**
  - **Problems DB (`cityfix-problems-db`):** Persists user-pinned map hazards across page refreshes, restarts, and devices via **Neon Postgres** (`JSONB` table `cityfix_problems`), falling back locally to `database/problems-db.json` when cloud credentials are not set. Starts cleanly with zero demo items; issues stay on the map until manually removed.
  - **Separate Auth / Credentials DB (`cityfix-auth-db`):** Dedicated **Upstash Redis** database (`cityfix:auth:users`, `cityfix:auth:by_username`, `cityfix:auth:by_email`) storing citizen accounts created with **Email, Username, and Password** (`scrypt` salted hashes + constant-time verification), with local fallback to `database/auth-users-db.json`.
- **Automatic Live Location & Worldwide Place Search**
  - Automatically detects your live position on startup via device **GPS** and Vercel Edge IP geolocation (`/api/locate`), centering the map immediately.
  - Search any address, landmark, or city worldwide via OpenStreetMap **Nominatim + Photon** (`/api/geocode`, zero API key needed).
- **Real-Time Turn-by-Turn Navigation (OpenStreetMap + OSRM)**
  - Renders free standard **OpenStreetMap** (`tile.openstreetmap.org`) tiles across Website, Desktop EXE, and native Android `NativeMapView`.
  - Computes real driving/walking/cycling routes via **OSRM**, with live turn-by-turn maneuver banners, distance/ETA countdowns, compass heading, and Android Text-to-Speech voice instructions.
- **Nearby Emergency Service Redirect (Live Location Aware)**
  - Discovers real **Hospitals**, **Police Stations**, **Fire Stations**, and **Pharmacies** within 60 km of your live coordinates using parallel **Overpass + bounded Photon + bounded Nominatim** queries (`/api/emergency` & `EmergencyEngine.java`), routing you directly to the nearest station with one tap.
- **Role & Platform Separation**
  - **Website (`apps/web`):** Full citizen portals plus server-side authenticated Municipal Admin Console (`/admin`, HTTP-only signed session cookie).
  - **Desktop EXE (`apps/desktop` / `deploy/CityFix.exe`) & Android APK (`deploy/android` / `deploy/CityFix.apk`):** Strictly citizen-focused clients with zero admin UI or admin privilege paths.

---

## Multi-Platform Matrix

| Platform | Tech Stack | Location & Binary | Default Backend |
| :--- | :--- | :--- | :--- |
| **Web Application** | Next.js 14 App Router, Tailwind CSS, Leaflet | `apps/web` → [cityfix-civic.vercel.app](https://cityfix-civic.vercel.app) | Relative `/api/*` |
| **Windows Desktop EXE** | React, Vite, Leaflet, Electron (`electron-main.js`) / Tauri | `apps/desktop` → `deploy/CityFix.exe` | `https://cityfix-civic.vercel.app/api` *(editable in Settings)* |
| **Native Android APK** | Pure Java (`android-34`), `NativeMapView`, OSRM + GPS + TTS | `deploy/android` → `deploy/CityFix.apk` ([Direct Download](https://cityfix-civic.vercel.app/CityFix.apk)) | `https://cityfix-civic.vercel.app` *(editable via top Server pill)* |

---

## Shared Architecture

```text
+-------------------+      +-----------------------+      +------------------------+
|   Website (Web)   |      |  Windows Desktop EXE  |      |   Native Android APK   |
|  Next.js 14 SSR   |      | Electron + React/Vite |      | Java + NativeMapView   |
|   /map /signup    |      |  CityMap / Account    |      |  OSM Tiles + GPS + TTS |
+---------+---------+      +-----------+-----------+      +-----------+------------+
          |                            |                              |
          +----------------------------+------------------------------+
                                       |
                          HTTPS JSON APIs (CORS Enabled)
                       https://cityfix-civic.vercel.app/api
                                       |
           +---------------------------+---------------------------+
           |                                                       |
           v                                                       v
+-----------------------------+                         +------------------------------+
|   Problems Database         |                         |   Authentication Database    |
|   Neon Postgres             |                         |   Upstash for Redis          |
|   Table: cityfix_problems   |                         |   Hashes: cityfix:auth:*     |
|   (Local: problems-db.json) |                         |   (Local: auth-users-db.json)|
+-----------------------------+                         +------------------------------+
```

---

## Repository Structure

```text
cityfix/
├── apps/
│   ├── web/                          # Next.js 14 web app, API routes, & static APK hosting
│   │   ├── public/CityFix.apk        # Served directly at /CityFix.apk
│   │   └── src/
│   │       ├── app/                  # Pages: /, /map, /report, /ai-detect, /track, /signup, /login, /admin, ...
│   │       ├── app/api/              # Serverless REST endpoints (/complaints, /auth, /emergency, /locate, /geocode, ...)
│   │       └── lib/                  # problemsDb.ts (Neon), authDb.ts (Upstash), serverDb.ts, userAuth.ts
│   └── desktop/                      # React + Vite Desktop app (Electron launcher & Tauri manifest)
├── packages/
│   ├── types/                        # Shared TypeScript interfaces (@cityfix/types)
│   ├── shared/                       # Emergency search, OSRM routing, AI heuristic fallback (@cityfix/shared)
│   ├── api-client/                   # Shared HTTP client pointing to Vercel backend (@cityfix/api-client)
│   └── ui/                           # Reusable UI components & icons (@cityfix/ui)
├── deploy/
│   ├── android/                      # Native Android Java app & build-native-apk.ps1
│   ├── CityFix.apk                   # Signed release Android APK
│   ├── CityFix.exe                   # Portable Windows Desktop launcher & runtime
│   └── CityFix-Standalone-Windows/   # Standalone Windows Electron distribution
├── database/                         # Local JSON fallback DBs (problems-db.json, auth-users-db.json) & SQL files
├── .github/workflows/                # CI workflows (deploy-vercel.yml, build-apk.yml)
├── .vercelignore                     # Excludes heavy native binaries & local DB files from Vercel uploads
└── package.json                      # NPM Workspaces root configuration
```

---

## API Endpoints Reference

| Endpoint | Methods | Purpose | Backing Store |
| :--- | :--- | :--- | :--- |
| `/api/complaints` | `GET`, `POST`, `OPTIONS` | List or pin civic issues on map | **Neon Postgres** (`problems-db`) |
| `/api/complaints/[id]` | `GET`, `DELETE` | Fetch or permanently remove a pinned issue | **Neon Postgres** (`problems-db`) |
| `/api/complaints/[id]/upvote` | `POST` | Upvote an active issue | **Neon Postgres** (`problems-db`) |
| `/api/complaints/[id]/status` | `PATCH` | Admin/officer resolution update | **Neon Postgres** (`problems-db`) |
| `/api/auth/signup` | `POST`, `OPTIONS` | Register citizen (`email`, `username`, `password`) | **Upstash Redis** (`auth-db`) |
| `/api/auth/login` | `POST`, `OPTIONS` | Sign in by `username` or `email` + `password` | **Upstash Redis** (`auth-db`) |
| `/api/auth/me` & `/logout` | `GET`, `POST` | Read or clear signed citizen session cookie | Cookie + **Upstash Redis** |
| `/api/locate` | `GET`, `OPTIONS` | Live Edge IP geolocation fallback (`x-vercel-ip-*` / `ipwho.is`) | Stateless |
| `/api/emergency` | `GET`, `OPTIONS` | Nearby hospitals, police, fire stations & pharmacies around `lat,lng` | Overpass + Photon + Nominatim |
| `/api/geocode` | `GET` | Worldwide OpenStreetMap place search | Nominatim + Photon |
| `/api/ai/analyze` | `POST` | Hazard triage via Gemini Vision (with heuristic fallback) | Stateless |
| `/api/admin/login`, `/verify`, `/logout` | `POST`, `GET` | Website-only server-side municipal admin session | Signed `HttpOnly` Cookie |

---

## Self-Hosting & Deployment Guide

### 1. Deploy Your Own Copy on Vercel

1. **Install dependencies & link project from repo root:**
   ```bash
   npm install
   npx vercel login
   npx vercel link --yes
   ```
   Set the Vercel project **Framework Preset** to `Next.js` and **Root Directory** to `apps/web` (with `sourceFilesOutsideRootDirectory` enabled so `@cityfix/*` workspace packages resolve cleanly).

2. **Provision the two separate Vercel Marketplace databases:**
   ```bash
   # Database 1: Problems DB (Neon Postgres)
   npx vercel install neon --name cityfix-problems-db --billing-plan free_v3 --meta auth=false

   # Database 2: Separate Auth Credentials DB (Upstash Redis with AUTH_ prefix)
   npx vercel install upstash/upstash-kv --name cityfix-auth-db --billing-plan free --prefix AUTH_

   # Pull environment variables into .env.local
   npx vercel env pull .env.local --yes
   ```

3. **Set optional Admin & AI Environment Variables in Vercel Project Settings:**
   - `DATABASE_URL` *(auto-provisioned by Neon)*
   - `AUTH_KV_REST_API_URL`, `AUTH_KV_REST_API_TOKEN` *(auto-provisioned by Upstash)*
   - `ADMIN_USERNAME` *(optional; defaults to `admin`)*
   - `ADMIN_PASSWORD` *(set a strong production password in Vercel Dashboard → Environment Variables)*
   - `ADMIN_SESSION_SECRET` & `USER_SESSION_SECRET` *(32+ byte random secrets for signing session cookies)*
   - `GOOGLE_GEMINI_API_KEY` *(optional; enables Gemini Vision photo triage, otherwise automatic heuristic fallback runs)*

4. **Deploy Production:**
   ```bash
   npx vercel deploy --prod --yes
   ```

---

### 2. Local Development (Web, Desktop EXE, Android APK)

#### Run Website Locally
```bash
npm install
npm run build:packages
npm run dev:web
```
Open `http://localhost:3000`. If `.env.local` has no cloud keys, CityFix stores problems in `database/problems-db.json` and users in `database/auth-users-db.json` automatically.

#### Build & Sync Desktop UI + Windows EXE
If you fork or self-host the backend under your own domain, update `DEFAULT_DESKTOP_SERVER` in `packages/api-client/src/client.ts` (or enter your server URL directly inside the Desktop **Settings** tab), then rebuild:
```powershell
npm run build --workspace=@cityfix/api-client
npm run build:desktop:ui
```
Copy `apps/desktop/dist` to `deploy/resources/app/dist` and `deploy/CityFix-Standalone-Windows/resources/app/dist`, then launch `deploy/CityFix.exe`.

#### Build & Sign Native Android APK
If hosting on a custom domain, set `DEFAULT_CANDIDATES[0]` in `deploy/android/app/src/main/java/org/cityfix/app/ServerApiClient.java` (or tap the top `☁️ Server` badge inside the Android app at runtime), then run:
```powershell
powershell -ExecutionPolicy Bypass -File .\deploy\android\build-native-apk.ps1
```
This compiles resources with `aapt2`, Java sources with `javac` (JDK 17), DEX bytecode with `d8`, aligns with `zipalign`, signs with `apksigner`, and updates `deploy/CityFix.apk` and `apps/web/public/CityFix.apk`.

---

## Automated GitHub Workflows & GitHub Pages

### Enable GitHub Pages Automatically Using This `README.md`
1. Push this repository to GitHub (`git push origin main`).
2. Open **Repository** → **Settings** → **Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**, choose branch **`main`** and folder **`/ (root)`**, and click **Save**.
4. GitHub Pages automatically builds and publishes this `README.md` as your live project landing page with direct links to the hosted Vercel Web app and Android APK download.

### GitHub Actions CI/CD Workflows (`.github/workflows/`)
- **`deploy-vercel.yml`:** Builds workspace packages (`@cityfix/types`, `@cityfix/shared`, `@cityfix/ui`, `@cityfix/api-client`) and `@cityfix/web`, then deploys to Vercel when repository secrets are configured:
  - `VERCEL_TOKEN`
  - `VERCEL_ORG_ID`
  - `VERCEL_PROJECT_ID`
- **`build-apk.yml`:** Builds the Android APK on pushes to `main`/`master` or manual `workflow_dispatch` and uploads the artifact directly to the workflow run.
