---
status: complete
date: 2026-11-30
slug: 261130-replace-theme-toggle
---

# Quick Task Summary: Standardize Dark/Light Mode Toggle with Driver Handheld Switch

Replaced all alternative dark/light mode toggle styles (e.g., 3-way segmented buttons, icon buttons) across the project with the sleek pill switch toggle from the driver handheld cockpit.

## Key Changes
- **`client/src/components/common/ThemeToggle.tsx`:** Standardized `ThemeToggle` to exclusively render the pill switch toggle with inner sliding indicator (Sun in light mode, Moon in dark mode) and dynamic Dark/Light status text.
- **Header & Login Alignment:** `AdminHeader.tsx` and `LoginPage.tsx` now universally use the driver handheld switch toggle instead of the legacy 3-way segmented control.
- **Unit Testing:** Added `client/src/components/common/__tests__/ThemeToggle.test.tsx` verifying accessibility switch semantics (`role="switch"`, `aria-checked`), icon states, label rendering, and toggle clicks.
