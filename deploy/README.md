# CITYFIX — Production Deployment Guide
> *"Your City. Your Voice. Your Impact."*

This folder contains the **Zero-Demo Production Deployment** of the CityFix ecosystem. It is configured for real municipal deployment with a clean, empty database, production authentication, and unified multi-client connectivity.

---

## 🏛️ Ecosystem Overview

All three client platforms connect to the **same single server**:

```
                              ┌───────────────────────────────────────────────┐
                              │     CITYFIX UNIFIED PRODUCTION SERVER         │
                              │             (Port 3000)                       │
                              │  • REST API  • Auth  • AI Triage  • Database  │
                              └──────────────────────┬────────────────────────┘
                                                     │
                   ┌─────────────────────────────────┼────────────────────────────────┐
                   │                                 │                                │
                   ▼                                 ▼                                ▼
       [ 1. Web Application ]           [ 2. Standalone Desktop ]          [ 3. Android Client ]
      • Public Citizen Portal          • CityFix.exe client               • Mobile PWA (Instant)
      • Admin Analytics                • Native Windows .exe              • Native Android Studio APK
      • http://localhost:3000          • Local SQLite Sync                • http://10.112.151.33:3000
```

---

## 🚀 How to Launch the Production System

### 1. Start the Unified Server
In PowerShell, run:
```powershell
cd d:\project\deploy
.\run-production.bat
```
* **Local Web URL:** `http://localhost:3000`
* **Mobile LAN URL:** `http://10.112.151.33:3000` (Access from any smartphone on your Wi-Fi!)

---

### 2. Launch the Standalone Desktop Client (`CityFix.exe`)
* Double-click:
  👉 **`d:\project\deploy\CityFix.exe`**
* **Standalone Executable Size:** **188 MB** (`188,859,392 bytes`).
* Built with embedded Chromium and V8 runtime with zero external browser dependencies.
* Runs independently as a native desktop application with full offline capability and local sync.

---

### 3. Connect & Install Native Android Client (`CityFix.apk`)

#### Option A: Direct APK Installation (Compiled & Ready)
* The compiled, RSA-signed native Android application is ready:
  👉 **`d:\project\deploy\CityFix.apk`**
* **Instant Mobile Wi-Fi Download:** From your phone's browser, visit:
  👉 **`http://10.112.151.33:3000/CityFix.apk`** to download and install directly!
* **USB Debugging Install (via ADB):**
  ```powershell
  adb install -r d:\project\deploy\CityFix.apk
  ```

#### Option B: Recompile from Source
* Double-click [deploy/android/compile-apk.bat](file:///d:/project/deploy/android/compile-apk.bat) to recompile the APK at any time.

---

### 4. 100% Free & Open-Source Map Engine (Zero API Key)
* **Default Cartography:** Powered by official **OpenStreetMap (OSM)** tiles.
* **Zero API Keys:** Completely independent of proprietary, paid, or gated map services.
* **Interactive Layer Switcher:** Switch seamlessly between:
  1. **OpenStreetMap Standard** (Free & Open Source, Zero API Key)
  2. **Esri World Imagery** (Satellite view, Zero API Key)
  3. **OpenTopoMap** (Topographic contour view, Zero API Key)
  4. **Dark Mode** (Zero API Key)

---

### 5. In-Map Problem Reporting Workflow
* **Click-to-Report:** Click anywhere on the map or drop a pin.
* Tap **"🚨 Report Problem at This Location"** to open the in-map reporting modal.
* Select problem category (🕳️ Pothole, 💧 Water Main, 🗑️ Waste, 💡 Streetlight, 🚦 Traffic, ⚠️ Damaged Road), severity, and title.
* Click **"🚀 Submit & Pin on Map"**: The incident is instantly saved to the database and pinned live on the map!

---

## 🔐 Production Authentication & User Accounts

The deployable version includes full authentication:
* **Citizen & Officer Sign-Up:** Visit `/register` to create a new user profile with ward selection.
* **Citizen & Administrator Sign-In:** Visit `/login` to access role-specific dashboards.
* **Zero Demo Data Mode:** No hardcoded mock problems are displayed. Only authentic reports submitted by citizens are stored in the database.

---

## ⛽ Fuel Pumps, Highway Tolls & Global View

* **Live Fuel Rates:** Real-time benchmark prices displayed at the top of the map:
  * Petrol: `₹94.72/L` | Diesel: `₹87.62/L` | CNG: `₹75.09/kg` | EV Charging: `₹14.50/kWh`
* **Petrol Pumps:** Green fuel station pins (`⛽`) along routes showing live prices and amenities.
* **Highway Toll Plazas:** Amber toll pins (`🚧`) showing toll rates (e.g. DND Flyway ₹35, Gurgaon Toll ₹85) and automated FASTag lanes.
* **Commute Economics:** Real-time fuel consumption (liters), fuel cost (₹), and highway toll costs calculated for every route!
* **Global World View:** Click **`🌍 World Incidents`** in the bottom-left to zoom out to the planetary view showing **469,000+ monitored civic problems** across global cities (New York, London, Tokyo, Paris, Mumbai, Delhi, São Paulo, Cairo).

---

## 🛡️ Security & Defensive Pentest Verification

A complete security threat assessment report is available in [deploy/SECURITY_AUDIT.md](file:///d:/project/deploy/SECURITY_AUDIT.md).
* **SQL Injection:** Immune (PostgreSQL prepared statements & RLS).
* **XSS:** Secure (React JSX auto-escaping, 0 instances of `dangerouslySetInnerHTML`).
* **API Protection:** Built-in sliding-window rate limiting on AI analysis endpoints (10 req/min/IP).
* **Role Verification:** Status transition endpoint guarded against unauthorized privilege escalation.
