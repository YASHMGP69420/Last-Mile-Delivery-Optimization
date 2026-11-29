---
status: complete
date: 2026-11-29
title: Remove unnecessary Hub Rasulgarh pills and citations on frontend
---

# Quick Task Summary: Remove Unnecessary Hub Rasulgarh Pills and Citations on Frontend

## Actions Taken
- Removed `Hub: BBI-Rasulgarh` pill badge, terminal subtitle, and footer citation from `LoginPage.tsx`.
- Updated `LoginPageUnslop.test.tsx` assertions to match the clean terminal header.
- Replaced hardcoded `Central Hub: Rasulgarh` with `Staging Dispatch` in `BatchComposerPanel.tsx`.
- Replaced `Rasulgarh Dispatch Matrix` with `Live Dispatch Matrix` in `ManifestTable.tsx`.
- Cleaned up `HubTerminalCard.tsx` title to `Central Dispatch Terminal`.
- Cleaned up `DriverCockpitPage.tsx` hydration and depot return strings.
- Updated admin page subtitles across `BatchesPage`, `DeliveriesPage`, `AdminControlCenterPage`, `AnalyticsPage`, `RoutePlannerPage`, and `TrackingPage` to remove hardcoded hub names.
- Updated input placeholders in `FleetsPage`, `TrackingPage`, `BatchesPage`, and `ShiftTelemetryModal`.
- Kept strictly necessary references (dynamic hub model tests, googleMaps coordinates, and mock analytics zone stats).
- Validated with Vitest tests and full client build (`tsc && vite build`).
