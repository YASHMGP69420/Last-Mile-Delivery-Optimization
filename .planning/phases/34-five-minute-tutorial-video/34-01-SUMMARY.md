---
phase: 34-five-minute-tutorial-video
plan: 01
subsystem: video-pipeline
tags: [hyperframes, kokoro-tts, playwright, ffmpeg, smartroute-demo]
requires: []
provides:
  - "Timestamped brag-output-2026-12-09-192526/ workspace with Hyperframes 0.10.28 scaffold"
  - "7-chapter Kokoro-82M (am_adam) voiceover WAVs totaling 300s in voice-timings.json"
  - "305.04s crossfaded CC BY 4.0 music bed + 6 probed CC0 UI/impact SFX in sfx-manifest.json"
  - "13 dark-mode Playwright UI captures (9 Admin 1920x1080, 4 Driver Handheld 1290x2796) with piiDetected: false"
affects:
  - "34-02-PLAN.md (Wave 2 modular Hyperframes composition & final 300s render)"
tech-stack:
  added: []
  patterns:
    - "Isolated DEMO_MODE=true / NODE_ENV=test Playwright capture with POST /api/v1/auth/demo-login and DELETE+POST /api/v1/admin/demo-data reset"
    - "Per-chapter Kokoro-82M TTS synthesis via HYPERFRAMES_PYTHON + ffprobe-verified voice-timings.json"
key-files:
  created:
    - ".planning/phases/34-five-minute-tutorial-video/output-dir.txt"
    - ".planning/phases/34-five-minute-tutorial-video/scripts/generate-tts.mjs"
    - ".planning/phases/34-five-minute-tutorial-video/scripts/prep-audio.mjs"
    - ".planning/phases/34-five-minute-tutorial-video/scripts/capture-ui.mjs"
    - "brag-output-2026-12-09-192526/brag-plan.md"
    - "brag-output-2026-12-09-192526/composition-brief.md"
    - "brag-output-2026-12-09-192526/share-copy.txt"
    - "brag-output-2026-12-09-192526/composition/assets/audio/voice-timings.json"
    - "brag-output-2026-12-09-192526/composition/assets/audio/sfx-manifest.json"
    - "brag-output-2026-12-09-192526/composition/assets/music/music-bed-305s.mp3"
    - "brag-output-2026-12-09-192526/composition/assets/captures/manifest.json"
  modified: []
decisions:
  - "Pass PORT=5004 explicitly when spawning server with NODE_ENV=test so Vite :5173 proxy reaches the test-mode API without hitting env.js's default test port 5001."
  - "Use relative quoted paths in generate-tts.mjs when invoking npx hyperframes tts to avoid Windows shell space-splitting on the workspace path."
metrics:
  duration: "6m"
  completed: "2026-12-09"
status: complete
commits: 4
plan_head_before: "6a64362a62f735c7781f1f9fc6927ab013a35b4a"
plan_head_after: "22f48c8eb66bb578d1c65c4264f0cabe6717fa0a"
actuals:
  tokens: 8200
  tasks: 4
  commits: 4
---

# Phase 34 Plan 01: Live Demo UI Capture & 7-Chapter Kokoro Voiceover + Music Bed Summary

**Timestamped `brag-output-2026-12-09-192526/` workspace initialized with 7 `am_adam` Kokoro narration WAVs (`300s` total), `305.04s` crossfaded music bed, 6 CC0 SFX, and 13 zero-PII dark-mode Playwright UI captures.**

## Accomplishments

1. **Workspace & Planning Docs (`output-dir.txt` -> `brag-output-2026-12-09-192526/`):**
   - Initialized `brag-output-2026-12-09-192526/composition/` via `hyperframes init --non-interactive --skip-skills --resolution landscape` while leaving `brag-output/work/` untouched.
   - Authored `brag-plan.md`, `composition-brief.md` (strict sRGB hex LOOK tokens, host/root ID parity table, `>= 28px` text floor, `data-automation` ducking rules), and `share-copy.txt`.

