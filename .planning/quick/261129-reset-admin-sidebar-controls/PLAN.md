---
status: complete
date: 2026-11-29
title: Reset admin sidebar controls to prior configuration
---

# Quick Task: Reset Admin Sidebar Controls

## Plan
1. Revert `client/src/components/layout/AdminSidebar.tsx` and unit tests to the prior established configuration before commit `8d8f6d0`.
2. Restore rounded-xl row shapes (h-10), solid primary active pills, original stroke definitions, and unsectioned dividers.
3. Validate with Vitest suite and full client build.
