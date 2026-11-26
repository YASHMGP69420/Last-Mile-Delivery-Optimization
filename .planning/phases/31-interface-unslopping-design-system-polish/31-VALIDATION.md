---
phase: "31"
slug: "interface-unslopping-design-system-polish"
status: draft
nyquist_compliant: true
wave_0_complete: false
created: "2026-11-26"
---

# Phase 31 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest v5.1.0 (with JSDOM and Testing Library) |
| **Config file** | `client/vitest.config.ts` |
| **Quick run command** | `npm --prefix client run test:unit` |
| **Full suite command** | `npm --prefix client run test:unit && npm --prefix client run build` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run targeted unit test
- **After every plan wave:** Run `npm --prefix client run test:unit`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 20 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Unslopped Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|--------------------|-----------|-------------------|-------------|--------|
| 31-01-01 | 01 | 1 | UNSLOP-01 | — | AdminHeader renders unified brand wordmark, strokeWidth 1.5, sentence-case microcopy, and concentric radius math | unit / render | `npm --prefix client run test:unit -- src/components/layout/__tests__/AdminHeader.test.tsx` | ❌ W0 | ⬜ pending |
| 31-01-02 | 01 | 1 | UNSLOP-02 | — | AdminSidebar maintains 36px item density, strokeWidth 1.5, emerald active highlight, and all hover/focus test contracts | unit / render | `npm --prefix client run test:unit -- src/components/layout/__tests__/AdminSidebar.test.tsx` | ✅ exists | ⬜ pending |
| 31-02-01 | 02 | 2 | UNSLOP-03 | — | OperationsCommandStrip standardizes 4 KPI cards to 16px padding, 6px inner radius, tabular numbers, and sentence-case labels | unit / render | `npm --prefix client run test:unit -- src/components/dashboard/__tests__/OperationsCommandStrip.test.tsx` | ❌ W0 | ⬜ pending |
| 31-02-02 | 02 | 2 | UNSLOP-04 | — | Dashboard cards eliminate idle pulse loops, align typography weights, and equalize 12-column grid hierarchy | unit / build | `npm --prefix client run test:unit && npm --prefix client run build` | ✅ exists | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `client/src/components/layout/__tests__/AdminHeader.test.tsx` — covers UNSLOP-01
- [ ] `client/src/components/dashboard/__tests__/OperationsCommandStrip.test.tsx` — covers UNSLOP-03
