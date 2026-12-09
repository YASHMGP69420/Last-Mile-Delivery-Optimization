import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_DIR_NAME = fs.readFileSync(
  path.join(ROOT, '.planning/phases/34-five-minute-tutorial-video/output-dir.txt'),
  'utf8'
).trim();
const COMP_DIR = path.join(ROOT, OUT_DIR_NAME, 'composition');
const SUB_DIR = path.join(COMP_DIR, 'compositions');

fs.mkdirSync(SUB_DIR, { recursive: true });

const voiceTimings = JSON.parse(
  fs.readFileSync(path.join(COMP_DIR, 'assets/audio/voice-timings.json'), 'utf8')
);
const sfxManifest = JSON.parse(
  fs.readFileSync(path.join(COMP_DIR, 'assets/audio/sfx-manifest.json'), 'utf8')
);

const durById = Object.fromEntries(voiceTimings.chapters.map((c) => [c.id, c.duration]));

// Shared strict sRGB palette & typography CSS for sub-compositions
const sharedTokensCss = `
  :root {
    --bg-canvas: #090D14;
    --bg-card: #0F141F;
    --bg-panel: #141B29;
    --border-subtle: #253347;
    --accent-emerald: #10B981;
    --accent-amber: #F59E0B;
    --accent-sky: #38BDF8;
    --accent-rose: #F43F5E;
    --text-primary: #F8FAFC;
    --text-secondary: #CBD5E1;
    --text-muted: #94A3B8;
    --font-sans: 'Inter', sans-serif;
    --font-mono: 'JetBrains Mono', monospace;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  #root {
    position: absolute;
    inset: 0;
    width: 1920px;
    height: 1080px;
    overflow: hidden;
    background: #090D14;
    color: #F8FAFC;
    font-family: var(--font-sans);
  }
  .grid-bg {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(to right, rgba(37, 51, 71, 0.28) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(37, 51, 71, 0.28) 1px, transparent 1px);
    background-size: 64px 64px;
  }
  .ambient-glow {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(circle at 18% 20%, rgba(16, 185, 129, 0.14), transparent 45%),
      radial-gradient(circle at 82% 78%, rgba(56, 189, 248, 0.12), transparent 45%);
  }
  .chapter-pill {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    padding: 10px 22px;
    border-radius: 999px;
    background: #141B29;
    border: 1px solid #253347;
    color: #10B981;
    font-family: var(--font-mono);
    font-size: 28px;
    font-weight: 600;
    letter-spacing: 0.04em;
  }
  .browser-shell {
    position: relative;
    width: 1520px;
    height: 855px;
    border-radius: 20px;
    background: #141B29;
    border: 1.5px solid #253347;
    box-shadow: 0 32px 80px rgba(0, 0, 0, 0.65);
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .browser-chrome {
    height: 52px;
    background: #0F141F;
    border-bottom: 1px solid #253347;
    display: flex;
    align-items: center;
    padding: 0 22px;
    gap: 12px;
    flex-shrink: 0;
  }
  .chrome-dot { width: 14px; height: 14px; border-radius: 50%; }
  .chrome-url {
    margin-left: 16px;
    padding: 6px 18px;
    border-radius: 8px;
    background: #090D14;
    border: 1px solid #253347;
    color: #CBD5E1;
    font-family: var(--font-mono);
    font-size: 28px;
    line-height: 1.1;
  }
  .browser-viewport {
    position: relative;
    flex: 1;
    overflow: hidden;
    background: #090D14;
  }
  .browser-viewport img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top center;
  }
  .callout-card {
    background: rgba(15, 20, 31, 0.94);
    border: 1.5px solid #253347;
    border-left: 5px solid #10B981;
    border-radius: 16px;
    padding: 20px 28px;
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6);
  }
  .callout-title {
    font-size: 32px;
    font-weight: 700;
    color: #F8FAFC;
    margin-bottom: 6px;
  }
  .callout-body {
    font-size: 28px;
    color: #CBD5E1;
    line-height: 1.35;
  }
  .cursor-pointer {
    position: absolute;
    width: 40px;
    height: 40px;
    pointer-events: none;
    z-index: 40;
  }
`;

function wrapTemplate(id, dur, styles, body, script) {
  return `<template>
  <style>
    ${sharedTokensCss}
    ${styles}
  </style>
  <div id="root" data-composition-id="${id}" data-start="0" data-duration="${dur}" data-width="1920" data-height="1080">
    ${body}
  </div>
  <script>
    (function() {
      window.__timelines = window.__timelines || {};
      const tl = gsap.timeline({ paused: true });
      ${script}
      window.__timelines["${id}"] = tl;
      tl.seek(0);
    })();
  </script>
</template>
`;
}

