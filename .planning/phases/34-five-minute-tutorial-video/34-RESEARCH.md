# Phase 34: 5-Minute Eye-Catching SmartRoute Tutorial Video - Research

**Researched:** 2026-12-09
**Domain:** Hybrid Video Production (Playwright Live UI Capture + Hyperframes `0.10.28` Modular Sub-Compositions + Kokoro-82M `am_adam` TTS + FFmpeg/FFprobe Audio & Video Pipeline)
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### 1. Visual Format: Hybrid (Real App UI + Kinetic Motion Graphics)
- **Live App Screen Captures:** Spin up the local SmartRoute client/server (or Playwright against local preview/demo mode with dummy/placeholder data only — zero real user PII) to capture high-resolution `1920x1080` Admin screens and `1080x1920` Driver Handheld screens.
- **Kinetic Hyperframes Overlays:** Mount real UI captures inside sleek glassmorphic browser/device frames with animated cursor highlights, zoom-ins on active controls, animated metric callouts, and custom SVG/GSAP explainers for BinPacker and 2-Opt TSP untangling.
- **Modular Sub-Compositions:** Split the 5-minute (`300s`) timeline into dedicated sub-composition files (`compositions/ch1-hook.html` .. `compositions/ch7-outro.html`) mounted from the root `index.html` via `data-composition-src` so each chapter stays fast, clean, and passes `hyperframes check` cleanly.

#### 2. End-to-End Scope (300 Seconds / 5 Minutes)
1. **Chapter 1 — Cold Open & Problem Hook (`0:00–0:25`):** Crossed manual routes, wasted fuel, and SmartRoute's unified promise.
2. **Chapter 2 — Control Center & Fleet Overview (`0:25–1:00`):** Touring the unslopped obsidian Control Center, live KPI strip, EV & Diesel fleet readiness, and hub depot setup.
3. **Chapter 3 — CSV Manifest Dry-Run & Batching (`1:00–1:45`):** Uploading a delivery CSV, inspecting zero-write dry-run validation, creating a dispatch batch, and auto-assigning vehicles/drivers.
4. **Chapter 4 — BinPacker & 2-Opt Optimization (`1:45–2:45`):** Visual explainer of capacity-constrained BinPacker + 2-Opt local search untangling crossed stops, fuel/CO₂ scoring, and clicking **Optimize & Dispatch**.
5. **Chapter 5 — Live Tracking & Telemetry (`2:45–3:30`):** Real-time Socket.IO fleet tracking map, route polylines, speed/telemetry pings, and deviation/incident visibility.
6. **Chapter 6 — Driver Handheld Cockpit & POD (`3:30–4:30`):** Side-by-side mobile Driver Handheld walkthrough: shift clock-in, odometer/vehicle check, turn-by-turn navigation, and Proof of Delivery (Photo + OTP).
7. **Chapter 7 — Recap & Call to Action (`4:30–5:00`):** Fast visual montage of the 4-stage pipeline, key engineering stack highlights, and final SmartRoute lockup.

#### 3. Audio & Narration (`/brag` Skill Stack)
- **Narration:** Kokoro-82M (`hyperframes tts --voice am_adam`), synthesized per chapter so spoken pacing stays natural and never clips at chapter boundaries.
- **Music & Mixing:** Bundled CC BY 4.0 tracks from `<brag-skill>/assets/music/` ducked cleanly under narration (`data-volume="0.14"`), swelling gently during chapter transitions and outro.
- **Sound Effects:** Bundled CC0 SFX from `<brag-skill>/assets/sfx/` (`click_*`, `select_*`, `switch_*`, `bong_001.ogg`) matched to real cursor clicks, map reveals, and POD confirmations.
- **Deliverables:** Output to a fresh timestamped `brag-output-YYYY-MM-DD-HHmmss/` directory containing `brag.mp4` (`1920x1080`, `30fps`, `~300s`), `brag.jpg` (baked as frame 0), `share-copy.txt`, `brag-plan.md`, and `composition-brief.md`.

### the agent's Discretion
- Playwright capture mechanics (reusing running local servers vs spawning child `dev` servers, screenshot vs short WebM/MP4 clips per interaction, waiting strategy for Geoapify/OSM Leaflet tiles and Socket.IO hydration).
- Exact per-chapter narration script wording, measured WAV duration padding, music bed selection/looping across `300s`, and `data-automation` ducking envelopes.
- Specific GSAP transitions, SVG diagram layouts for BinPacker & 2-Opt, and cursor/zoom choreography within each chapter sub-composition.

### Deferred Ideas (OUT OF SCOPE)
- Remote cloud rendering (`hyperframes cloud` / `lambda` / `cloudrun`) or social media publishing — per `/brag` skill rules, creation and rendering remain strictly local unless explicitly requested.
- Editing production SmartRoute application code — all capture/narration/composition work must live in the new `brag-output-YYYY-MM-DD-HHmmss/` deliverable directory and scratch/automation scripts without altering app behavior.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| VID-01 | Plan `34-01-PLAN.md` (`ROADMAP.md:124,129`): Live UI Screen Capture & Kokoro 7-Chapter Narration Pipeline (`brag-output-YYYY-MM-DD-HHmmss/`, Playwright captures + `am_adam` TTS) | Verified local SmartRoute server/client boot, `POST /api/v1/auth/demo-login` + `DELETE/POST /api/v1/admin/demo-data`, dark theme `localStorage`, Leaflet tile readiness, and `HYPERFRAMES_PYTHON` pointing to `brag-output/work/kokoro-venv/Scripts/python.exe` |
| VID-02 | Plan `34-02-PLAN.md` (`ROADMAP.md:124,130`): Modular Hyperframes Sub-Compositions (`compositions/ch1-*.html` .. `ch7-*.html`), Audio Mix & `check` Gate | Verified Hyperframes `0.10.28` `<template>` sub-composition contract, `window.__timelines`, `data-automation` volume ducking, `ffmpeg-static`/`ffprobe-static` env vars, and `text_below_floor`/`dead_stretch`/`clip_media_fit` rules |
| VID-03 | Plan `34-02-PLAN.md` (`ROADMAP.md:124,130`): Full `~300s` (`1920x1080`, `30fps`) `brag.mp4` render, settled `brag.jpg` poster baked as frame 0, `share-copy.txt`, `brag-plan.md`, `composition-brief.md` | Verified `workers: 4` memory-safe multi-worker render path (`> 240s` streaming-encode bypass), `ffmpeg` frame-0 poster overlay command, and `ffprobe` validation |
</phase_requirements>

## Summary

