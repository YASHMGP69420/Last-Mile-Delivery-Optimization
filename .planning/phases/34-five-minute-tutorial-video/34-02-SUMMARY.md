---
phase: 34-five-minute-tutorial-video
plan: 02
subsystem: video-pipeline
tags: [hyperframes, gsap, ffmpeg, ffprobe, smartroute-demo, tutorial-video]
requires:
  - phase: 34-01
    provides: "7-chapter Kokoro am_adam WAVs (300s), 305.04s music bed, 6 CC0 SFX, 13 zero-PII UI captures"
provides:
  - "7 modular <template> Hyperframes sub-compositions (ch1-hook.html .. ch7-outro.html)"
  - "Root 300s composition/index.html with voice-timings.json mounts, v1 ducked music bed, and 14 CC0 SFX cues"
  - "Final 1920x1080 30fps 300s brag.mp4 (9000 frames, H.264 + AAC) with settled brag.jpg baked at frame 0"
affects: []
tech-stack:
  added: []
  patterns:
    - "Modular <template> sub-compositions with strict host/root/window.__timelines ID parity and gsap.fromTo() seek-safety"
    - "Hyperframes data-automation v1 volume lane (0.14 speech / 0.24 intro-transition-outro) and ffmpeg eq(n,0) poster baking"
key-files:
  created:
    - ".planning/phases/34-five-minute-tutorial-video/scripts/build-compositions.mjs"
    - "brag-output-2026-12-09-192526/composition/compositions/ch1-hook.html"
    - "brag-output-2026-12-09-192526/composition/compositions/ch2-control-center.html"
    - "brag-output-2026-12-09-192526/composition/compositions/ch3-csv-batch.html"
    - "brag-output-2026-12-09-192526/composition/compositions/ch4-optimizer.html"
    - "brag-output-2026-12-09-192526/composition/compositions/ch5-tracking.html"
    - "brag-output-2026-12-09-192526/composition/compositions/ch6-driver-hud.html"
    - "brag-output-2026-12-09-192526/composition/compositions/ch7-outro.html"
    - "brag-output-2026-12-09-192526/composition/index.html"
    - "brag-output-2026-12-09-192526/brag.jpg"
    - "brag-output-2026-12-09-192526/brag.mp4"
  modified: []
decisions:
  - "Use Hyperframes 0.10.28 v1 data-automation schema ({\\"version\\":1,\\"lanes\\":[{\\"target\\":\\"volume\\",\\"points\\":[...]}]}) on #music-bed."
  - "Bake settled Chapter 1 untangled hero frame (extracted at t=14.0s to brag.jpg) onto frame 0 of brag.mp4 via ffmpeg overlay=0:0:enable='eq(n,0)'."
metrics:
  duration: "19m"
  completed: "2026-12-09"
  status: complete
  commits: 2
  plan_head_before: "04f8eb997d7a37813d882f06865892386f873f42"
  plan_head_after: "ca48f082900f42d2fe280b723a24afd9af3928c5"
actuals:
  tokens: 14500
  tasks: 4
  commits: 2
---

# Phase 34 Plan 02: Modular Hyperframes Sub-Compositions, Audio Mix, Check & 300s MP4 Render Summary

**7 modular `<template>` Hyperframes sub-compositions, ducked `300s` audio mix, zero-error `hyperframes check`, and verified `1920x1080` `30fps` `9000`-frame `brag.mp4` with frame-0 baked `brag.jpg` poster.**

## Accomplishments

1. **7 Modular `<template>` Sub-Compositions (`build-compositions.mjs` -> `brag-output-2026-12-09-192526/composition/compositions/`):**
   - `ch1-hook.html` (`25s`): Immediate frame-0 obsidian grid, crossed amber corridor SVG morphing into an emerald closed 2-Opt loop (`-31% DIST`), and 4 staggered pipeline pills.
   - `ch2-control-center.html` (`35s`): Glassmorphic browser frame displaying `admin-control-center.png` and `admin-fleet-hubs.png` (`data-hold` + continuous `1.0 -> 1.045` zoom) with `>= 28px` callouts for `DEMO-EV-101` & `DEMO-VAN-102`.
   - `ch3-csv-batch.html` (`45s`): Animated cursor + `admin-deliveries-csv-dryrun.png` (`dryRun: true` zero-write schema check) transitioning to `admin-batches.png` (`BATCH-DEMO-BBSR-01`).
   - `ch4-optimizer.html` (`60s`): Act A kinetic SVG **BinPacker** (weight/volume parcel packing into `DEMO-EV-101` & `DEMO-VAN-102`) + **2-Opt TSP** edge-uncrossing explainer (`42.8 km -> 29.4 km`), transitioning to Act B live `admin-optimizer-before.png` -> cursor click -> `admin-optimizer-after.png` -> `admin-optimizer-dispatched.png`.
   - `ch5-tracking.html` (`45s`): `admin-live-tracking.png` with deterministic non-infinite radar pulse rings and Socket.IO telemetry callout cards (`28 km/h · Heading 142°`, dual-layer polylines, deviation/stale alerts).
   - `ch6-driver-hud.html` (`60s`): Portrait mobile bezel (`430x920`) cycling `driver-cockpit.png`, `driver-vehicle-check.png`, `driver-route-map.png`, and `driver-pod-modal.png` alongside synchronized `>= 28px` step cards.
   - `ch7-outro.html` (`30s`): 4-stage pipeline montage, engineering stack pill strip (`React`, `TypeScript`, `Express`, `MongoDB`, `Socket.IO`, `Leaflet`), and settled `SmartRoute` closing lockup.

