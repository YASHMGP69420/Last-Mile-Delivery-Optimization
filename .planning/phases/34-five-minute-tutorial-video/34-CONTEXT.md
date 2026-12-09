# Phase 34: 5-Minute Eye-Catching SmartRoute Tutorial Video — Context

## Objective
Produce an engaging, high-energy, 5-minute (`300s`) tutorial video for SmartRoute using the `/brag` + Hyperframes modular composition workflow. Avoid static "slide deck" pacing by combining real Playwright-captured SmartRoute UI screens (using safe demo/placeholder data) with kinetic Hyperframes motion graphics, smooth zooms/callouts, animated 2-Opt & BinPacker explainers, Kokoro-82M voiceover narration, bundled music beds, and UI sound effects.

---

## Decisions & User Preferences (Agreed & Locked)

### 1. Visual Format: Hybrid (Real App UI + Kinetic Motion Graphics)
- **Live App Screen Captures:** Spin up the local SmartRoute client/server (or Playwright against local preview/demo mode with dummy/placeholder data only — zero real user PII) to capture high-resolution `1920x1080` Admin screens and `1080x1920` Driver Handheld screens.
- **Kinetic Hyperframes Overlays:** Mount real UI captures inside sleek glassmorphic browser/device frames with animated cursor highlights, zoom-ins on active controls, animated metric callouts, and custom SVG/GSAP explainers for BinPacker and 2-Opt TSP untangling.
- **Modular Sub-Compositions:** Split the 5-minute (`300s`) timeline into dedicated sub-composition files (`compositions/ch1-hook.html` .. `compositions/ch7-outro.html`) mounted from the root `index.html` via `data-composition-src` so each chapter stays fast, clean, and passes `hyperframes check` cleanly.

### 2. End-to-End Scope (300 Seconds / 5 Minutes)
1. **Chapter 1 — Cold Open & Problem Hook (`0:00–0:25`):** Crossed manual routes, wasted fuel, and SmartRoute's unified promise.
2. **Chapter 2 — Control Center & Fleet Overview (`0:25–1:00`):** Touring the unslopped obsidian Control Center, live KPI strip, EV & Diesel fleet readiness, and hub depot setup.
3. **Chapter 3 — CSV Manifest Dry-Run & Batching (`1:00–1:45`):** Uploading a delivery CSV, inspecting zero-write dry-run validation, creating a dispatch batch, and auto-assigning vehicles/drivers.
4. **Chapter 4 — BinPacker & 2-Opt Optimization (`1:45–2:45`):** Visual explainer of capacity-constrained BinPacker + 2-Opt local search untangling crossed stops, fuel/CO₂ scoring, and clicking **Optimize & Dispatch**.
5. **Chapter 5 — Live Tracking & Telemetry (`2:45–3:30`):** Real-time Socket.IO fleet tracking map, route polylines, speed/telemetry pings, and deviation/incident visibility.
6. **Chapter 6 — Driver Handheld Cockpit & POD (`3:30–4:30`):** Side-by-side mobile Driver Handheld walkthrough: shift clock-in, odometer/vehicle check, turn-by-turn navigation, and Proof of Delivery (Photo + OTP).
7. **Chapter 7 — Recap & Call to Action (`4:30–5:00`):** Fast visual montage of the 4-stage pipeline, key engineering stack highlights, and final SmartRoute lockup.

### 3. Audio & Narration (`/brag` Skill Stack)
- **Narration:** Kokoro-82M (`hyperframes tts --voice am_adam`), synthesized per chapter so spoken pacing stays natural and never clips at chapter boundaries.
- **Music & Mixing:** Bundled CC BY 4.0 tracks from `<brag-skill>/assets/music/` ducked cleanly under narration (`data-volume="0.14"`), swelling gently during chapter transitions and outro.
- **Sound Effects:** Bundled CC0 SFX from `<brag-skill>/assets/sfx/` (`click_*`, `select_*`, `switch_*`, `bong_001.ogg`) matched to real cursor clicks, map reveals, and POD confirmations.
- **Deliverables:** Output to a fresh timestamped `brag-output-YYYY-MM-DD-HHmmss/` directory containing `brag.mp4` (`1920x1080`, `30fps`, `~300s`), `brag.jpg` (baked as frame 0), `share-copy.txt`, `brag-plan.md`, and `composition-brief.md`.
