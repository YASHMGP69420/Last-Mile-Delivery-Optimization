# Phase 32: Research — Mobile UI Overhaul for Admin & Fleet Operations

## 1. Ergonomics & Viewport Analysis (360px – 430px)
- **Thumb Zone:** Primary navigation on mobile phones is operated with one hand (usually thumb). Bottom docks provide natural thumb reachability without requiring upward reaching or awkward edge swipes.
- **Occlusion Elimination:** Desktop sidebars with hover or tap expansion should NEVER be rendered on screens `< 768px`. Standardizing on `hidden md:block` for `AdminSidebar` and providing `AdminMobileBottomBar` for `< md` completely frees 60px–240px of screen space.
- **Visual Rhythm:** Spacing on mobile should adhere to a strict 4px / 8px grid (`p-3`, `gap-2`, `space-y-3`) rather than desktop `p-6` / `space-y-6`, allowing users to view critical dispatch metrics above the fold.

## 2. Table-to-Card Responsive Transformation Pattern
- Desktop tables with 6+ columns (Order #, Customer, Zone, Priority, Status, Weight, Actions) cannot fit in 360px without severe truncation or horizontal scrolling.
- **Pattern:**
  - On desktop (`md:` and above), retain the dense `ManifestTable` and `BatchList`.
  - On mobile (`< md`), automatically render responsive card items (`ManifestMobileCard`, `BatchMobileCard`):
    - Top row: Order # / Batch Code + Status badge.
    - Middle row: Recipient name, street address, and zone.
    - Bottom row: Priority pill, weight, time window, and quick action (Inspect / Select).
  - This pattern eliminates horizontal scrolling while keeping 100% of data accessible.

## 3. Filter Consolidation (Popover Sheet vs Multi-Row Wrap)
- Currently, `DeliveriesPage` and `BatchesPage` render Search + 3 select dropdowns + reload in a flex-wrap container that wraps into 4 messy lines.
- **Solution:** A compact search bar with a "Filters" toggle button displaying an active filter badge count (e.g. `Filters (2)`). Tapping opens a sleek slide-up bottom sheet or popover for choosing Zone, Priority, and Status.

## 4. Snappy Performance & Hardware Acceleration
- Use CSS transform and opacity for transitions (`translate3d`, `will-change: transform`).
- Avoid heavy JavaScript layout calculations during scroll or tap.
- Use `overscroll-behavior: contain` and `touch-action: pan-y` for smooth mobile scrolling.