// ---------------------------------------------------------------------------
// CH1: Cold Open & Problem Hook (25s)
// ---------------------------------------------------------------------------
const ch1Dur = durById['ch1-hook'];
const ch1Html = wrapTemplate(
  'ch1-hook',
  ch1Dur,
  `
  .ch1-stage {
    position: absolute;
    inset: 0;
    padding: 76px 96px;
    display: grid;
    grid-template-columns: 1.05fr 0.95fr;
    gap: 64px;
    align-items: center;
  }
  .ch1-kicker {
    display: inline-block;
    padding: 10px 22px;
    border-radius: 999px;
    background: #141B29;
    border: 1px solid #253347;
    color: #F59E0B;
    font-family: var(--font-mono);
    font-size: 28px;
    font-weight: 600;
    margin-bottom: 28px;
  }
  .ch1-h1 {
    font-size: 74px;
    font-weight: 800;
    line-height: 1.08;
    letter-spacing: -0.03em;
    color: #F8FAFC;
    margin-bottom: 28px;
  }
  .ch1-h1 span { color: #10B981; }
  .ch1-sub {
    font-size: 32px;
    line-height: 1.42;
    color: #CBD5E1;
    margin-bottom: 40px;
  }
  .ch1-pills {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 18px;
  }
  .ch1-pill {
    background: #0F141F;
    border: 1.5px solid #253347;
    border-radius: 14px;
    padding: 18px 24px;
    font-size: 28px;
    font-weight: 600;
    color: #F8FAFC;
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .ch1-pill-dot {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: #10B981;
    flex-shrink: 0;
  }
  .ch1-map-card {
    background: #0F141F;
    border: 1.5px solid #253347;
    border-radius: 24px;
    padding: 32px;
    box-shadow: 0 32px 72px rgba(0, 0, 0, 0.6);
  }
  .ch1-map-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
  }
  .ch1-map-title {
    font-family: var(--font-mono);
    font-size: 30px;
    font-weight: 700;
    color: #F8FAFC;
  }
  .ch1-status-badge {
    padding: 8px 20px;
    border-radius: 999px;
    font-family: var(--font-mono);
    font-size: 28px;
    font-weight: 700;
    background: rgba(245, 158, 11, 0.16);
    color: #F59E0B;
    border: 1px solid #F59E0B;
  }
  .ch1-status-opt {
    position: absolute;
    right: 32px;
    top: 32px;
    padding: 8px 20px;
    border-radius: 999px;
    font-family: var(--font-mono);
    font-size: 28px;
    font-weight: 700;
    background: rgba(16, 185, 129, 0.18);
    color: #10B981;
    border: 1px solid #10B981;
  }
  `,
  `
  <div class="grid-bg" data-layout-ignore></div>
  <div class="ambient-glow" data-layout-ignore></div>
  <div class="ch1-stage" id="ch1-camera">
    <div id="ch1-left">
      <div class="ch1-kicker" id="ch1-kicker">SMARTROUTE · LAST-MILE DISPATCH</div>
      <h1 class="ch1-h1" id="ch1-title">Crossed Routes Waste Fuel. <span>SmartRoute</span> Unifies the Loop.</h1>
      <p class="ch1-sub" id="ch1-sub">From zero-write CSV manifest checks and BinPacker + 2-Opt route math to live Socket.IO telemetry and handheld POD.</p>
      <div class="ch1-pills">
        <div class="ch1-pill" id="ch1-p1"><span class="ch1-pill-dot"></span>Zero-Write CSV Dry-Run</div>
        <div class="ch1-pill" id="ch1-p2"><span class="ch1-pill-dot"></span>BinPacker + 2-Opt TSP</div>
        <div class="ch1-pill" id="ch1-p3"><span class="ch1-pill-dot"></span>Socket.IO Live Telemetry</div>
        <div class="ch1-pill" id="ch1-p4"><span class="ch1-pill-dot"></span>Photo + OTP Handheld POD</div>
      </div>
    </div>
    <div class="ch1-map-card" id="ch1-map-card" style="position:relative;">
      <div class="ch1-map-header">
        <div class="ch1-map-title">BHUBANESWAR CORRIDOR</div>
        <div class="ch1-status-badge" id="ch1-badge-base">MANUAL: CROSSED</div>
      </div>
      <div class="ch1-status-opt" id="ch1-badge-opt">2-OPT: -31% DIST</div>
      <svg viewBox="0 0 720 560" width="720" height="560" style="display:block;width:100%;height:auto;">
        <rect x="0" y="0" width="720" height="560" rx="16" fill="#090D14" stroke="#253347" stroke-width="2" />
        <!-- Crossed baseline paths visible at frame 0 -->
        <g id="ch1-crossed-group">
          <path d="M 120 280 L 560 110 L 220 460 L 580 420 L 340 120 L 120 280" fill="none" stroke="#F59E0B" stroke-width="5" stroke-dasharray="14 10" stroke-linecap="round" />
          <line x1="250" y1="220" x2="460" y2="320" stroke="#F43F5E" stroke-width="4" />
          <circle cx="355" cy="270" r="26" fill="rgba(244, 63, 94, 0.18)" stroke="#F43F5E" stroke-width="3" />
        </g>
        <!-- Optimized closed emerald loop -->
        <g id="ch1-opt-group">
          <path id="ch1-opt-path" d="M 120 280 L 340 120 L 560 110 L 580 420 L 220 460 Z" fill="rgba(16, 185, 129, 0.08)" stroke="#10B981" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1500" stroke-dashoffset="1500" />
        </g>
        <!-- Depot & Stops -->
        <circle cx="120" cy="280" r="18" fill="#38BDF8" stroke="#F8FAFC" stroke-width="3" />
        <text x="120" y="328" text-anchor="middle" fill="#38BDF8" font-size="22" font-family="JetBrains Mono, monospace" font-weight="700" data-layout-ignore>DEPOT</text>
        <circle cx="340" cy="120" r="12" fill="#F8FAFC" stroke="#10B981" stroke-width="4" />
        <circle cx="560" cy="110" r="12" fill="#F8FAFC" stroke="#10B981" stroke-width="4" />
        <circle cx="580" cy="420" r="12" fill="#F8FAFC" stroke="#10B981" stroke-width="4" />
        <circle cx="220" cy="460" r="12" fill="#F8FAFC" stroke="#10B981" stroke-width="4" />
      </svg>
    </div>
  </div>
  `,
  `
  // Immediate frame-0 visible state, with smooth motion throughout 25s
  tl.fromTo("#ch1-camera", { scale: 1.0 }, { scale: 1.035, duration: ${ch1Dur}, ease: "none" }, 0);
  tl.fromTo("#ch1-badge-opt", { opacity: 0, scale: 0.9 }, { opacity: 0, scale: 0.9, duration: 0.1 }, 0);
  tl.fromTo("#ch1-p1", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" }, 6.5);
  tl.fromTo("#ch1-p2", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" }, 8.5);
  tl.fromTo("#ch1-p3", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" }, 10.5);
  tl.fromTo("#ch1-p4", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" }, 12.5);
  // Untangle crossed routes into emerald closed loop
  tl.fromTo("#ch1-crossed-group", { opacity: 1 }, { opacity: 0.15, duration: 1.2, ease: "power2.inOut" }, 11.0);
  tl.fromTo("#ch1-badge-base", { opacity: 1 }, { opacity: 0, duration: 0.6, ease: "power2.out" }, 11.2);
  tl.fromTo("#ch1-opt-path", { strokeDashoffset: 1500 }, { strokeDashoffset: 0, duration: 2.2, ease: "power2.inOut" }, 11.5);
  tl.fromTo("#ch1-badge-opt", { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.6, ease: "back.out(1.4)", immediateRender: false }, 13.5);
  // Gentle settle pulse on map card at 17s & 21s
  tl.fromTo("#ch1-map-card", { y: 0 }, { y: -8, duration: 2.0, ease: "sine.inOut" }, 16.5);
  tl.fromTo("#ch1-map-card", { y: -8 }, { y: 0, duration: 2.0, ease: "sine.inOut", immediateRender: false }, 19.5);
  `
);