All core dependencies for Phase 34 are already installed and verified locally in the repository and user cache, requiring **zero new external package installs**: Playwright `1.65.0` at workspace root, Hyperframes CLI `0.10.28`, local MongoDB listening on port `27017`, isolated Python `kokoro-onnx` `0.4.7` + `soundfile` `0.14.0` in `brag-output/work/kokoro-venv/`, cached Kokoro-82M weights in `%USERPROFILE%\.cache\hyperframes\tts\`, `ffmpeg-static` (`6.1.1`) and `ffprobe-static` (`4.0.2`) inside `brag-output/work/node_modules/`, and bundled CC BY 4.0 music + CC0 SFX in `C:\Users\Yash\.gemini\config\skills\brag\assets\`.

The single most important operational finding is **tool binary resolution**: `hyperframes doctor` reports `FFmpeg`, `FFprobe`, and `TTS (Kokoro)` as missing on global `PATH`, because all three live inside `brag-output/work/`. Setting three environment variables (`HYPERFRAMES_PYTHON`, `HYPERFRAMES_FFMPEG_PATH`, `HYPERFRAMES_FFPROBE_PATH`) immediately unlocks `npx hyperframes tts --voice am_adam`, `npx hyperframes check`, and `npx hyperframes render` (confirmed via live smoke test producing a `2.155s` WAV). Furthermore, because `brag-output/` already exists from a prior 20s `/brag-slim` run, Phase 34 must create a fresh timestamped `brag-output-YYYY-MM-DD-HHmmss/` directory per `/brag` rules so `brag-output/work/` remains intact.

For capturing live SmartRoute UI cleanly without real user PII, `POST /api/v1/auth/demo-login` auto-seeds and authenticates isolated `isDemoData: true` Bhubaneswar records (`ADMIN` and `DRIVER` accounts, 4 demo vehicles, 3 demo drivers, 10 demo consignments, 1 ready batch). Playwright must set `localStorage` `'smartroute-theme' = 'dark'` to capture the obsidian Control Center (`#090D14`), capture the Driver Handheld at a true mobile CSS viewport (`430x932` with `deviceScaleFactor: 2` or `3`) so Tailwind mobile breakpoints activate before framing inside a portrait phone bezel on the `1920x1080` canvas, and wait explicitly for `.leaflet-tile` completion rather than `networkidle` (which Socket.IO WebSockets keep open).

**Primary recommendation:** Build a deterministic two-wave pipeline: Wave 1 runs a Playwright capture + `demo-data` reset script (`1920x1080` Admin + `430x932@3x` Driver Handheld) and synthesizes 7 chapter `am_adam` WAVs via `HYPERFRAMES_PYTHON`; Wave 2 builds `index.html` + 7 `<template>` sub-compositions in `brag-output-YYYY-MM-DD-HHmmss/composition/` aligned to the measured WAV durations, clears `npx hyperframes check --json` with zero errors, and renders at `--workers 4 --video-frame-format png --quality delivery` followed by `ffmpeg` frame-0 poster baking.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Local App Boot & Demo Seed/Reset | Node Capture Script (Playwright + REST API) | Express Backend (`:5004`) + MongoDB (`:27017`) | Ensures clean `isDemoData: true` Bhubaneswar state via `demo-login` and `/admin/demo-data` before any screenshot/clip |
| Live UI Screen & Clip Capture | Playwright (`1.65.0`) Chromium | Vite Dev Server (`:5173`) | Drives real React routes (`/admin/*`, `/driver/*`), injects `dark` theme, waits for Geoapify tiles & Socket.IO hydration |
| Per-Chapter Voiceover Synthesis | Kokoro-82M via `npx hyperframes tts` | `brag-output/work/kokoro-venv` + `ffprobe` | Generates 7 discrete `am_adam` WAVs (`ch1..ch7`) and measures exact `durationSeconds` to size chapter slots |
| Music Stitching & Ducking Prep | `ffmpeg-static` + Hyperframes Web Audio Graph | `index.html` `<audio>` + `data-automation` | Loops/crossfades bundled `ende.app` tracks (`<=164s`) into a `300s+` bed or multi-clip tracks; ducks to `0.14` under voice |
| Modular Video Composition | Hyperframes `0.10.28` (`index.html` + `compositions/ch1..ch7.html`) | GSAP 3 + Inline SVG Explainers | Isolates each chapter's DOM/CSS/GSAP `<template>` timeline (`window.__timelines[id]`) and mounts via `data-composition-src` |
| Validation & Final MP4/Poster Render | Hyperframes CLI (`check`, `snapshot`, `render`) | `ffmpeg-static` (Frame-0 poster bake) | Runs lint, runtime, layout, craft, audio, and WCAG AA contrast checks, renders `300s` `1920x1080` `30fps` MP4, bakes `brag.jpg` at frame 0 |

## Standard Stack

### Core (All Verified Present in Workspace / User Cache)
| Library / Tool | Verified Version | Exact Location / Invocation | Purpose |
|----------------|-----------------|-----------------------------|---------|
| Hyperframes CLI | `0.10.28` `[VERIFIED: npx hyperframes --version]` | `npx hyperframes <cmd>` | Modular HTML/GSAP composition check, TTS wrapper, snapshot, and multi-worker MP4 render |
| Playwright | `1.65.0` `[VERIFIED: node_modules/playwright/package.json]` | Workspace `node_modules/playwright` | Headless Chromium UI capture (`1920x1080` Admin, `430x932@3x` Driver Handheld) |
| Kokoro-82M (`kokoro-onnx`) | `0.4.7` (`soundfile` `0.14.0`, `onnxruntime` `1.32.0`) `[VERIFIED: pip list]` | `brag-output/work/kokoro-venv/Scripts/python.exe` | Local neural TTS synthesis (`--voice am_adam`) using cached `kokoro-v1.0.onnx` & `voices-v1.0.bin` |
| FFmpeg (`ffmpeg-static`) | `6.1.1` (pkg `5.3.0`) `[VERIFIED: ffmpeg.exe -version]` | `brag-output/work/node_modules/ffmpeg-static/ffmpeg.exe` | Video/audio encoding, music crossfading/stitching, WebM->MP4 transcoding, frame-0 poster baking |
| FFprobe (`ffprobe-static`) | `4.0.2` (pkg `3.1.0`) `[VERIFIED: ffprobe.exe -version]` | `brag-output/work/node_modules/ffprobe-static/bin/win32/x64/ffprobe.exe` | Measuring exact WAV/MP4 durations and verifying final `brag.mp4` streams |

### Supporting Audio Assets (Bundled in `/brag` Skill)
| Asset Family | Verified Path | Count / Duration | Use Case in Phase 34 |
|--------------|--------------|-----------------|----------------------|
| Bundled Music (CC BY 4.0) | `C:\Users\Yash\.gemini\config\skills\brag\assets\music\` `[VERIFIED: dir listing]` | 5 MP3 tracks (`vol-1` 163.96s @ 120.19 BPM, `vol-9` 1:54, `vol-10` 1:00, `vol-11` 1:28, `vol-12` 117.36s @ 109.96 BPM) | Ducked background bed (`0.14` under narration, `0.32–0.38` transitions/outro) |
| Music Cue Presets | `C:\Users\Yash\.gemini\config\skills\brag\assets\music\cues\*.music-cues.{md,json}` `[VERIFIED: dir listing]` | 5 JSON + 5 MD | Precomputed `beats` and `strongCues` timestamps for beat-locked chapter hits |
| Bundled SFX (CC0) | `C:\Users\Yash\.gemini\config\skills\brag\assets\sfx\` `[VERIFIED: dir listing & sfx-analysis.md]` | 228 `.ogg` (`casino/`, `impact/`, `interface/`, `ui/`) + 32 `.wav` (`keyboard/`) | Cursor clicks (`click_002/003/005`), switches (`switch_002/007`), reveals (`impactSoft_medium_000..004`), payoffs (`impactBell_heavy_000/003/004`) |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `brag-output/work/kokoro-venv` + `ffmpeg-static` via env vars | Global `winget` FFmpeg + global `pip install kokoro-onnx` | Requires global machine changes; env vars (`HYPERFRAMES_PYTHON`, `HYPERFRAMES_FFMPEG_PATH`, `HYPERFRAMES_FFPROBE_PATH`) work immediately with zero global installs |
| Per-chapter `vo-ch1.wav` .. `vo-ch7.wav` | Single monolithic `300s` voiceover WAV | Monolithic WAV drifts out of sync across chapters whenever any chapter duration is adjusted; per-chapter WAVs lock strictly to each chapter's `data-start` |
| Capturing Driver UI at `430x932` (`deviceScaleFactor: 2` or `3`) | Capturing Driver UI at `1080x1920` CSS pixels | `1080px` CSS width triggers Tailwind `md:`/`lg:` desktop layout instead of the mobile bottom-dock handheld UI (`< 768px`); `430x932@3x` renders authentic handheld layout at `1290x2796` crisp pixels |

**Installation:** None required — all tools are already present locally. Export env vars per shell session:
```powershell
$env:HYPERFRAMES_PYTHON = (Resolve-Path "brag-output/work/kokoro-venv/Scripts/python.exe").Path
$env:HYPERFRAMES_FFMPEG_PATH = (Resolve-Path "brag-output/work/node_modules/ffmpeg-static/ffmpeg.exe").Path
$env:HYPERFRAMES_FFPROBE_PATH = (Resolve-Path "brag-output/work/node_modules/ffprobe-static/bin/win32/x64/ffprobe.exe").Path
```

## Architecture Patterns

### System Architecture Diagram

```
[MongoDB :27017] <---> [Express API :5004] <---> [Vite Client :5173]
                             ^                          |
   POST /api/v1/auth/demo-login (ADMIN & DRIVER)        | Playwright 1.65.0
   DELETE/POST /api/v1/admin/demo-data                  | (dark theme + 1920x1080 Admin
                             |                          |  & 430x932@3x Driver Handheld)
                             +--------------------------+
                                                        |
                                                        v