2. **Root `composition/index.html`:**
   - Sequentially mounts `ch1-hook` .. `ch7-outro` on Track 1 (`data-track-index="1"`) at exact `voice-timings.json` offsets (`0..300s`).
   - Mounts `vo-ch1.wav` .. `vo-ch7.wav` on Track 2 (`data-volume="1"`), `music-bed-305s.mp3` on Track 3 with `data-automation` v1 volume ducking (`0.14` under speech, `0.24` on intro/transitions/outro, `3s` fade-out), and 14 probed CC0 SFX cues on Track 4.

3. **`hyperframes check --json` & Multi-Chapter `snapshot` Audit:**
   - Final `hyperframes check --json --timeout 90000 --no-cache` passed with `"ok": true`:
     - `lint`: `0` errors, `0` warnings
     - `runtime`: `0` errors, `0` warnings
     - `layout`: `0` errors, `0` warnings (`8` `info` intentional zoom overflow inside `overflow: hidden` containers)
     - `contrast`: `ok: true`, `46/46` passed
     - `craft`: `ok: true`, `0` warnings across `599` samples
     - `audio`: `ok: true`, `0` errors, `0` warnings
   - Visual inspection of `hyperframes snapshot --at 0,14,32,68,118,142,175,222,250,285` (`contact-sheet-1.jpg`, `contact-sheet-2.jpg`, `frame-01-at-14s.png`, `frame-04-at-118s.png`) confirmed crisp typography, high contrast, and zero clipping.

4. **Final `300s` Render, Poster Bake & `ffprobe` Verification:**
   - Rendered with `npx -y hyperframes render --workers 4 --fps 30 --quality delivery --video-frame-format png --browser-timeout 120 --player-ready-timeout 90000 --output ../brag.mp4` (`7m 30.8s`).
   - Extracted settled hero poster `brag-output-2026-12-09-192526/brag.jpg` (`200,430` bytes, `1920x1080`) at `t=14.0s` (Chapter 1 untangled loop reveal) and baked onto frame 0 via `ffmpeg.exe` `overlay=0:0:enable='eq(n,0)'` (`-c:v libx264 -crf 18 -preset slow -pix_fmt yuv420p -c:a copy -movflags +faststart`).
   - Verified `brag-output-2026-12-09-192526/brag.mp4` via `ffprobe.exe`:
     - **Duration:** `300.000000s`
     - **File Size:** `66,108,363` bytes (`63.05 MiB`, `1,762,889` bps)
     - **Video Stream:** `h264`, `1920x1080`, `30/1` fps, `nb_read_frames: 9000` (exact `300 * 30`)
     - **Audio Stream:** `aac`, `48000 Hz`, `2` channels (stereo), `nb_read_frames: 14063`

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Updated `data-automation` to Hyperframes 0.10.28 v1 `lanes` schema**
- **Found during:** Task 3 (`hyperframes check`)
- **Issue:** `{"volume":[...]}` triggered `audio_attribute_unreadable` (`unsupported automation version: undefined`).
- **Fix:** Updated `build-compositions.mjs` to emit `{"version":1,"lanes":[{"target":"volume","points":volPoints}]}` per Hyperframes `mixing.md`.
- **Files modified:** `.planning/phases/34-five-minute-tutorial-video/scripts/build-compositions.mjs`
- **Commit:** `ca48f08`

**2. [Rule 1 - Bug] Removed unbundled fallback font names, added `immediateRender: false` baselines, and animated `ch4` Act A**
- **Found during:** Task 3 (`hyperframes check`)
- **Issue:** `Cascadia Code`/`Fira Code` triggered `font_family_without_font_face`, repeated `tl.fromTo()` calls triggered `gsap_repeated_fromto_without_baseline`, and `ch4` Act A had 3 `dead_stretch` warnings.
- **Fix:** Switched to `'Inter', sans-serif` and `'JetBrains Mono', monospace`, added `immediateRender: false` to subsequent `fromTo` calls, and added continuous `scale: 1.0 -> 1.025` on `#ch4-math-act`.
- **Files modified:** `.planning/phases/34-five-minute-tutorial-video/scripts/build-compositions.mjs`
- **Commit:** `ca48f08`

## Self-Check: PASSED

- `brag-output-2026-12-09-192526/brag.mp4`, `brag-output-2026-12-09-192526/brag.jpg`, `brag-output-2026-12-09-192526/composition/index.html`, and all 7 `ch1..ch7` sub-compositions exist on disk.
- Both plan commits (`648eb05`, `ca48f08`) verified in `git log`.
- Zero production SmartRoute source files modified.