// ---------------------------------------------------------------------------
// CH2: Control Center & Fleet Overview (35s)
// ---------------------------------------------------------------------------
const ch2Dur = durById['ch2-control-center'];
const ch2Html = wrapTemplate(
  'ch2-control-center',
  ch2Dur,
  `
  .ch2-wrap {
    position: absolute;
    inset: 0;
    padding: 44px 80px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .ch2-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .ch2-heading {
    font-size: 46px;
    font-weight: 800;
    color: #F8FAFC;
    letter-spacing: -0.02em;
  }
  .ch2-browser-row {
    display: flex;
    justify-content: center;
    align-items: center;
    position: relative;
  }
  .ch2-callout-1 {
    position: absolute;
    right: 60px;
    top: 180px;
    width: 440px;
    z-index: 20;
  }
  .ch2-callout-2 {
    position: absolute;
    left: 60px;
    bottom: 70px;
    width: 480px;
    border-left-color: #38BDF8;
    z-index: 20;
  }
  `,
  `
  <div class="grid-bg" data-layout-ignore></div>
  <div class="ambient-glow" data-layout-ignore></div>
  <div class="ch2-wrap">
    <div class="ch2-topbar">
      <div class="ch2-heading" id="ch2-h">Control Center & Fleet Readiness</div>
      <div class="chapter-pill" id="ch2-pill">02 · /admin/control-center</div>
    </div>
    <div class="ch2-browser-row">
      <div class="browser-shell" id="ch2-browser">
        <div class="browser-chrome">
          <div class="chrome-dot" style="background:#F43F5E" data-layout-ignore></div>
          <div class="chrome-dot" style="background:#F59E0B" data-layout-ignore></div>
          <div class="chrome-dot" style="background:#10B981" data-layout-ignore></div>
          <div class="chrome-url" id="ch2-url">smartroute.local/admin/control-center</div>
        </div>
        <div class="browser-viewport" data-hold>
          <img id="ch2-img-cc" src="assets/captures/admin-control-center.png" alt="SmartRoute Control Center" />
          <img id="ch2-img-fleet" src="assets/captures/admin-fleet-hubs.png" alt="SmartRoute Fleet & Hubs" />
        </div>
      </div>
      <div class="callout-card ch2-callout-1" id="ch2-c1">
        <div class="callout-title">Obsidian Dispatch Overview</div>
        <div class="callout-body">Active consignments, on-time SLA, and live vehicle readiness in one view.</div>
      </div>
      <div class="callout-card ch2-callout-2" id="ch2-c2">
        <div class="callout-title">EV + Diesel Payload Limits</div>
        <div class="callout-body">DEMO-EV-101 &amp; DEMO-VAN-102 tracked with strict kg and m&sup3; bounds.</div>
      </div>
    </div>
  </div>
  `,
  `
  tl.fromTo("#ch2-h", { opacity: 0, x: -24 }, { opacity: 1, x: 0, duration: 0.6, ease: "power3.out" }, 0.2);
  tl.fromTo("#ch2-browser", { opacity: 0, y: 24, scale: 0.97 }, { opacity: 1, y: 0, scale: 1.0, duration: 0.8, ease: "power3.out" }, 0.3);
  tl.fromTo("#ch2-img-cc", { scale: 1.0 }, { scale: 1.045, duration: 16, ease: "none" }, 0.5);
  tl.fromTo("#ch2-img-fleet", { opacity: 0, scale: 1.0 }, { opacity: 0, scale: 1.0, duration: 0.1 }, 0);
  tl.fromTo("#ch2-c1", { opacity: 0, x: 32 }, { opacity: 1, x: 0, duration: 0.7, ease: "power3.out" }, 3.2);
  tl.fromTo("#ch2-c2", { opacity: 0, x: -32 }, { opacity: 0, x: -32, duration: 0.1 }, 0);
  // Switch to Fleet & Hubs view at 16.5s
  tl.fromTo("#ch2-c1", { opacity: 1 }, { opacity: 0, duration: 0.5, ease: "power2.in", immediateRender: false }, 15.8);
  tl.fromTo("#ch2-img-fleet", { opacity: 0 }, { opacity: 1, duration: 0.8, ease: "power2.inOut", immediateRender: false }, 16.5);
  tl.fromTo("#ch2-img-fleet", { scale: 1.0 }, { scale: 1.045, duration: 18, ease: "none", immediateRender: false }, 16.5);
  tl.fromTo("#ch2-c2", { opacity: 0, x: -32 }, { opacity: 1, x: 0, duration: 0.7, ease: "power3.out", immediateRender: false }, 18.0);
  tl.fromTo("#ch2-pill", { y: 0 }, { y: -4, duration: 1.5, ease: "sine.inOut" }, 24.0);
  tl.fromTo("#ch2-pill", { y: -4 }, { y: 0, duration: 1.5, ease: "sine.inOut", immediateRender: false }, 27.0);
  `
);

// ---------------------------------------------------------------------------
// CH3: CSV Manifest Dry-Run & Batching (45s)
// ---------------------------------------------------------------------------
const ch3Dur = durById['ch3-csv-batch'];
const ch3Html = wrapTemplate(
  'ch3-csv-batch',
  ch3Dur,
  `
  .ch3-wrap {
    position: absolute;
    inset: 0;
    padding: 44px 80px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .ch3-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .ch3-heading {
    font-size: 46px;
    font-weight: 800;
    color: #F8FAFC;
  }
  .ch3-stage {
    position: relative;
    display: flex;
    justify-content: center;
  }
  .ch3-callout-dryrun {
    position: absolute;
    right: 48px;
    bottom: 64px;
    width: 500px;
    border-left-color: #38BDF8;
    z-index: 20;
  }
  .ch3-callout-batch {
    position: absolute;
    left: 48px;
    bottom: 64px;
    width: 500px;
    border-left-color: #10B981;
    z-index: 20;
  }
  `,
  `
  <div class="grid-bg" data-layout-ignore></div>
  <div class="ambient-glow" data-layout-ignore></div>
  <div class="ch3-wrap">
    <div class="ch3-topbar">
      <div class="ch3-heading" id="ch3-h">Zero-Write CSV Dry-Run &amp; Batching</div>
      <div class="chapter-pill" id="ch3-pill">03 · /admin/deliveries → /batches</div>
    </div>
    <div class="ch3-stage">
      <div class="browser-shell" id="ch3-browser">
        <div class="browser-chrome">
          <div class="chrome-dot" style="background:#F43F5E" data-layout-ignore></div>
          <div class="chrome-dot" style="background:#F59E0B" data-layout-ignore></div>
          <div class="chrome-dot" style="background:#10B981" data-layout-ignore></div>
          <div class="chrome-url">smartroute.local/admin/deliveries</div>
        </div>
        <div class="browser-viewport" data-hold>
          <img id="ch3-img-csv" src="assets/captures/admin-deliveries-csv-dryrun.png" alt="CSV Dry-Run Validation" />
          <img id="ch3-img-batch" src="assets/captures/admin-batches.png" alt="Dispatch Batches" />
        </div>
      </div>
      <div class="callout-card ch3-callout-dryrun" id="ch3-c1">
        <div class="callout-title">Zero-Write Schema Check</div>
        <div class="callout-body">Validates coordinates, weights, and time windows with dryRun: true before DB commit.</div>
      </div>
      <div class="callout-card ch3-callout-batch" id="ch3-c2">
        <div class="callout-title">BATCH-DEMO-BBSR-01 Ready</div>
        <div class="callout-body">10 stops grouped with compatible EV &amp; Diesel vehicles assigned in seconds.</div>
      </div>
      <svg id="ch3-cursor" class="cursor-pointer" viewBox="0 0 32 32" data-layout-ignore>
        <path d="M4 2 L26 15 L15 18 L11 28 Z" fill="#F8FAFC" stroke="#090D14" stroke-width="2.5" />
      </svg>
    </div>
  </div>
  `,
  `
  tl.fromTo("#ch3-browser", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" }, 0.2);
  tl.fromTo("#ch3-img-csv", { scale: 1.0 }, { scale: 1.045, duration: 22, ease: "none" }, 0.3);
  tl.fromTo("#ch3-img-batch", { opacity: 0 }, { opacity: 0, duration: 0.1 }, 0);
  tl.fromTo("#ch3-c1", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" }, 4.0);
  tl.fromTo("#ch3-c2", { opacity: 0, y: 20 }, { opacity: 0, y: 20, duration: 0.1 }, 0);
  tl.fromTo("#ch3-cursor", { x: 420, y: 620, opacity: 0 }, { x: 1120, y: 240, opacity: 1, duration: 1.8, ease: "power2.inOut" }, 7.0);
  tl.fromTo("#ch3-cursor", { scale: 1 }, { scale: 0.8, duration: 0.15, ease: "power1.in", immediateRender: false }, 9.2);
  tl.fromTo("#ch3-cursor", { scale: 0.8 }, { scale: 1, duration: 0.15, ease: "power1.out", immediateRender: false }, 9.35);
  // Transition to Batches at 22s
  tl.fromTo("#ch3-c1", { opacity: 1 }, { opacity: 0, duration: 0.5, immediateRender: false }, 21.3);
  tl.fromTo("#ch3-img-batch", { opacity: 0 }, { opacity: 1, duration: 0.8, ease: "power2.inOut", immediateRender: false }, 22.0);
  tl.fromTo("#ch3-img-batch", { scale: 1.0 }, { scale: 1.045, duration: 22, ease: "none", immediateRender: false }, 22.0);
  tl.fromTo("#ch3-c2", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.7, ease: "power3.out", immediateRender: false }, 24.0);
  tl.fromTo("#ch3-cursor", { x: 1120, y: 240 }, { x: 680, y: 420, duration: 2.0, ease: "power2.inOut", immediateRender: false }, 28.0);
  tl.fromTo("#ch3-cursor", { opacity: 1 }, { opacity: 0, duration: 0.6, immediateRender: false }, 38.0);
  `
);

