# Phase 32: Mobile & Handheld Device UI Overhaul for Admin & Fleet Manager — Context

## Objective
Overhaul and streamline the mobile and handheld device user interface for Admin and Fleet Manager roles across SmartRoute. Eliminate cluttered desktop-first constraints, cramped 60px sidebar occlusion, and wide overflowing tables on phone viewports in favor of an intuitive, thumb-friendly, snappy mobile architecture.

## Core Problem Areas on Handheld Devices
1. **Desktop Left Dock Occlusion (`AdminSidebar.tsx` & `AdminLayout.tsx`):**
   - The desktop 60px sidebar is permanently fixed on mobile screens, eating up ~20% of a 360px-390px viewport.
   - When tapped or focused, it expands to 240px (`w-60`), obscuring nearly the entire screen.
   - `AdminLayout` applies `p-3 lg:p-4 gap-3 lg:gap-4`, further compressing the main content area down to ~280px.
2. **Top Header Wrapping (`AdminHeader.tsx`):**
   - Brand logo, role badges, demo badge, alerts button, theme toggle, and operator name crowd the top bar, wrapping onto multiple rows and pushing primary dashboard operations out of view.
3. **Control Center / Dashboard Overload (`AdminControlCenterPage.tsx`):**
   - 4 Top KPI cards stack with large gaps.
   - Heavy desktop cards (`ConsignmentPipelineCard`, `HubTerminalCard`, `RecentActivityStream`, `LiveDriverFleetBoard`) render as a relentless, repetitive vertical scroll.
4. **Table & Filter Clutter (`DeliveriesPage.tsx`, `BatchesPage.tsx`, etc.):**
   - Filter rows (Search input, Zone dropdown, Priority dropdown, Status buttons, Reload) wrap into 4-5 cluttered lines before data even appears.
   - Desktop data tables cause horizontal scroll issues, hard-to-tap checkbox targets, and clipped columns on touchscreens.

## Target Architecture & Design Principles (Agreed & Locked)
1. **Bottom Navigation Dock (`AdminMobileBottomBar.tsx`):**
   - Persistent bottom dock on mobile screens (`< md`) with 5 key actions:
     1. `Control Center` (`/admin/control-center`)
     2. `Batches` (`/admin/batches`)
     3. `Deliveries` (`/admin/deliveries`)
     4. `Live Tracking` (`/admin/tracking`)
     5. `More` (Triggers bottom sheet for `Analytics`, `Fleets`, `Drivers`, `Alerts`, `User Management`, `Audit Logs`, Theme Switch, and Sign Out)
   - Styled with backdrop blur, safe-area bottom padding (`pb-safe`), and thumb-friendly active indicator pills.
   - Desktop vertical dock (`AdminSidebar.tsx`) is hidden on screens `< md` (`hidden md:block`), completely reclaiming screen width.

2. **Adaptive Touch Cards for Tables (`ManifestMobileCard.tsx` & `BatchMobileCard.tsx`):**
   - On screens `< md`, render lightweight, high-density touch cards instead of wide, overflowing desktop data tables.
   - Cards display Order # / Batch code, Status pill, Priority, Recipient name, Address, and quick tap-to-inspect / select actions.
   - Retain full multi-column data tables on desktop (`md:` and above).
   - Single-line search with an expandable "Filters" bottom sheet to replace the 4-line wrapping filter bar.

3. **Segmented Mobile Dashboard Structure:**
   - Top 2x2 dense KPI metric grid (`OperationsCommandStrip`).
   - Clean mobile segmented pill toggle (`Pipeline & Hubs` vs `Activity & Fleet`) cutting mobile vertical scroll length by over 60%.
   - Thumb-accessible quick actions for dispatch operations.

4. **Complete Coverage Across All 11 Admin & Fleet Pages:**
   - **Operations & Navigation Shell:** `AdminLayout`, `AdminSidebar`, `AdminHeader`, `AdminMobileBottomBar`, `AdminMobileDrawer` (applies to all 11 pages).
   - **Operations Control Center:** `AdminControlCenterPage` (2x2 KPI grid, segmented cards).
   - **Analytics & Fleet Performance:** `AnalyticsPage` (compact mobile KPI metrics, responsive charts).
   - **Deliveries Manifest:** `DeliveriesPage` (touch cards, single-line search + filter sheet, bottom sheet inspection).
   - **Dispatch Batches:** `BatchesPage` (touch batch cards, thumb auto-assign & push triggers).
   - **Route Optimizer:** `RoutePlannerPage` (collapsible route sheet & map view).
   - **Fleet Vehicles:** `FleetsPage` (vehicle touch cards, fuel/battery meters, bottom sheet add/edit).
   - **Drivers Roster:** `DriversPage` (driver cards, license info, click-to-call, bottom sheet add/edit).
   - **Live Telemetry & Tracking:** `TrackingPage` (full-screen mobile map, bottom slide-up telemetry sheet).
   - **Alerts & Incidents:** `SystemNotificationsPage` (mobile alert card feed with quick resolve).
   - **Super Admin Management:** `UserManagementPage` & `AuditLogsPage` (clean touch cards, chronological audit feed).