[Kokoro-82M am_adam] ---> ch1..ch7.wav        assets/captures/*.png & *.mp4
[Brag Music + SFX]  ---> stitched bed + sfx            |
        |                                               |
        +-----------------------+-----------------------+
                                |
                                v
        [brag-output-YYYY-MM-DD-HHmmss/composition/]
          ├── index.html (root 300s, mounts ch1..ch7 + <audio> tracks)
          ├── compositions/ch1-hook.html .. ch7-outro.html (<template>)
          └── assets/{captures,audio,music,sfx,fonts}
                                |
          npx hyperframes check --json (0 errors gate)
          npx hyperframes render --workers 4 --video-frame-format png
                                |
                                v
        [brag-output-YYYY-MM-DD-HHmmss/brag.mp4 + brag.jpg (baked frame 0)]
```

### 1. Local Demo App Capture Setup (Playwright + Demo Isolation)

**Server & Client Startup / Connection:**
- Verified MongoDB is running on `127.0.0.1:27017`; `server/.env` sets `PORT=5004` and `client/.env` sets `MAP_PROVIDER=geoapify` / `VITE_MAP_PROVIDER=geoapify` `[VERIFIED: Get-NetTCPConnection & .env check]`.
- `client/vite.config.ts:14-28` binds Vite on `port: 5173` and proxies `/api` and `/socket.io` to `http://127.0.0.1:5004`.
- `server/src/routes/index.js:28-35` exposes `GET /api/v1/healthz` (`200 OK`) for readiness polling.
- A capture orchestrator script (Node + Playwright) can check if `:5004/api/v1/healthz` and `:5173` respond; if not, spawn `npm run dev --workspace=server` and `npm run dev --workspace=client` with `NODE_ENV=test` (or `development`) and tear down spawned child processes in `finally`. Note: `server/src/middleware/rateLimiter.js:10-13` skips all rate limiters when `NODE_ENV === 'test' && ENABLE_TEST_RATE_LIMIT !== 'true'`, whereas `development` enforces `authRateLimiter` (`max: 30` per `15 min` on `/api/v1/auth/demo-login` `[VERIFIED: server/src/routes/authRoutes.js:10, rateLimiter.js:95-101]`).

**Safe Zero-PII Demo Authentication & Dataset Reset:**
- `POST /api/v1/auth/demo-login` (`server/src/controllers/authController.js:754-797`) accepts `{ "role": "ADMIN" }`, `{ "role": "FLEET_MANAGER" }`, or `{ "role": "DRIVER" }` (enabled whenever `ENABLE_DEMO_LOGIN !== 'false'` `[VERIFIED: server/src/config/env.js:126]`).
- Internally `demoDataService.ensureDemoShowcaseUser(role)` (`server/src/services/demoDataService.js:533-606`):
  - Enforces `user.isDemoData === true` (fails closed with `403 DEMO_USER_ISOLATION_VIOLATION` if a real account shares the email).
  - Auto-imports the Bhubaneswar demo dataset (`importDemoDataset`) if `hasDemoData === false`, creating:
    - `5` demo users: `demo.admin@smartroute.local`, `demo.manager@smartroute.local`, `demo.driver1@smartroute.local` (`Rajesh Mohanty (Demo)`), `demo.driver2@smartroute.local` (`Bikash Panda (Demo)`), `demo.driver3@smartroute.local` (`Sunil Nayak (Demo)`) `[VERIFIED: demoDataService.js:174-240]`.
    - `4` demo vehicles: `DEMO-EV-101` (Tata Ace EV, `ELECTRIC`), `DEMO-VAN-102` (Mahindra Supro Maxi, `DIESEL`), `DEMO-VAN-103` (Maruti Super Carry, `PETROL`), `DEMO-TRK-104` (Tata 407 Gold, `DIESEL`) `[VERIFIED: demoDataService.js:243-289]`.
    - `10` Bhubaneswar demo deliveries (`DEMO-BBSR-001` .. `DEMO-BBSR-010`, all `READY`, geocoded `[lng, lat]`) and `1` ready dispatch batch `BATCH-DEMO-BBSR-01` (`Prebuilt Bhubaneswar Morning Wave (Demo)`) `[VERIFIED: demoDataService.js:342-395]`.
- **Clean Reset Before Capture:** With the `ADMIN` JWT (`res.data.data.token`), call `DELETE /api/v1/admin/demo-data` followed by `POST /api/v1/admin/demo-data/import` (`server/src/routes/demoDataRoutes.js:8-12`). `deleteDemoDataset()` removes **only** `isDemoData: true` records and cascades cleanly across routes, shifts, telemetry pings, alerts, events, and notifications without touching real data `[VERIFIED: demoDataService.js:438-531]`.

**Auth Token & Obsidian Dark Theme Injection in Playwright:**
- `AuthContext.tsx:107-130` reads `localStorage` keys `'token'`, `'refreshToken'`, and `'user'` (`JSON.stringify(user)`).
- `ThemeContext.tsx:14,25-35` defaults to `'light'` unless `localStorage.getItem('smartroute-theme') === 'dark'`.
- Therefore, Playwright should log in **once** per role (`ADMIN`, `DRIVER`) via `request.post('http://127.0.0.1:5004/api/v1/auth/demo-login', { data: { role } })`, then populate `localStorage` via `context.addInitScript` (or `storageState`) with:
  - `token`, `refreshToken`, `user`
  - `smartroute-theme: 'dark'` (so Control Center & Driver HUD render in the obsidian `#090D14` palette from frame 1 without a light-mode flash).

**Verified SmartRoute Routes & Viewports for Capture:**
- **Admin Context (`viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1`):**
  - `/admin/control-center` — Ch 2 KPI strip, fleet readiness, `<DemoDatasetPanel />`, hub status (`client/src/App.tsx:78`).
  - `/admin/deliveries` — Ch 3 CSV upload modal (`CsvImportModal.tsx:61` has `Load Sample CSV` -> triggers `DeliveriesApi.importCsv(..., { dryRun: true })` zero-write preview) + `BatchComposerPanel` (`App.tsx:80`).
  - `/admin/batches` — Ch 3 batch readiness & vehicle/driver assignments (`App.tsx:81`).
  - `/admin/optimizer` (or `/routes?batchId=...`) — Ch 4 `OptimizationControlPanel` (`button[data-testid="optimize-batch-..."]`), `ImpactMetricsBar`, baseline dashed amber polyline vs optimized emerald polyline (`InteractiveMap.tsx:328-360`), `button[data-testid="dispatch-route-..."]` (`App.tsx:82`, `RoutePlannerPage.tsx:603`).
  - `/admin/tracking` — Ch 5 real-time Socket.IO fleet tracking map (`App.tsx:86`, `TrackingPage.tsx`).
  - `/admin/analytics` — Ch 4/7 savings & planned-vs-actual cards (`[data-testid="charts-container"]`, `AnalyticsPage.tsx:499`).
- **Driver Handheld Context (`viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true`):**
  - Captures crisp `1290x2796` portrait frames/clips using authentic Tailwind mobile layouts (`< 640px` breakpoint).
  - `/driver` (`DriverCockpitPage.tsx`) — Shift status, `[data-testid="current-route"]`, `[data-testid="stop-0"]`, `[data-testid="route-progress"]` (`App.tsx:100`, `CurrentStopHeroCard.tsx:93-102`).
  - `/driver/vehicle-check` — Pre-trip odometer & vehicle checklist (`App.tsx:105`).
  - `/driver/route` — Interactive mobile Leaflet turn-by-turn route view (`App.tsx:102`).
  - `/driver/deliveries` & `PODModal` — `[data-testid="pod-modal"]`, Camera/OTP tabs, `[data-testid="pod-otp-field"]`, `[data-testid="pod-notes"]`, `[data-testid="pod-submit"]` (`App.tsx:103`, `PODModal.tsx:298-607`).

### 2. Hyperframes `0.10.28` Modular Architecture (`300s`)

**Recommended Project Structure (`brag-output-YYYY-MM-DD-HHmmss/`):**
```
brag-output-YYYY-MM-DD-HHmmss/
├── brag-plan.md
├── composition-brief.md
├── share-copy.txt
├── brag.jpg                          # Best settled hero frame, baked as frame 0
├── brag.mp4                          # Final 1920x1080 30fps ~300s render
└── composition/
    ├── index.html                    # Root composition (data-duration="300", 7 hosts + <audio>)
    ├── compositions/
    │   ├── ch1-hook.html             # <template> Cold Open & Problem Hook (0:00–0:25)
    │   ├── ch2-control-center.html   # <template> Control Center & Fleet (0:25–1:00)
    │   ├── ch3-csv-batch.html        # <template> CSV Dry-Run & Batching (1:00–1:45)
    │   ├── ch4-optimizer.html        # <template> BinPacker & 2-Opt Explainer (1:45–2:45)
    │   ├── ch5-tracking.html         # <template> Live Socket.IO Telemetry (2:45–3:30)
    │   ├── ch6-driver-hud.html       # <template> Driver Handheld Cockpit & POD (3:30–4:30)
    │   └── ch7-outro.html            # <template> 4-Stage Recap & Lockup (4:30–5:00)
    └── assets/
        ├── captures/                 # Playwright PNGs + transcoded H.264 MP4 clips
        ├── audio/                    # vo-ch1.wav .. vo-ch7.wav (am_adam)
        ├── music/                    # Copied CC BY 4.0 track(s) + stitched 300s+ bed
        ├── sfx/                      # Copied CC0 Kenney .ogg SFX
        └── fonts/                    # Optional local .woff2 (Inter & JetBrains Mono are bundled)
```

**Root & Sub-Composition Contract (`[VERIFIED: hyperframes docs compositions & format.md:8-70]`):**
1. **Host / Scene ID Parity (Critical):** In `index.html`, the host `<div id="ch1-hook" data-composition-id="ch1-hook" data-composition-src="compositions/ch1-hook.html" data-start="0" data-duration="25" data-track-index="1" data-track-kind="graphics" data-width="1920" data-height="1080"></div>` MUST share the exact same ID (`ch1-hook`) as the `<div id="root" data-composition-id="ch1-hook" data-width="1920" data-height="1080">` inside `compositions/ch1-hook.html` AND the timeline key `window.__timelines["ch1-hook"] = tl;`. A mismatch causes Hyperframes to stall 45s per scene and render static frames (`format.md:66`).
2. **`<template>` Wrapper & Scoped Styling:** Everything inside `compositions/chN-*.html` MUST be wrapped in `<template>...</template>` (`format.md:40-63`). Styles and scripts outside `<template>` are dropped. Style the sub-composition root via `#root { position: absolute; inset: 0; }` (`format.md:43-45`). Prefix all element IDs per chapter (`#ch1-title`, `#ch4-polyline`) so assembled DOM IDs remain unique (`format.md:68`).
3. **Timeline Registration & Seek-Safe Tweens:**
   - Root `index.html` registers `window.__timelines["main"] = gsap.timeline({ paused: true });` (`format.md:33`).
   - Each chapter builds `const tl = gsap.timeline({ paused: true });`, registers `window.__timelines["chN-..."] = tl;`, and MUST use `tl.fromTo(...)` (never `tl.from(...)`, which drifts when Hyperframes re-seeks a sub-composition). Never `tl.add()` a chapter timeline onto the root timeline (`format.md:69-70`).
   - Never tween `display`, `visibility`, or `autoAlpha` on a `.clip` element; animate a child wrapper (`SKILL.md:26`). Never combine CSS `transform` with GSAP transforms on the same element (`SKILL.md:27`).
   - Never use `Date.now()`, unseeded `Math.random()`, network fetches, timers, or `repeat: -1` (`SKILL.md:25`).

**300s (`> 240s`) Render & Streaming-Encode Behavior (`[VERIFIED: chunk-FXGIBYTW.js:708-710,939-948,1185-1200 & chunk-Z544ILZV.js:15992-16008]`):**
- `DEFAULT_CONFIG` sets `enableStreamingEncode: true`, `streamingEncodeMaxDurationSeconds: 240`, `streamingEncodeDurationCapEnabled: false`.
- `explainStreamingEncodeGate()` only enables streaming encode for single-worker renders (`workerCount === 1`) or `HF_DE_PARALLEL_STREAM=true`; for multi-worker renders (`workerCount > 1`), it returns `{ enabled: false, reason: "multi_worker" }`, bypassing the `240s` streaming-encode threshold entirely and rendering parallel worker segments joined via FFmpeg concat.
- Furthermore, on Windows (`platform === "win32"`) with `workers === 1` and software GPU forced, `shouldAutoDisableStreamingEncodeOnWin32Compound()` automatically disables streaming encode above `120s`.
- **Host Resource Constraint:** `hyperframes doctor` measured `20 CPU cores`, `23.7 GB total / 5.3 GB available RAM`, and `82.3 GB free disk`. Since each Chrome worker consumes `~256 MB RAM` (`hyperframes render --help`), using `--workers 4` prevents OOM crashes across 9,000 frames (`300s * 30fps`) while staying fast. Add `--video-frame-format png` so UI video clips extract losslessly without JPEG saturation smudge, and `--browser-timeout 120 --player-ready-timeout 90000` for 7-chapter asset loading.

### 3. Kokoro-82M (`am_adam`) & Audio Mixing Architecture

**Verified Kokoro TTS Invocation (`[VERIFIED: synthesize-SXBRZNYL.js:183-240 & task-89 smoke test]`):**
- `hyperframes tts` checks `HYPERFRAMES_PYTHON` for `kokoro_onnx` and `soundfile`, uses cached weights at `%USERPROFILE%\.cache\hyperframes\tts\models\kokoro-v1.0.onnx` and `%USERPROFILE%\.cache\hyperframes\tts\voices\voices-v1.0.bin`, and runs `%USERPROFILE%\.cache\hyperframes\tts\synth-v4.py` (which automatically handles Windows `espeak-ng` long-path workarounds and retries long text splits).
- Smoke test executed in this session with `HYPERFRAMES_PYTHON` set to `brag-output/work/kokoro-venv/Scripts/python.exe`:
  ```json
  {"ok":true,"voice":"am_adam","speed":1,"lang":"en-us","langApplied":true,"durationSeconds":2.155,"outputPath":"..."}
  ```
- **Per-Chapter Narration Workflow:**
  1. Write 7 chapter narration `.txt` scripts (`~140–155 words/minute` natural pace -> ~700–750 words total across 300s, leaving ~2s breathing room per chapter transition).
  2. Synthesize `assets/audio/vo-ch1.wav` .. `assets/audio/vo-ch7.wav` using `npx hyperframes tts --text-file chN.txt --voice am_adam --output assets/audio/vo-chN.wav --json`.
  3. Capture exact `durationSeconds` from the JSON output (or `ffprobe`), then set each chapter's `data-start` and `data-duration = ceil(voDuration + 2.5s)` so narration never clips at chapter seams and the sum hits `~300s`.

**Music Bed (`300s`) & `data-automation` Ducking (`[VERIFIED: audio.md:226-315, mixing.md:15-72]`):**
- Bundled tracks are shorter than `300s`: `vol-1` is `163.96s` (`120.19 BPM`) and `vol-12` is `117.36s` (`109.96 BPM`).
- **Preventing `clip_media_fit` warning on 300s bed:** Either pre-render a seamless `305s` looped music bed (`assets/music/bed-300s.mp3` or `.wav`) using `ffmpeg-static` `acrossfade` filter, OR place two sequential `<audio>` clips (`0–160s` and `156–300s`) on separate `data-track-index` lanes with `data-fade-in="2"` / `data-fade-out="4"`. Pre-stitching a single `305s` bed file via `ffmpeg-static` makes `data-automation` volume ducking envelopes trivial!
- **Ducking Rule (`mixing.md:27`):** `data-automation` `volume` lane **multiplies** `data-volume`. Set `data-volume="1"` (do NOT set `data-volume="0.14"` AND a lane point `0.14`, which yields `0.0196`!) and encode all levels in the `volume` lane: e.g., `0.34` during hook/transitions/outro, ramping down to `0.14` over `0.4s` whenever `vo-chN.wav` is speaking, and fading out to `0` over the final `2.5s`.
- **SFX Palette (Low/Medium HF Risk per `sfx-analysis.md:17-60`):**
  - Cursor clicks: `interface/click_002.ogg`, `interface/click_003.ogg`, `interface/click_005.ogg`, `ui/click2.ogg` (`low` HF risk)
  - Toggles / mode switches: `interface/switch_002.ogg`, `interface/switch_007.ogg` (`medium` HF risk)
  - Chapter/panel transitions: `impact/impactSoft_medium_001.ogg`, `_002.ogg`, `_004.ogg` (`low` HF risk), `interface/bong_001.ogg` (`low` HF risk)
  - Payoffs (Optimize & Dispatch, POD Verified, Outro lockup): `impact/impactBell_heavy_000.ogg`, `_003.ogg`, `_004.ogg` (`medium` HF risk)
  - Remember every `<audio>` MUST have a unique `id` (`SKILL.md:28`) and relative `src="assets/..."` (`SKILL.md:30`).

### Anti-Patterns to Avoid
- **Never overwrite `brag-output/`:** `brag-output/` holds the working `kokoro-venv` and `ffmpeg-static` packages under `brag-output/work/`. Write all Phase 34 artifacts to `brag-output-YYYY-MM-DD-HHmmss/`.
- **Never use `oklch()` colors in composition CSS:** `brag/references/step-4-deliver.md:12` warns `oklch()` causes `hyperframes check` contrast audit to skip elements (`0/0 text checks`). Use exact sRGB hex tokens from `client/src/index.css:72-89`.
- **Never rely on `page.waitForLoadState('networkidle')` on pages with Leaflet or Socket.IO:** Socket.IO maintains open connections and Geoapify tiles load asynchronously; wait for explicit DOM selectors + image `complete` checks.
- **Never place unverified or real PII in captures:** Only authenticate via `POST /api/v1/auth/demo-login` (`isDemoData: true`) and use `CsvImportModal`'s built-in sample CSV or `sample_data/csv/orders.csv`.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| TTS speech generation | Custom ONNX wrapper around `kokoro_onnx` | `npx hyperframes tts --voice am_adam` with `HYPERFRAMES_PYTHON` | Hyperframes' `synth-v4.py` already handles Windows `espeak-ng` >260-char path workaround, token-510 auto-splitting, and cached model/voice download |
| Video frame-by-frame screenshot loop (`render.mjs`) | Custom Playwright screenshot + manual FFmpeg stitcher | `npx hyperframes render --workers 4 --video-frame-format png` | Handles 7 nested `<template>` timelines, Web Audio graph mixing, `data-automation` envelopes, fades, and multi-worker chunking automatically |
| Beat detection & SFX safety | Manual spectrogram inspection | Bundled `<brag-skill>/assets/music/cues/*.music-cues.json` + `<brag-skill>/assets/sfx/sfx-analysis.md` | Precomputed BPM, beat grids, strong cues, and HF-risk ratings already ship with the skill |
| Demo data seeding | Custom Mongoose seed script for video | `POST /api/v1/auth/demo-login` + `DELETE/POST /api/v1/admin/demo-data` | Built-in `demoDataService` guarantees `isDemoData: true` isolation and clean cascade deletion |

**Key insight:** Hyperframes `0.10.28` already provides the multi-track Web Audio mixer, Kokoro CLI bridge, and multi-worker Chrome renderer — the only custom scripts Phase 34 needs are (1) a Playwright demo-capture runner and (2) an audio/timeline helper to stitch the `300s` bed and sync `data-start`/`data-duration` to measured WAV lengths.

## Common Pitfalls

### Pitfall 1: `FFmpeg`, `FFprobe`, and `Kokoro` Missing on Global `PATH`
**What goes wrong:** Running `npx hyperframes check`, `render`, or `tts` in a fresh shell fails with `ENOENT` or `kokoro-onnx not installed`.
**Why it happens:** `hyperframes doctor` confirmed FFmpeg, FFprobe, and `kokoro-onnx` are NOT installed globally — they are isolated inside `brag-output/work/`.
**How to avoid:** Export `HYPERFRAMES_PYTHON`, `HYPERFRAMES_FFMPEG_PATH`, and `HYPERFRAMES_FFPROBE_PATH` in every script/command that invokes `hyperframes`.
**Warning signs:** `hyperframes doctor` prints `✗ FFmpeg`, `✗ FFprobe`, or `! TTS (Kokoro)`.

### Pitfall 2: Sub-Composition Host / Root ID Mismatch (45s Timeout + Static Frames)
**What goes wrong:** Mounted chapters render blank or freeze on frame 0 after hanging for 45 seconds each (`format.md:66`).
**Why it happens:** The `<div data-composition-src="...">` host ID in `index.html`, `#root`'s `data-composition-id` inside `compositions/chN.html`, and the key in `window.__timelines[...]` do not match verbatim, or `tl.from()` was used instead of `tl.fromTo()`.
**How to avoid:** Enforce identical IDs (`ch1-hook` on host `id`, host `data-composition-id`, child `#root[data-composition-id]`, and `window.__timelines["ch1-hook"]`) and use `gsap.fromTo()` exclusively inside sub-compositions. Run `npx hyperframes snapshot --composition chN-hook` for every chapter.
**Warning signs:** `hyperframes check` logs `missing_data_no_timeline` or slow 45s+ timeouts per chapter.

### Pitfall 3: `hyperframes check` Craft & Layout Warnings (`text_below_floor`, `dead_stretch`, `clip_media_fit`, `first_frame_empty`)
**What goes wrong:** Over a 300s narrated UI tutorial, `hyperframes check` flags small overlay text, static narrated holds, audio/video length mismatches, or a black frame 0.
**Why it happens:**
- `text_below_floor` (`chunk-AYLJUL2M.js:783-867`): On `1920x1080`, `2.6%` of `1080` = **`28 px`**. Any DOM text `< 28px` held `>= 0.5s` triggers a warning.
- `dead_stretch` (`chunk-AYLJUL2M.js:520-548`): Any window `> 3s` (outside the final 3s) where pixels/opacity don't change triggers `dead_stretch`.
- `clip_media_fit` (`chunk-FXGIBYTW.js:18518-18526`): Any non-looping `<video>` or `<audio>` whose `data-duration` exceeds the file's actual duration triggers `clip_media_fit`.
- `first_frame_empty` (`lint-validate-inspect.md:54`): Frame 0 showing only background fails social thumbnail quality.
**How to avoid:**
1. Keep all readable DOM overlay text `>= 28px` (body callouts `30–36px`, headings `52–88px`); mark decorative micro-labels inside bespoke SVG diagrams (BinPacker/2-Opt axis ticks) with `data-layout-ignore`.
2. Keep continuous purposeful motion (animated cursor glide, subtle 1.0->1.06 camera scale on screenshot wrapper, animated SVG progress/route tracing) every `<= 2.5s`, and add `data-hold` on any deliberate still screenshot hold during narration (`lint-validate-inspect.md:78`).
3. Measure every MP4 clip and WAV via `ffprobe`; set `<audio>` `data-duration` `<=` source duration, add `loop` on silent background UI B-roll `<video>` clips if held longer, and pre-stitch the `305s` music bed.
4. Ensure `ch1-hook` paints visible hero SVG/text at `t = 0` AND bake `brag.jpg` at frame 0 after render.
**Warning signs:** Inspect `npx hyperframes check --json` before moving to `render`.

### Pitfall 4: Playwright Capture Instability on Leaflet Maps & Rate-Limited `demo-login`
**What goes wrong:** Map captures show grey missing tiles, light-mode white backgrounds, desktop layout on mobile Driver captures, or `429 AUTH_RATE_LIMIT_EXCEEDED` after repeated test logins.
**Why it happens:** `InteractiveMap.tsx:241-253` loads Geoapify/OSM tiles asynchronously while Socket.IO keeps connections open; `ThemeContext.tsx:34` defaults to `'light'`; `rateLimiter.js:95-101` caps `/auth/demo-login` at 30 attempts / 15 min when `NODE_ENV !== 'test'`.
**How to avoid:**
1. Start local server with `NODE_ENV=test` (or authenticate once per role and reuse `localStorage` tokens).
2. Inject `localStorage.setItem('smartroute-theme', 'dark')` before page load.
3. Wait explicitly for `.leaflet-tile` images (`Array.from(document.querySelectorAll('img.leaflet-tile')).every(img => img.complete && img.naturalWidth > 0)`) + `400ms` settle instead of relying solely on `networkidle`.
4. Capture Driver Handheld at `430x932` (`deviceScaleFactor: 3`), never at `1080px` CSS width.
**Warning signs:** Missing map tiles in `assets/captures/`, light-mode UI frames, or desktop sidebar appearing in Driver screenshots.

### Pitfall 5: `240s` Render Memory Exhaustion on 20-Core Laptop (`5.3 GB` Free RAM)
**What goes wrong:** `npx hyperframes render` with `--workers auto` spawns up to 20 Chrome processes (`~256 MB` each = `5+ GB`), starving the `5.3 GB` available RAM reported by `hyperframes doctor` on a 9,000-frame (`300s`) render.
**Why it happens:** `render --help` notes each worker launches a separate Chrome process (`~256 MB RAM`), and `hyperframes doctor` shows `20 cores` with only `5.3 GB available` out of `23.7 GB`.
**How to avoid:** Explicitly pass `--workers 4` (recommended sweet spot in `hyperframes docs rendering`), close heavy background browsers before final delivery render, and test a short slice first using `--start 0 --end 15 --quality draft`.

## Code Examples

### 1. Playwright Demo Auth + Dark Mode + Leaflet Tile Wait (Capture Script Pattern)
```typescript
// Source: verified against server/src/controllers/authController.js:754-797,
// client/src/context/AuthContext.tsx:118-130, client/src/context/ThemeContext.tsx:14-35
const apiCtx = await request.newContext({ baseURL: 'http://127.0.0.1:5004' });

// 1. Authenticate Demo Admin (auto-seeds Bhubaneswar demo dataset if empty)
const adminAuth = await (await apiCtx.post('/api/v1/auth/demo-login', { data: { role: 'ADMIN' } })).json();
const { token: adminToken, refreshToken: adminRefresh, user: adminUser } = adminAuth.data;

// 2. Reset demo dataset to clean READY state before capturing
await apiCtx.delete('/api/v1/admin/demo-data', { headers: { Authorization: `Bearer ${adminToken}` } });
await apiCtx.post('/api/v1/admin/demo-data/import', { headers: { Authorization: `Bearer ${adminToken}` } });

// Re-login after reset (since deleteDemoDataset deletes demo users and re-import recreates them)
const freshAdmin = (await (await apiCtx.post('/api/v1/auth/demo-login', { data: { role: 'ADMIN' } })).json()).data;
const freshDriver = (await (await apiCtx.post('/api/v1/auth/demo-login', { data: { role: 'DRIVER' } })).json()).data;

// 3. Open Admin 1920x1080 context with dark theme & tokens pre-seeded
const adminContext = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await adminContext.addInitScript(({ token, refreshToken, user }) => {
  localStorage.setItem('smartroute-theme', 'dark');
  localStorage.setItem('token', token);
  localStorage.setItem('refreshToken', refreshToken);
  localStorage.setItem('user', JSON.stringify(user));
}, freshAdmin);

// 4. Wait for Leaflet tiles after navigating to map routes
async function waitForLeafletTiles(page: Page) {
  await page.waitForSelector('.leaflet-container', { timeout: 15000 });
  await page.waitForFunction(() => {
    const tiles = Array.from(document.querySelectorAll<HTMLImageElement>('img.leaflet-tile'));
    return tiles.length > 0 && tiles.every((img) => img.complete && img.naturalWidth > 0);
  }, { timeout: 20000 });
  await page.waitForTimeout(400);
}
```

### 2. Modular Root `index.html` + Chapter `<template>` + `data-automation` Ducking
```html
<!-- Source: verified against hyperframes docs compositions & format.md & mixing.md -->
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>SmartRoute Tutorial</title>
  <script src="https://cdn.jsdelivr.net/npm/gsap@3/dist/gsap.min.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 1920px; height: 1080px; overflow: hidden; background: #090D14; font-family: 'Inter', sans-serif; }
    .clip { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; }
  </style>
</head>
<body>
  <div id="root" data-composition-id="main" data-start="0" data-duration="300" data-width="1920" data-height="1080" data-fps="30">
    <div id="ch1-hook" class="clip" data-composition-id="ch1-hook" data-composition-src="compositions/ch1-hook.html" data-start="0" data-duration="25" data-track-index="1" data-track-kind="graphics" data-width="1920" data-height="1080"></div>
    <!-- ch2 .. ch7 mounted sequentially back-to-back on track 1 -->

    <!-- Per-chapter Kokoro am_adam narration on track 2 -->
    <audio id="vo-ch1" data-start="0.8" data-duration="22.5" data-track-index="2" data-volume="1" src="assets/audio/vo-ch1.wav"></audio>

    <!-- Stitched 305s music bed on track 3 with ducking envelope (do NOT also set fractional data-volume) -->
    <audio id="bg-music" data-start="0" data-duration="300" data-track-index="3" data-volume="1" data-fade-in="1.0" data-fade-out="2.5"
      data-automation='{"version":1,"lanes":[{"target":"volume","points":[{"t":0,"v":0.34},{"t":0.6,"v":0.34},{"t":1.0,"v":0.14},{"t":23.3,"v":0.14},{"t":23.8,"v":0.30}]}]}'
      src="assets/music/bed-300s.mp3"></audio>

    <!-- SFX on track 4+ -->
    <audio id="sfx-ch1-untangle" data-start="12.0" data-duration="1.2" data-track-index="4" data-volume="0.72" src="assets/sfx/impact/impactSoft_medium_001.ogg"></audio>
  </div>
  <script>
    window.__timelines = window.__timelines || {};
    window.__timelines["main"] = gsap.timeline({ paused: true });
  </script>
</body>
</html>
```

```html
<!-- compositions/ch1-hook.html: everything inside <template> -->
<template>
  <style>
    #root { position: absolute; inset: 0; background: #090D14; color: #F8FAFC; font-family: 'Inter', sans-serif; }
    .hero-title { font-size: 72px; font-weight: 700; color: #F8FAFC; }
  </style>
  <div id="root" data-composition-id="ch1-hook" data-width="1920" data-height="1080">
    <div id="ch1-stage" class="clip" data-start="0" data-duration="25">
      <h1 id="ch1-headline" class="hero-title">Crossed routes burn fuel.</h1>
    </div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    tl.fromTo("#ch1-headline", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.45, ease: "power4.out" }, 0);
    window.__timelines = window.__timelines || {};
    window.__timelines["ch1-hook"] = tl;
  </script>
</template>
```

### 3. Baking Settled Poster (`brag.jpg`) as Frame 0 (`ffmpeg-static`)
```powershell
# Source: C:\Users\Yash\.gemini\config\skills\brag\references\step-4-deliver.md:54-73
$ffmpeg = (Resolve-Path "brag-output/work/node_modules/ffmpeg-static/ffmpeg.exe").Path
& $ffmpeg -y -ss 19.5 -i brag.mp4 -frames:v 1 -q:v 2 brag.jpg
& $ffmpeg -y -i brag.mp4 -i brag.jpg `
  -filter_complex "[0:v][1:v]overlay=0:0:enable='eq(n,0)'[v]" `
  -map "[v]" -map "0:a?" -c:v libx264 -crf 18 -preset slow -pix_fmt yuv420p `
  -c:a copy -movflags +faststart brag.poster.mp4
Move-Item -Force brag.poster.mp4 brag.mp4
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Single monolithic `composition.html` with custom `render.mjs` Playwright PNG loop (`brag-output/work/`) | Hyperframes `0.10.28` `data-composition-src` `<template>` sub-compositions + `npx hyperframes render --workers 4` | Hyperframes `0.10.x` (verified `0.10.28`) | Each 25–60s chapter is isolated and independently testable via `snapshot --composition`, avoiding 9,000-frame script bloat |
| Legacy `validate` / `inspect` / `layout` commands | Unified `npx hyperframes check --json` gate | Hyperframes `0.10.x` (`lint-validate-inspect.md`) | Runs static lint, runtime errors, layout geometry, motion sidecars, audio probing, WCAG AA contrast, and 8fps craft audit in one pass |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `305s` pre-stitched music bed encoded with `ffmpeg-static` (`acrossfade` over two `vol-1` passes) sounds seamless without abrupt tempo jumps | Audio Mixing Architecture | Minor audible seam at ~160s; easily tuned via `acrossfade` duration or switching at a chapter transition |
| A2 | Geoapify raster tiles (`client/.env` `VITE_MAP_PROVIDER=geoapify`) are reachable from headless Chromium during capture | Pitfall 4 | If offline or API key quota throttled, `InteractiveMap.tsx:241-253` falls back to OSM tiles or blank map; capture script should verify `naturalWidth > 0` on tiles |

## Open Questions

1. **Exact Per-Chapter Narration Word Counts vs `300s` Budget**
   - What we know: `am_adam` spoke `4` words in `2.155s` (`~111–145 WPM` depending on punctuation); 7 chapters span `25s + 35s + 45s + 60s + 45s + 60s + 30s = 300s`.
   - What's unclear: Exact `durationSeconds` of each drafted chapter script until Kokoro synthesizes the 7 `.wav` files.
   - Recommendation: Generate `vo-ch1.wav` .. `vo-ch7.wav` first in Plan `34-01`, record their exact `ffprobe` durations into a manifest JSON, and drive `index.html` `data-start` / `data-duration` from that manifest in Plan `34-02`.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Hyperframes CLI & Playwright | ✓ | `v26.3.0` `[VERIFIED: hyperframes doctor]` | — |
| Hyperframes CLI | Composition lint/check/tts/render | ✓ | `0.10.28` `[VERIFIED: --version]` | — |
| Chrome Headless Shell | Hyperframes check & render | ✓ | `158.0.8127.107` `[VERIFIED: hyperframes doctor]` | — |
| Playwright | SmartRoute UI capture | ✓ | `1.65.0` `[VERIFIED: package.json]` | — |
| MongoDB (`:27017`) | SmartRoute backend persistence | ✓ | Listening on `27017` `[VERIFIED: Get-NetTCPConnection]` | — |
| Kokoro-82M (`kokoro-onnx`) | `am_adam` narration | ✓ (via `HYPERFRAMES_PYTHON`) | `0.4.7` (`kokoro-v1.0.onnx` cached) `[VERIFIED: smoke test]` | — |
| FFmpeg | Audio/video encoding & poster bake | ✓ (via `HYPERFRAMES_FFMPEG_PATH`) | `6.1.1` (`ffmpeg-static 5.3.0`) `[VERIFIED: -version]` | — |
| FFprobe | Media duration & output checks | ✓ (via `HYPERFRAMES_FFPROBE_PATH`) | `4.0.2` (`ffprobe-static 3.1.0`) `[VERIFIED: -version]` | — |
| SmartRoute Client/Server (`:5173` / `:5004`) | Live UI capture | ✗ (not currently started) | — | Capture script spawns `npm run dev` workspaces and waits for `:5004/api/v1/healthz` & `:5173` |
| System RAM / Disk | 9,000-frame render | ✓ (`5.3 GB` free RAM / `82.3 GB` free disk) | `23.7 GB` total `[VERIFIED: hyperframes doctor]` | Cap `--workers 4` to stay within `5.3 GB` free RAM |

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Composition Verification Gate | `Hyperframes check` (`0.10.28`) + `FFprobe` (`4.0.2`) |
| Config / Sidecars | Optional `compositions/chN-*.motion.json` sidecar assertions (`appearsBy`, `before`, `staysInFrame`, `keepsMoving`) |
| Quick Chapter Check Command | `npx hyperframes snapshot --composition ch1-hook --frames 5` and `npx hyperframes check --range 0,25 --json` |
| Full Gate Command | `npx hyperframes check --json` (and `ffprobe -v error -show_entries format=duration -show_entries stream=width,height,r_frame_rate,codec_name -of json brag.mp4`) |

### Phase Requirements → Verification Map
| Req ID | Behavior | Verification Type | Automated Command | Exists? |
|--------|----------|-------------------|-------------------|---------|
| VID-01 | Playwright captures (`1920x1080` Admin + `430x932@3x` Driver) non-empty + 7 `am_adam` WAVs valid | asset smoke + `ffprobe` | `node <capture-script>` + `ffprobe` on `vo-ch*.wav` (`durationSeconds > 0`) | ❌ Wave 0 (created in `34-01`) |
| VID-02 | All 7 `<template>` sub-compositions mount, seek cleanly, pass WCAG AA contrast, lint, runtime, and audio checks | `hyperframes check` + visual `snapshot` | `npx hyperframes check --json` (`ok === true`, `errors === 0`) + `npx hyperframes snapshot --review` | ❌ Wave 0 (created in `34-02`) |
| VID-03 | Final `brag.mp4` (`~300s`, `1920x1080`, `30fps`, H.264+AAC) + `brag.jpg` baked at frame 0 + deliverables present | `ffprobe` + frame-0 decode | `ffprobe` verifies duration `290–310s`, `1920x1080`, `30fps`, audio stream present; extract frame 0 to verify matches `brag.jpg` | ❌ Wave 0 (created in `34-02`) |

### Sampling Rate
- **Per chapter build:** `npx hyperframes snapshot --composition chN-... --frames 5` + inspect PNGs
- **Before final render:** `npx hyperframes check --json` (must return zero errors; inspect all craft/audio warnings)
- **Phase gate:** Full `brag.mp4` rendered, frame-0 poster baked, `ffprobe` + decoded frame spot-checks green

### Wave 0 Gaps
- [ ] Playwright demo capture script (starts/connects to `:5004` & `:5173`, resets demo data, captures Admin & Driver PNGs/clips) — Plan `34-01`
- [ ] Kokoro `am_adam` per-chapter narration synthesis script + duration manifest JSON — Plan `34-01`
- [ ] `brag-output-YYYY-MM-DD-HHmmss/composition/` scaffold (`index.html`, `compositions/ch1..ch7.html`, copied music/SFX) — Plan `34-02`

## Security Domain

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | Yes (demo capture only) | Authenticate strictly via `POST /api/v1/auth/demo-login` (`isDemoData: true`); never log or embed admin passwords/JWTs inside `composition/` files |
| V3 Session Management | No | Ephemeral Playwright context storage only; discard after capture |
| V4 Access Control | Yes | `demoDataRoutes.js:8` restricts reset/import to `ADMIN`; capture uses isolated demo role only |
| V5 Input Validation | Yes | Use pre-validated `CsvImportModal` sample CSV or `sample_data/csv/orders.csv` |
| V6 Cryptography | No | None introduced |

### Known Threat Patterns for Video Capture & Composition
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Real PII / Production Data Leakage in Video | Information Disclosure | Reset & verify `isDemoData: true` records only (`DEMO-BBSR-*`, `Rajesh Mohanty (Demo)`); inspect screenshots before render (`brag/SKILL.md:168`) |
| Secret / API Key Exposure in Captions or HTML | Information Disclosure | Never mount `.env` files, JWT strings, or `VITE_GEOAPIFY_TILE_API_KEY` inside `brag-output-*/composition/` |

## Sources

### Primary (HIGH confidence — Verified Directly on Disk / Tool Output)
- `C:\Users\Yash\Documents\ChatGPT\Last Mile Delivery Optimization\.planning\phases\34-five-minute-tutorial-video\34-CONTEXT.md` — Locked phase decisions and chapter scope
- `C:\Users\Yash\Documents\ChatGPT\Last Mile Delivery Optimization\.planning\ROADMAP.md` — Phase 34 requirements (`VID-01`, `VID-02`, `VID-03`) and 2-plan structure
- `C:\Users\Yash\.gemini\config\skills\brag\SKILL.md`, `references\audio.md`, `references\step-3-compose.md`, `references\step-4-deliver.md` — `/brag` workflow, timestamped directory rule, bundled assets, poster frame-0 baking
- `C:\Users\Yash\AppData\Local\npm-cache\_npx\702923228c2ce1e6\node_modules\hyperframes\dist\skills\hyperframes\{SKILL.md,references\format.md,references\motion.md,references\look.md,references\sound.md}` — Hyperframes `0.10.28` sub-composition, GSAP, layout, and audio contracts
- `C:\Users\Yash\AppData\Local\npm-cache\_npx\702923228c2ce1e6\node_modules\hyperframes\dist\{chunk-HAAHSSKH.js,chunk-FXGIBYTW.js,chunk-Z544ILZV.js,chunk-AYLJUL2M.js,synthesize-SXBRZNYL.js}` — Verified env vars (`HYPERFRAMES_PYTHON`, `HYPERFRAMES_FFMPEG_PATH`, `HYPERFRAMES_FFPROBE_PATH`), `streamingEncodeMaxDurationSeconds`, `text_below_floor` (`28px`), `dead_stretch` (`3s`), `clip_media_fit`
- `client/src/App.tsx`, `client/src/pages/LoginPage.tsx`, `client/src/context/AuthContext.tsx`, `client/src/context/ThemeContext.tsx`, `client/src/components/maps/InteractiveMap.tsx`, `client/src/components/deliveries/CsvImportModal.tsx`, `client/src/index.css` — Verified routes, dark theme storage key, Geoapify tile loading, and sample CSV flow
- `server/src/routes/authRoutes.js`, `server/src/controllers/authController.js`, `server/src/services/demoDataService.js`, `server/src/routes/demoDataRoutes.js`, `server/src/middleware/rateLimiter.js` — Verified `demo-login`, Bhubaneswar demo seed/reset isolation, and rate limiter test-env bypass

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — every binary, Python venv package, model file, and audio asset was directly executed or inspected in this session
- Architecture: HIGH — Hyperframes `0.10.28` sub-composition contracts and SmartRoute routes/auth/theme code were read verbatim from source
- Pitfalls: HIGH — exact warning thresholds (`28px`, `3s`, `240s`, `5.3 GB` RAM) and environment gaps (`PATH` missing ffmpeg/kokoro) were verified directly

**Research date:** 2026-12-09
**Valid until:** 2027-01-08 (stable local toolchain pinned in `brag-output/work/` and npx cache `0.10.28`)