// ---------------------------------------------------------------------------
// CH4: BinPacker + 2-Opt Optimization & Dispatch (60s)
// ---------------------------------------------------------------------------
const ch4Dur = durById['ch4-optimizer'];
const ch4Html = wrapTemplate(
  'ch4-optimizer',
  ch4Dur,
  `
  .ch4-wrap {
    position: absolute;
    inset: 0;
    padding: 44px 80px;
  }
  .ch4-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 28px;
  }
  .ch4-heading {
    font-size: 46px;
    font-weight: 800;
    color: #F8FAFC;
  }
  .ch4-math-grid {
    position: absolute;
    top: 124px;
    left: 80px;
    right: 80px;
    bottom: 56px;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 40px;
  }
  .ch4-panel {
    background: #0F141F;
    border: 1.5px solid #253347;
    border-radius: 22px;
    padding: 32px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .ch4-panel-title {
    font-size: 34px;
    font-weight: 700;
    color: #F8FAFC;
    margin-bottom: 8px;
  }
  .ch4-panel-sub {
    font-size: 28px;
    color: #94A3B8;
    margin-bottom: 20px;
  }
  .ch4-ui-stage {
    position: absolute;
    top: 120px;
    left: 80px;
    right: 80px;
    bottom: 44px;
    display: flex;
    justify-content: center;
    align-items: center;
  }
  .ch4-metric-badge {
    position: absolute;
    right: 48px;
    bottom: 64px;
    width: 480px;
    z-index: 25;
  }
  `,
  `
  <div class="grid-bg" data-layout-ignore></div>
  <div class="ambient-glow" data-layout-ignore></div>
  <div class="ch4-wrap">
    <div class="ch4-topbar">
      <div class="ch4-heading">BinPacker &amp; 2-Opt Optimization Engine</div>
      <div class="chapter-pill">04 · /admin/optimizer</div>
    </div>

    <!-- ACT A: Kinetic SVG Math Explainers (0..26s) -->
    <div class="ch4-math-grid" id="ch4-math-act">
      <div class="ch4-panel">
        <div>
          <div class="ch4-panel-title">Stage 1: Capacity BinPacker</div>
          <div class="ch4-panel-sub">Weight (kg) &amp; Cubic Volume (m&sup3;) Constraints</div>
        </div>
        <svg viewBox="0 0 760 560" width="760" height="560" style="width:100%;height:auto;">
          <rect x="0" y="0" width="760" height="560" rx="16" fill="#090D14" stroke="#253347" stroke-width="2" />
          <!-- Vehicle Bins -->
          <rect x="44" y="60" width="310" height="390" rx="14" fill="#141B29" stroke="#10B981" stroke-width="2.5" />
          <text x="199" y="102" text-anchor="middle" fill="#10B981" font-size="24" font-family="JetBrains Mono, monospace" font-weight="700" data-layout-ignore>DEMO-EV-101</text>
          <rect x="406" y="60" width="310" height="390" rx="14" fill="#141B29" stroke="#F59E0B" stroke-width="2.5" />
          <text x="561" y="102" text-anchor="middle" fill="#F59E0B" font-size="24" font-family="JetBrains Mono, monospace" font-weight="700" data-layout-ignore>DEMO-VAN-102</text>
          <!-- Animated Parcel Blocks -->
          <rect id="ch4-b1" x="68" y="340" width="124" height="84" rx="10" fill="rgba(16,185,129,0.28)" stroke="#10B981" stroke-width="2" />
          <rect id="ch4-b2" x="206" y="340" width="124" height="84" rx="10" fill="rgba(16,185,129,0.28)" stroke="#10B981" stroke-width="2" />
          <rect id="ch4-b3" x="68" y="242" width="262" height="84" rx="10" fill="rgba(56,189,248,0.25)" stroke="#38BDF8" stroke-width="2" />
          <rect id="ch4-b4" x="430" y="340" width="124" height="84" rx="10" fill="rgba(245,158,11,0.28)" stroke="#F59E0B" stroke-width="2" />
          <rect id="ch4-b5" x="568" y="340" width="124" height="84" rx="10" fill="rgba(245,158,11,0.28)" stroke="#F59E0B" stroke-width="2" />
          <rect id="ch4-b6" x="430" y="242" width="262" height="84" rx="10" fill="rgba(16,185,129,0.22)" stroke="#10B981" stroke-width="2" />
          <!-- Capacity Bars -->
          <rect x="44" y="478" width="310" height="24" rx="12" fill="#141B29" />
          <rect id="ch4-bar-ev" x="44" y="478" width="236" height="24" rx="12" fill="#10B981" />
          <rect x="406" y="478" width="310" height="24" rx="12" fill="#141B29" />
          <rect id="ch4-bar-van" x="406" y="478" width="198" height="24" rx="12" fill="#F59E0B" />
        </svg>
        <div class="callout-body" style="color:#10B981;font-family:var(--font-mono);">EV Fill: 76% Weight · 0 Overloads</div>
      </div>

      <div class="ch4-panel">
        <div>
          <div class="ch4-panel-title">Stage 2: Bounded 2-Opt Local Search</div>
          <div class="ch4-panel-sub">Uncrossing Tangled Edges to Slash Distance</div>
        </div>
        <svg viewBox="0 0 760 560" width="760" height="560" style="width:100%;height:auto;">
          <rect x="0" y="0" width="760" height="560" rx="16" fill="#090D14" stroke="#253347" stroke-width="2" />
          <!-- Crossed Amber Tour -->
          <g id="ch4-tsp-crossed">
            <path d="M 140 280 L 580 120 L 220 450 L 600 430 L 320 110 Z" fill="none" stroke="#F59E0B" stroke-width="5" stroke-dasharray="14 10" />
            <circle cx="385" cy="285" r="30" fill="rgba(244,63,94,0.22)" stroke="#F43F5E" stroke-width="3" />
          </g>
          <!-- Clean Emerald Uncrossed Tour -->
          <path id="ch4-tsp-clean" d="M 140 280 L 320 110 L 580 120 L 600 430 L 220 450 Z" fill="rgba(16,185,129,0.08)" stroke="#10B981" stroke-width="6" stroke-dasharray="1600" stroke-dashoffset="1600" />
          <circle cx="140" cy="280" r="16" fill="#38BDF8" stroke="#F8FAFC" stroke-width="3" />
          <circle cx="320" cy="110" r="12" fill="#F8FAFC" stroke="#10B981" stroke-width="4" />
          <circle cx="580" cy="120" r="12" fill="#F8FAFC" stroke="#10B981" stroke-width="4" />
          <circle cx="600" cy="430" r="12" fill="#F8FAFC" stroke="#10B981" stroke-width="4" />
          <circle cx="220" cy="450" r="12" fill="#F8FAFC" stroke="#10B981" stroke-width="4" />
        </svg>
        <div class="callout-body" id="ch4-tsp-label" style="color:#38BDF8;font-family:var(--font-mono);">42.8 km Baseline → 29.4 km Optimized (-31%)</div>
      </div>
    </div>

    <!-- ACT B: Real SmartRoute Optimizer UI (26..60s) -->
    <div class="ch4-ui-stage" id="ch4-ui-act">
      <div class="browser-shell">
        <div class="browser-chrome">
          <div class="chrome-dot" style="background:#F43F5E" data-layout-ignore></div>
          <div class="chrome-dot" style="background:#F59E0B" data-layout-ignore></div>
          <div class="chrome-dot" style="background:#10B981" data-layout-ignore></div>
          <div class="chrome-url">smartroute.local/admin/optimizer</div>
        </div>
        <div class="browser-viewport" data-hold>
          <img id="ch4-img-before" src="assets/captures/admin-optimizer-before.png" alt="Optimizer Before" />
          <img id="ch4-img-after" src="assets/captures/admin-optimizer-after.png" alt="Optimizer After" />
          <img id="ch4-img-disp" src="assets/captures/admin-optimizer-dispatched.png" alt="Optimizer Dispatched" />
        </div>
      </div>
      <div class="callout-card ch4-metric-badge" id="ch4-badge-after">
        <div class="callout-title">EV kWh &amp; Diesel CO2 Scored</div>
        <div class="callout-body">2-Opt converged — baseline vs optimized delta locked in one click.</div>
      </div>
      <div class="callout-card ch4-metric-badge" id="ch4-badge-disp" style="border-left-color:#38BDF8;">
        <div class="callout-title">Dispatched to Drivers</div>
        <div class="callout-body">Routes locked and pushed live to mobile handheld cockpits.</div>
      </div>
      <svg id="ch4-cursor" class="cursor-pointer" viewBox="0 0 32 32" data-layout-ignore>
        <path d="M4 2 L26 15 L15 18 L11 28 Z" fill="#F8FAFC" stroke="#090D14" stroke-width="2.5" />
      </svg>
    </div>
  </div>
  `,
  `
  // Hide Act B at t=0 and keep Act A gently moving
  tl.fromTo("#ch4-math-act", { scale: 1.0 }, { scale: 1.025, duration: 25.0, ease: "none" }, 0);
  tl.fromTo("#ch4-ui-act", { opacity: 0 }, { opacity: 0, duration: 0.1 }, 0);
  tl.fromTo("#ch4-img-after", { opacity: 0 }, { opacity: 0, duration: 0.1 }, 0);
  tl.fromTo("#ch4-img-disp", { opacity: 0 }, { opacity: 0, duration: 0.1 }, 0);
  tl.fromTo("#ch4-badge-after", { opacity: 0 }, { opacity: 0, duration: 0.1 }, 0);
  tl.fromTo("#ch4-badge-disp", { opacity: 0 }, { opacity: 0, duration: 0.1 }, 0);
  // Act A: BinPacker blocks packing
  tl.fromTo("#ch4-b1", { y: -220, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: "bounce.out" }, 4.5);
  tl.fromTo("#ch4-b2", { y: -220, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: "bounce.out" }, 5.5);
  tl.fromTo("#ch4-b3", { y: -180, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: "bounce.out" }, 6.5);
  tl.fromTo("#ch4-b4", { y: -220, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: "bounce.out" }, 7.5);
  tl.fromTo("#ch4-b5", { y: -220, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: "bounce.out" }, 8.5);
  tl.fromTo("#ch4-b6", { y: -180, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: "bounce.out" }, 9.5);
  tl.fromTo("#ch4-bar-ev", { scaleX: 0.1, transformOrigin: "left center" }, { scaleX: 1, duration: 2.5, ease: "power2.out" }, 5.0);
  tl.fromTo("#ch4-bar-van", { scaleX: 0.1, transformOrigin: "left center" }, { scaleX: 1, duration: 2.5, ease: "power2.out" }, 7.5);
  // Act A: 2-Opt uncrossing
  tl.fromTo("#ch4-tsp-crossed", { opacity: 1 }, { opacity: 0.15, duration: 1.2 }, 15.5);
  tl.fromTo("#ch4-tsp-clean", { strokeDashoffset: 1600 }, { strokeDashoffset: 0, duration: 2.4, ease: "power2.inOut" }, 16.0);
  tl.fromTo("#ch4-tsp-label", { opacity: 0.5 }, { opacity: 1, duration: 0.6 }, 18.5);
  // Transition to Act B UI at 25.5s
  tl.fromTo("#ch4-math-act", { opacity: 1 }, { opacity: 0, duration: 0.7, immediateRender: false }, 25.0);
  tl.fromTo("#ch4-ui-act", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out", immediateRender: false }, 25.7);
  tl.fromTo("#ch4-img-before", { scale: 1.0 }, { scale: 1.04, duration: 11, ease: "none" }, 26.0);
  tl.fromTo("#ch4-cursor", { x: 400, y: 600, opacity: 0 }, { x: 1280, y: 180, opacity: 1, duration: 2.0, ease: "power2.inOut" }, 32.0);
  tl.fromTo("#ch4-cursor", { scale: 1 }, { scale: 0.8, duration: 0.15, immediateRender: false }, 35.8);
  tl.fromTo("#ch4-cursor", { scale: 0.8 }, { scale: 1, duration: 0.15, immediateRender: false }, 35.95);
  // Show optimized result at 36.2s
  tl.fromTo("#ch4-img-after", { opacity: 0 }, { opacity: 1, duration: 0.7, ease: "power2.inOut", immediateRender: false }, 36.2);
  tl.fromTo("#ch4-img-after", { scale: 1.0 }, { scale: 1.04, duration: 12, ease: "none", immediateRender: false }, 36.2);
  tl.fromTo("#ch4-badge-after", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.7, ease: "power3.out", immediateRender: false }, 37.5);
  // Show Dispatched at 48.5s
  tl.fromTo("#ch4-badge-after", { opacity: 1 }, { opacity: 0, duration: 0.4, immediateRender: false }, 48.0);
  tl.fromTo("#ch4-img-disp", { opacity: 0 }, { opacity: 1, duration: 0.8, ease: "power2.inOut", immediateRender: false }, 48.5);
  tl.fromTo("#ch4-img-disp", { scale: 1.0 }, { scale: 1.04, duration: 11, ease: "none", immediateRender: false }, 48.5);
  tl.fromTo("#ch4-badge-disp", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.7, ease: "power3.out", immediateRender: false }, 50.0);
  tl.fromTo("#ch4-cursor", { opacity: 1 }, { opacity: 0, duration: 0.5, immediateRender: false }, 49.0);
  `
);

