# Quick Task: Standardize Dark/Light Mode Toggle with Driver Handheld Switch

Standardize all theme toggles across the project by replacing any other toggle style (e.g. 3-way segmented buttons, icon-only) with the sleek pill switch toggle used in the driver handheld cockpit.

## Proposed Changes

1. **`client/src/components/common/ThemeToggle.tsx`:**
   - Standardize `ThemeToggle` to use the driver handheld switch design as the primary and universal toggle.
   - Support `showLabel?: boolean` (defaults to `true`).
   - Retain backward-compatible props while making the switch toggle the standard across all usages.
2. **`client/src/components/common/__tests__/ThemeToggle.test.tsx`:**
   - Add unit test to verify switch toggle role, label toggle, and theme switching.
3. **Verify:**
   - Run client build (`tsc && vite build`) and unit tests.
