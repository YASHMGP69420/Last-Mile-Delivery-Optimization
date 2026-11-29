---
status: complete
date: 2026-11-29
title: Remove unnecessary Hub Rasulgarh pills and citations on frontend
---

# Quick Task: Remove Unnecessary Hub Rasulgarh Pills and Citations on Frontend

## Plan
1. Audit all occurrences of "Rasulgarh" across client components, pages, badges, and headers.
2. Remove static "Hub: BBI-Rasulgarh" pill and citations from LoginPage, BatchComposerPanel, ManifestTable, HubTerminalCard, and driver pages.
3. Clean up admin page subtitles that hardcode "Rasulgarh Urban Logistics Hub".
4. Retain only necessary domain references (dynamic fleet hub tests, coordinates in googleMaps.ts, and analytics zone breakdown data).
5. Verify test suites and client production build.