// ---------------------------------------------------------------------------
// CH5: Live Tracking & Socket.IO Telemetry (45s)
// ---------------------------------------------------------------------------
const ch5Dur = durById['ch5-tracking'];
const ch5Html = wrapTemplate(
  'ch5-tracking',
  ch5Dur,
  `
  .ch5-wrap {
    position: absolute;
    inset: 0;
    padding: 44px 80px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .ch5-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .ch5-heading {
    font-size: 46px;
    font-weight: 800;
    color: #F8FAFC;
  }
  .ch5-stage {
    position: relative;
    display: flex;
    justify-content: center;
  }
  .ch5-cards {
    position: absolute;
    right: 42px;
    top: 100px;
    width: 470px;
    display: flex;
    flex-direction: column;
    gap: 20px;
    z-index: 25;
  }
  .ch5-radar {
    position: absolute;
    left: 660px;
    top: 390px;
    width: 140px;
    height: 140px;
    pointer-events: none;
    z-index: 20;
  }
  `,
  `
  <div class="grid-bg" data-layout-ignore></div>
  <div class="ambient-glow" data-layout-ignore></div>
  <div class="ch5-wrap">
    <div class="ch5-topbar">
      <div class="ch5-heading">Real-Time Socket.IO Fleet Tracking</div>
      <div class="chapter-pill">05 · /admin/tracking</div>
    </div>
    <div class="ch5-stage">
      <div class="browser-shell">
        <div class="browser-chrome">
          <div class="chrome-dot" style="background:#F43F5E" data-layout-ignore></div>
          <div class="chrome-dot" style="background:#F59E0B" data-layout-ignore></div>
          <div class="chrome-dot" style="background:#10B981" data-layout-ignore></div>
          <div class="chrome-url">smartroute.local/admin/tracking</div>
        </div>
        <div class="browser-viewport" data-hold>
          <img id="ch5-img" src="assets/captures/admin-live-tracking.png" alt="Live Fleet Tracking" />
        </div>
      </div>
      <svg class="ch5-radar" viewBox="0 0 140 140" data-layout-ignore>
        <circle id="ch5-ring-1" cx="70" cy="70" r="46" fill="none" stroke="#38BDF8" stroke-width="3" />
        <circle id="ch5-ring-2" cx="70" cy="70" r="46" fill="none" stroke="#10B981" stroke-width="3" />
        <circle cx="70" cy="70" r="10" fill="#38BDF8" stroke="#F8FAFC" stroke-width="3" />
      </svg>
      <div class="ch5-cards">
        <div class="callout-card" id="ch5-c1" style="border-left-color:#10B981;">
          <div class="callout-title">Dual-Layer Polylines</div>
          <div class="callout-body">Traversed path vs remaining stops rendered live over dark Leaflet tiles.</div>
        </div>
        <div class="callout-card" id="ch5-c2" style="border-left-color:#38BDF8;">
          <div class="callout-title">28 km/h · Heading 142&deg;</div>
          <div class="callout-body">Oriented vehicle arrowheads &amp; Socket.IO speed telemetry pings.</div>
        </div>
        <div class="callout-card" id="ch5-c3" style="border-left-color:#F59E0B;">
          <div class="callout-title">Deviation &amp; Stale Alerts</div>
          <div class="callout-body">Instant corridor-drift &amp; missed-heartbeat alerts before SLA slips.</div>
        </div>
      </div>
    </div>
  </div>
  `,
  `
  tl.fromTo("#ch5-img", { scale: 1.0 }, { scale: 1.05, duration: ${ch5Dur}, ease: "none" }, 0);
  tl.fromTo("#ch5-c1", { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: 0.7, ease: "power3.out" }, 4.5);
  tl.fromTo("#ch5-c2", { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: 0.7, ease: "power3.out" }, 11.5);
  tl.fromTo("#ch5-c3", { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: 0.7, ease: "power3.out" }, 19.0);
  // Deterministic non-infinite radar pulses across the 45s slot
  for (let t = 2; t < 42; t += 4) {
    tl.fromTo("#ch5-ring-1", { scale: 0.4, opacity: 0.9, transformOrigin: "center" }, { scale: 1.6, opacity: 0, duration: 2.2, ease: "power2.out" }, t);
    tl.fromTo("#ch5-ring-2", { scale: 0.4, opacity: 0.9, transformOrigin: "center" }, { scale: 1.6, opacity: 0, duration: 2.2, ease: "power2.out" }, t + 2);
  }
  `
);