2. **7-Chapter Kokoro-82M (`am_adam`) Voiceover (`voice-timings.json`, totalDuration: `300s`):**

| Chapter | ID | Start (s) | Slot Duration (s) | Measured Speech (s) | Tail Pad (s) |
|---------|----|-----------|-------------------|---------------------|--------------|
| 1 | `ch1-hook` | 0 | 25 | 19.435 | 4.77 |
| 2 | `ch2-control-center` | 25 | 35 | 23.979 | 10.22 |
| 3 | `ch3-csv-batch` | 60 | 45 | 27.712 | 16.49 |
| 4 | `ch4-optimizer` | 105 | 60 | 38.485 | 20.72 |
| 5 | `ch5-tracking` | 165 | 45 | 25.109 | 19.09 |
| 6 | `ch6-driver-hud` | 210 | 60 | 32.683 | 26.52 |
| 7 | `ch7-outro` | 270 | 30 | 23.339 | 5.86 |

3. **Music Bed & CC0 SFX (`sfx-manifest.json`):**
   - Crossfaded `happy-beats-business-moves-vol-1` + `vol-11` + `vol-1` into `music-bed-305s.mp3` (`305.04s`, 192 kbps MP3, 48 kHz).
   - Staged and probed `click_002.ogg` (`0.01s`), `bong_001.ogg` (`0.123s`), `select_008.ogg` (`0.047s`), `switch_004.ogg` (`0.5s`), `impactSoft_medium_001.ogg` (`0.183s`), and `impactBell_heavy_000.ogg` (`1.48s`).

4. **Live Dark-Mode Playwright UI Captures (`manifest.json`, `piiDetected: false`):**
   - **Admin (`1920x1080`):** `admin-control-center.png`, `admin-fleet-hubs.png`, `admin-deliveries-csv-dryrun.png`, `admin-batches.png`, `admin-optimizer-before.png`, `admin-optimizer-after.png`, `admin-optimizer-dispatched.png`, `admin-live-tracking.png`, `admin-analytics.png`.
   - **Driver Handheld (`430x932@3x` -> `1290x2796`):** `driver-cockpit.png`, `driver-vehicle-check.png`, `driver-route-map.png`, `driver-pod-modal.png`.
   - Verified zero production SmartRoute files modified and spawned dev servers cleanly terminated (`:5004` and `:5173` released).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Quoted relative paths for `npx hyperframes tts` on Windows**
- **Found during:** Task 2 (`generate-tts.mjs`)
- **Issue:** Windows `shell: true` split `--text-file` on spaces in `Last Mile Delivery Optimization`, causing `hyperframes tts` to reject it as passing both text and `--text-file`.
- **Fix:** Passed relative quoted paths (`path.relative(rootDir, ...)`) in `generate-tts.mjs`.
- **Files modified:** `.planning/phases/34-five-minute-tutorial-video/scripts/generate-tts.mjs`
- **Commit:** `b28f1f1`

**2. [Rule 3 - Blocking] Explicit `PORT=5004` when spawning test-mode server**
- **Found during:** Task 4 (`capture-ui.mjs`)
- **Issue:** `server/src/config/env.js` defaults `PORT` to `5001` under `NODE_ENV=test`, causing `:5004/api/v1/healthz` polling to time out.
- **Fix:** Added `PORT: '5004'` to the spawned server environment in `capture-ui.mjs`.
- **Files modified:** `.planning/phases/34-five-minute-tutorial-video/scripts/capture-ui.mjs`
- **Commit:** `22f48c8`

## Self-Check: PASSED

- All 4 task automated verification scripts passed.
- Visual inspection of `admin-optimizer-after.png` and `driver-pod-modal.png` confirmed crisp `#090D14` dark mode, hydrated Geoapify Leaflet tiles, and zero real PII.
- All 4 task commits (`a5cafab`, `3ea8ad5`, `b28f1f1`, `22f48c8`) verified in `git log`.
