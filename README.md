# CITYFIX — AI-Powered Civic Management Ecosystem
> *"Your City. Your Voice. Your Impact."*

CityFix is a production-quality, dual-product civic management ecosystem designed for citizens and municipal administrators. It bridges community issue reporting with automated AI triage, geospatial tracking, and offline-capable desktop administration.

---

## 🏛️ Architecture Overview

The repository is organized as an enterprise-grade monorepo containing **two distinct end-user products** sharing unified business logic, API schemas, and data models:

```
cityfix/
├── apps/
│   ├── web/                    # Product 1: Responsive Web Application (Next.js 14 App Router)
│   └── desktop/                # Product 2: Native Desktop GUI Application (Tauri 2 + Rust + React)
├── packages/
│   ├── types/                  # Shared TypeScript interfaces & API contracts
│   ├── shared/                 # Municipal constants, SLA hours, AI heuristic fallback engine
│   ├── api-client/             # Universal API client with offline SQLite/localStorage sync
│   └── ui/                     # Shared Atomic UI components (Buttons, Cards, Badges, Icons)
├── database/
│   ├── schema.sql              # Supabase PostgreSQL schema with RLS & indexes
│   └── migrations/             # Schema migration scripts
├── .env.example                # Environment variables template
└── README.md
```

---

## ⚡ Quick Start & How to Run

### 1. Prerequisites

Ensure the following tools are available on your system:
* **Node.js**: `v20.x` or higher (Installed at `C:\Users\deepa\AppData\Local\Programs\nodejs`)
* **Rust & Cargo**: `1.80.0+` (Installed at `C:\Users\deepa\.cargo\bin`)
* **Package Manager**: `npm 10.x+`

If running in a fresh PowerShell terminal session, set your `PATH`:
```powershell
$env:PATH = "C:\Users\deepa\AppData\Local\Programs\nodejs;C:\Users\deepa\.cargo\bin;$env:PATH"
```

---

### 2. Product 1 — CityFix Web Application (Next.js)

The web application provides citizens and administrators with responsive access to all 15 civic portals (Issue Reporting, Interactive OpenStreetMap, AI Vision Triage, Citizen Dashboards, Transparency, and Analytics).

#### Option A: Run in Development Mode
```powershell
cd d:\project
npm run dev:web
```
Access the application at: **`http://localhost:3000`**

#### Option B: Build and Run Production Server
```powershell
cd d:\project
npm run build:web
npm run start:web
```

---

### 3. Product 2 — CityFix Desktop GUI Application (Tauri 2 + Rust)

The desktop application is engineered for high-frequency civic triage, municipal administration, and field inspection with native offline SQLite storage.

#### Option A: Launch Interactive Desktop UI Preview (Instant Vite Dev Server)
This runs the full React + Tailwind + Framer Motion + Leaflet desktop UI directly in high-speed dev mode:
```powershell
cd d:\project
npm run dev:desktop:ui
```
Open in browser or embedded webview at: **`http://localhost:1420`**

#### Option B: Launch Full Native Tauri Desktop App (Rust + WebView2)
```powershell
cd d:\project
npm run dev:desktop
```

#### Option C: Build Native Windows Installer / Executable
```powershell
cd d:\project
npm run build:desktop
```
*Note: Generating native Windows `.exe` and `.msi` installers with Rust MSVC requires Microsoft Visual Studio C++ Build Tools (`link.exe`). If not yet installed, install with `winget install Microsoft.VisualStudio.2022.BuildTools`.*

---

## 🤖 Configuring Google Gemini AI

CityFix includes native integration with Google Gemini Vision models (`gemini-2.0-flash-exp` or `gemini-1.5-flash`). It analyzes uploaded photos of potholes, garbage, or broken streetlights, estimates severity, detects department routing, and outputs bilingual (English/Hindi) descriptions.

1. Obtain a **Free Tier Gemini API Key** from [Google AI Studio](https://aistudio.google.com/).
2. Create or edit `apps/web/.env.local`:
   ```bash
   GOOGLE_GEMINI_API_KEY=AIzaSy...YourKeyHere
   GEMINI_MODEL=gemini-2.0-flash-exp
   ```
3. Restart the web server.

> **Zero-Dependency Fallback:** If no Gemini API key is provided, CityFix automatically engages its built-in rule-based heuristic inference engine (`@cityfix/shared/src/ai-fallback.ts`). No features are blocked!

---

## 🗄️ Database & Cloud Setup (Supabase / PostgreSQL)

CityFix is built to operate seamlessly in two modes:
1. **Built-in Mock/In-Memory Mode:** Ready out-of-the-box for demonstrations, local development, and offline field use.
2. **Production Supabase Mode:**
   - Create a free project at [Supabase](https://supabase.com).
   - Navigate to the **SQL Editor** in your Supabase dashboard.
   - Run the full schema located at `database/schema.sql`.
   - Add your Supabase credentials to `apps/web/.env.local`:
     ```bash
     NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
     NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
     SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...
     ```

---

## 📱 Features Included

| Feature | CityFix Web | CityFix Desktop |
| :--- | :---: | :---: |
| **Interactive OpenStreetMap with Ward Boundaries** | ✅ | ✅ |
| **AI Multimodal Issue Detection (Gemini + Fallback)** | ✅ | ✅ |
| **Bilingual Descriptions (English + Hindi)** | ✅ | ✅ |
| **Citizen Gamification (Points, Badges, Leaderboards)** | ✅ | ✅ |
| **Community Cleanup Drives & Volunteering** | ✅ | ✅ |
| **Municipal Transparency & Budget Allocation** | ✅ | ✅ |
| **Real-time Incident Stepper & Tracking** | ✅ | ✅ |
| **Local SQLite Drafts & Offline Queuing** | — | ✅ |
| **Native CSV & PDF Executive Export** | Basic | ✅ (Advanced) |
| **Bulk Department Reassignment & Status Triage** | Basic | ✅ (Batch Mode) |
| **Desktop Notifications** | Web Push | ✅ (Native OS) |

---

## 🧪 Testing and Verification

Verify all packages and apps build cleanly:
```powershell
cd d:\project
npm run build:packages
npm run build:web
npm run build:desktop:ui
```