// ---------------------------------------------------------------------------
// CH6: Driver Handheld Cockpit & Proof of Delivery (60s)
// ---------------------------------------------------------------------------
const ch6Dur = durById['ch6-driver-hud'];
const ch6Html = wrapTemplate(
  'ch6-driver-hud',
  ch6Dur,
  `
  .ch6-wrap {
    position: absolute;
    inset: 0;
    padding: 44px 96px;
    display: grid;
    grid-template-columns: 540px 1fr;
    gap: 72px;
    align-items: center;
  }
  .ch6-phone-col {
    display: flex;
    justify-content: center;
    align-items: center;
  }
  .ch6-phone-bezel {
    position: relative;
    width: 430px;
    height: 920px;
    border-radius: 46px;
    background: #141B29;
    border: 8px solid #253347;
    box-shadow: 0 36px 90px rgba(0, 0, 0, 0.75);
    overflow: hidden;
  }
  .ch6-phone-bezel img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top center;
  }
  .ch6-steps-col {
    display: flex;
    flex-direction: column;
    gap: 22px;
  }
  .ch6-step {
    background: #0F141F;
    border: 2px solid #253347;
    border-radius: 18px;
    padding: 24px 30px;
  }
  .ch6-step-title {
    font-size: 32px;
    font-weight: 700;
    color: #F8FAFC;
    margin-bottom: 6px;
  }
  .ch6-step-desc {
    font-size: 28px;
    color: #CBD5E1;
  }
  `,
  `
  <div class="grid-bg" data-layout-ignore></div>
  <div class="ambient-glow" data-layout-ignore></div>
  <div class="ch6-wrap">
    <div class="ch6-phone-col">
      <div class="ch6-phone-bezel" id="ch6-phone" data-hold>
        <img id="ch6-img-1" src="assets/captures/driver-cockpit.png" alt="Driver Cockpit" />
        <img id="ch6-img-2" src="assets/captures/driver-vehicle-check.png" alt="Vehicle Check" />
        <img id="ch6-img-3" src="assets/captures/driver-route-map.png" alt="Driver Route Map" />
        <img id="ch6-img-4" src="assets/captures/driver-pod-modal.png" alt="Driver POD Modal" />
      </div>
    </div>
    <div class="ch6-steps-col">
      <div class="chapter-pill" style="align-self:flex-start;">06 · DRIVER HANDHELD COCKPIT</div>
      <div style="font-size:52px;font-weight:800;letter-spacing:-0.02em;margin-bottom:8px;">From Clock-In to Photo + OTP POD</div>
      <div class="ch6-step" id="ch6-s1">
        <div class="ch6-step-title">01 · Shift Clock-In &amp; Odometer</div>
        <div class="ch6-step-desc">Driver starts shift and logs opening odometer reading.</div>
      </div>
      <div class="ch6-step" id="ch6-s2">
        <div class="ch6-step-title">02 · Pre-Trip Vehicle Check</div>
        <div class="ch6-step-desc">Quick safety &amp; EV battery/tyre inspection before rollout.</div>
      </div>
      <div class="ch6-step" id="ch6-s3">
        <div class="ch6-step-title">03 · Turn-by-Turn Dark-Mode Nav</div>
        <div class="ch6-step-desc">Next stop pinned front-and-center with live route geometry.</div>
      </div>
      <div class="ch6-step" id="ch6-s4">
        <div class="ch6-step-title">04 · Photo + OTP Proof of Delivery</div>
        <div class="ch6-step-desc">Recipient OTP + photo syncs COMPLETED status to Control Center.</div>
      </div>
    </div>
  </div>
  `,
  `
  tl.fromTo("#ch6-phone", { scale: 0.96, opacity: 0 }, { scale: 1.0, opacity: 1, duration: 0.8, ease: "power3.out" }, 0.2);
  tl.fromTo("#ch6-img-2", { opacity: 0 }, { opacity: 0, duration: 0.1 }, 0);
  tl.fromTo("#ch6-img-3", { opacity: 0 }, { opacity: 0, duration: 0.1 }, 0);
  tl.fromTo("#ch6-img-4", { opacity: 0 }, { opacity: 0, duration: 0.1 }, 0);
  // Highlight step 1
  tl.fromTo("#ch6-s1", { borderColor: "#253347" }, { borderColor: "#10B981", duration: 0.5 }, 2.0);
  // Step 2 at 12s
  tl.fromTo("#ch6-img-2", { opacity: 0 }, { opacity: 1, duration: 0.7, ease: "power2.inOut", immediateRender: false }, 12.0);
  tl.fromTo("#ch6-s1", { borderColor: "#10B981" }, { borderColor: "#253347", duration: 0.4, immediateRender: false }, 12.0);
  tl.fromTo("#ch6-s2", { borderColor: "#253347" }, { borderColor: "#10B981", duration: 0.5 }, 12.2);
  // Step 3 at 25s
  tl.fromTo("#ch6-img-3", { opacity: 0 }, { opacity: 1, duration: 0.7, ease: "power2.inOut", immediateRender: false }, 25.0);
  tl.fromTo("#ch6-s2", { borderColor: "#10B981" }, { borderColor: "#253347", duration: 0.4, immediateRender: false }, 25.0);
  tl.fromTo("#ch6-s3", { borderColor: "#253347" }, { borderColor: "#38BDF8", duration: 0.5 }, 25.2);
  // Step 4 at 41s
  tl.fromTo("#ch6-img-4", { opacity: 0 }, { opacity: 1, duration: 0.7, ease: "power2.inOut", immediateRender: false }, 41.0);
  tl.fromTo("#ch6-s3", { borderColor: "#38BDF8" }, { borderColor: "#253347", duration: 0.4, immediateRender: false }, 41.0);
  tl.fromTo("#ch6-s4", { borderColor: "#253347" }, { borderColor: "#10B981", duration: 0.5 }, 41.2);
  // Subtle camera float on phone across 60s
  tl.fromTo("#ch6-phone", { y: 0 }, { y: -12, duration: 28, ease: "sine.inOut", immediateRender: false }, 2.0);
  tl.fromTo("#ch6-phone", { y: -12 }, { y: 0, duration: 28, ease: "sine.inOut", immediateRender: false }, 30.0);
  `
);

// ---------------------------------------------------------------------------
// CH7: Recap & Call to Action (30s)
// ---------------------------------------------------------------------------
const ch7Dur = durById['ch7-outro'];
const ch7Html = wrapTemplate(
  'ch7-outro',
  ch7Dur,
  `
  .ch7-wrap {
    position: absolute;
    inset: 0;
    padding: 72px 96px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: center;
    text-align: center;
  }
  .ch7-pipeline {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 28px;
  }
  .ch7-card {
    background: #0F141F;
    border: 1.5px solid #253347;
    border-top: 5px solid #10B981;
    border-radius: 18px;
    padding: 28px 24px;
    text-align: left;
  }
  .ch7-card-num {
    font-family: var(--font-mono);
    font-size: 28px;
    color: #10B981;
    font-weight: 700;
    margin-bottom: 10px;
  }
  .ch7-card-title {
    font-size: 32px;
    font-weight: 700;
    color: #F8FAFC;
    margin-bottom: 8px;
  }
  .ch7-card-desc {
    font-size: 28px;
    color: #94A3B8;
    line-height: 1.3;
  }
  .ch7-stack {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 18px;
  }
  .ch7-tech {
    padding: 12px 26px;
    border-radius: 999px;
    background: #141B29;
    border: 1px solid #253347;
    font-family: var(--font-mono);
    font-size: 28px;
    font-weight: 600;
    color: #38BDF8;
  }
  .ch7-lockup-title {
    font-size: 84px;
    font-weight: 800;
    letter-spacing: -0.03em;
    color: #F8FAFC;
  }
  .ch7-lockup-title span { color: #10B981; }
  .ch7-lockup-sub {
    font-size: 34px;
    color: #CBD5E1;
    margin-top: 10px;
  }
  `,
  `
  <div class="grid-bg" data-layout-ignore></div>
  <div class="ambient-glow" data-layout-ignore></div>
  <div class="ch7-wrap" id="ch7-cam">
    <div class="chapter-pill">07 · END-TO-END DISPATCH LOOP</div>
    <div class="ch7-pipeline">
      <div class="ch7-card" id="ch7-p1">
        <div class="ch7-card-num">01 · INGEST</div>
        <div class="ch7-card-title">CSV Dry-Run</div>
        <div class="ch7-card-desc">Zero-write validation &amp; batching</div>
      </div>
      <div class="ch7-card" id="ch7-p2" style="border-top-color:#38BDF8;">
        <div class="ch7-card-num" style="color:#38BDF8;">02 · SOLVE</div>
        <div class="ch7-card-title">BinPack + 2-Opt</div>
        <div class="ch7-card-desc">Capacity fit &amp; uncrossed loops</div>
      </div>
      <div class="ch7-card" id="ch7-p3" style="border-top-color:#F59E0B;">
        <div class="ch7-card-num" style="color:#F59E0B;">03 · TRACK</div>
        <div class="ch7-card-title">Socket.IO Live</div>
        <div class="ch7-card-desc">Telemetry &amp; deviation alerts</div>
      </div>
      <div class="ch7-card" id="ch7-p4">
        <div class="ch7-card-num">04 · DELIVER</div>
        <div class="ch7-card-title">Handheld POD</div>
        <div class="ch7-card-desc">Photo + OTP real-time close</div>
      </div>
    </div>
    <div class="ch7-stack" id="ch7-stack">
      <div class="ch7-tech">React</div>
      <div class="ch7-tech">TypeScript</div>
      <div class="ch7-tech">Express</div>
      <div class="ch7-tech">MongoDB</div>
      <div class="ch7-tech">Socket.IO</div>
      <div class="ch7-tech">Leaflet</div>
    </div>
    <div id="ch7-lockup">
      <div class="ch7-lockup-title">Smart<span>Route</span></div>
      <div class="ch7-lockup-sub">Route Smarter. Dispatch Faster. Deliver On Time.</div>
    </div>
  </div>
  `,
  `
  tl.fromTo("#ch7-cam", { scale: 1.0 }, { scale: 1.025, duration: ${ch7Dur}, ease: "none" }, 0);
  tl.fromTo("#ch7-p1", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" }, 1.0);
  tl.fromTo("#ch7-p2", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" }, 3.2);
  tl.fromTo("#ch7-p3", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" }, 5.5);
  tl.fromTo("#ch7-p4", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" }, 7.8);
  tl.fromTo("#ch7-stack", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }, 12.0);
  tl.fromTo("#ch7-lockup", { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.9, ease: "power3.out" }, 19.5);
  `
);

const subs = {
  'ch1-hook': ch1Html,
  'ch2-control-center': ch2Html,
  'ch3-csv-batch': ch3Html,
  'ch4-optimizer': ch4Html,
  'ch5-tracking': ch5Html,
  'ch6-driver-hud': ch6Html,
  'ch7-outro': ch7Html,
};

for (const [id, content] of Object.entries(subs)) {
  fs.writeFileSync(path.join(SUB_DIR, `${id}.html`), content, 'utf8');
}
console.log('Generated 7 sub-compositions in', SUB_DIR);

// ---------------------------------------------------------------------------
// Root composition/index.html
// ---------------------------------------------------------------------------
const totalDur = voiceTimings.totalDuration;

// Build music ducking automation from voice-timings.json:
// 0.24 intro/transitions/outro, ramping over 0.4s to 0.14 during speech
const volPoints = [{ t: 0, v: 0.24 }];
for (const ch of voiceTimings.chapters) {
  const s = Number(ch.audioStart.toFixed(3));
  const e = Number((ch.audioStart + ch.audioDuration).toFixed(3));
  volPoints.push({ t: Number(Math.max(0, s - 0.4).toFixed(3)), v: 0.24 });
  volPoints.push({ t: s, v: 0.14 });
  volPoints.push({ t: e, v: 0.14 });
  volPoints.push({ t: Number(Math.min(totalDur, e + 0.5).toFixed(3)), v: 0.24 });
}
volPoints.push({ t: Number((totalDur - 3.0).toFixed(3)), v: 0.24 });
volPoints.push({ t: totalDur, v: 0 });
const musicAutomation = JSON.stringify({
  version: 1,
  lanes: [{ target: 'volume', points: volPoints }],
});

const sfxCues = [
  { id: 'sfx-ch1-open', file: 'impactSoft_medium_001.ogg', start: 0.1 },
  { id: 'sfx-ch1-untangle', file: 'bong_001.ogg', start: 11.5 },
  { id: 'sfx-ch2-enter', file: 'switch_004.ogg', start: 25.0 },
  { id: 'sfx-ch3-click', file: 'click_002.ogg', start: 69.2 },
  { id: 'sfx-ch3-batch', file: 'select_008.ogg', start: 82.0 },
  { id: 'sfx-ch4-enter', file: 'impactSoft_medium_001.ogg', start: 105.0 },
  { id: 'sfx-ch4-2opt', file: 'bong_001.ogg', start: 121.0 },
  { id: 'sfx-ch4-dispatch', file: 'click_002.ogg', start: 140.8 },
  { id: 'sfx-ch5-enter', file: 'switch_004.ogg', start: 165.0 },
  { id: 'sfx-ch6-enter', file: 'switch_004.ogg', start: 210.0 },
  { id: 'sfx-ch6-check', file: 'select_008.ogg', start: 222.0 },
  { id: 'sfx-ch6-pod', file: 'impactBell_heavy_000.ogg', start: 251.5 },
  { id: 'sfx-ch7-enter', file: 'impactSoft_medium_001.ogg', start: 270.0 },
  { id: 'sfx-ch7-lockup', file: 'impactBell_heavy_000.ogg', start: 289.5 },
];

const chapterMounts = voiceTimings.chapters
  .map(
    (ch) =>
      `      <div id="${ch.id}" class="clip" data-composition-id="${ch.id}" data-composition-src="compositions/${ch.id}.html" data-start="${ch.start}" data-duration="${ch.duration}" data-track-index="1" data-track-kind="graphics" data-width="1920" data-height="1080"></div>`
  )
  .join('\n');

const voMounts = voiceTimings.chapters
  .map((ch) => {
    const safeDur = Math.floor(ch.audioDuration * 1000) / 1000;
    return `      <audio id="vo-${ch.id}" src="assets/audio/${ch.file}" data-start="${ch.audioStart}" data-duration="${safeDur}" data-volume="1" data-track-index="2"></audio>`;
  })
  .join('\n');

const sfxMounts = sfxCues
  .map((cue) => {
    const probed = sfxManifest[cue.file];
    if (!probed) throw new Error(`Missing SFX in manifest: ${cue.file}`);
    const safeDur = Math.floor(probed * 1000) / 1000;
    return `      <audio id="${cue.id}" src="assets/sfx/${cue.file}" data-start="${cue.start}" data-duration="${safeDur}" data-volume="0.65" data-track-index="4"></audio>`;
  })
  .join('\n');

const indexHtml = `<!doctype html>
<html lang="en" data-resolution="landscape">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body {
        margin: 0;
        width: 1920px;
        height: 1080px;
        overflow: hidden;
        background: #090D14;
      }
      #root {
        position: relative;
        width: 1920px;
        height: 1080px;
        overflow: hidden;
        background: #090D14;
      }
      .clip {
        position: absolute;
        inset: 0;
        width: 1920px;
        height: 1080px;
      }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${totalDur}" data-width="1920" data-height="1080" data-fps="30">
${chapterMounts}
${voMounts}
      <audio id="music-bed" src="assets/music/music-bed-305s.mp3" data-start="0" data-duration="${totalDur}" data-volume="1" data-fade-in="1.0" data-fade-out="3.0" data-track-index="3" data-automation='${musicAutomation}'></audio>
${sfxMounts}
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`;

fs.writeFileSync(path.join(COMP_DIR, 'index.html'), indexHtml, 'utf8');
console.log('Generated root composition/index.html in', COMP_DIR);
