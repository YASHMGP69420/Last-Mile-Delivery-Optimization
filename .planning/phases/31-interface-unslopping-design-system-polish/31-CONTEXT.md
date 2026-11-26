# Phase 31: Interface Unslopping & Design System Polish - Context

**Gathered:** 2026-11-26
**Status:** Ready for planning
**Methodology:** `unslop` 9-pass framework by Damir Sokolovsky (@heydamir)

<domain>
## Phase Boundary

Phase 31 applies the 9-pass `unslop` design system discipline to eliminate generic AI aesthetic tells across SmartRoute's flagship administrative and dispatch experience:
- Admin Shell: `AdminHeader.tsx`, `AdminSidebar.tsx`
- Operations Control Center: `AdminControlCenterPage.tsx`
- Command & Fleet Modules: `OperationsCommandStrip.tsx`, `ConsignmentPipelineCard.tsx`, `HubTerminalCard.tsx`, `RecentActivityStream.tsx`, `LiveDriverFleetBoard.tsx`

All changes preserve 100% of underlying operational logic, real-time WebSocket bindings, state synchronization, test suites, and role-based permissions while delivering an exact, calm, and industrial interface.
</domain>

<direction>
## Established Direction

- **Product:** Urban last-mile delivery and multi-depot fleet dispatch console for distribution hubs.
- **Character:** Industrial, calm, exact, tactile.
- **World:** Fleet dispatch room at dawn — manifest clipboards, tarmac lighting, weighbridge displays, instrument telemetry.
- **Moments:**
  1. The live routing vector on the depot canvas showing turn-by-turn waypoint progression.
  2. The instant status transition when an unassigned consignment locks into an active vehicle manifest.
- **Signature:** Crisp emerald route vector line (`#059669`) with tabular coordinates and high-density telemetry timestamps.
</direction>

<decisions>
## Implementation Decisions

### Pass 1: Spacing & Rhythm
- **D-01: 4px Rhythm Normalization**: Eliminate arbitrary margins and padding values (`p-5`, `gap-5`, `text-[11px]`). Align container padding and component spacing to the standardized 4px grid (`p-4` / 16px, `p-6` / 24px, `gap-4` / 16px). Standardize sidebar row heights to 36px. — **Reversibility:** reversible

### Pass 2: Color Palette Consolidation
- **D-02: Single Neutral Ramp & Accent Discipline**: Eliminate scattered multi-color accents (amber, slate, emerald, purple, indigo mixed in small status cards). Standardize on a single graphite neutral ramp (`slate-900`, `slate-800`, `slate-700`, `slate-400`, `slate-200`) and one single brand accent (`#059669` emerald). Limit semantic indicators (amber, red) strictly to critical error alerts and urgent unassigned warnings. — **Reversibility:** reversible
- **D-03: Solid Brand Wordmark**: Remove split-color gradient text in `AdminHeader` (`Smart<span className="text-primary font-bold">Route</span>`). Render brand typography in unified high-contrast solid text with a refined mono environment/hub indicator. — **Reversibility:** reversible

### Pass 3: Icons & Visual Tokens
- **D-04: Uniform Icon Stroke & Box**: Replace inconsistent Lucide strokes (`stroke-[2.2]`, `stroke-[2]`) with a uniform `strokeWidth={1.5}` across all header, sidebar, and card icons. Normalize icon bounding boxes to 16px (`w-4 h-4`) or 18px (`w-[18px] h-[18px]`). Remove all decorative non-functional emojis. — **Reversibility:** reversible

### Pass 4 & 5: Copywriting & Typography
- **D-05: Sentence Case Microcopy**: Replace uppercase tracked labels (`uppercase tracking-wider text-[11px]`, `font-mono uppercase`) with clean, sentence-case logistical labels (`Consignments today`, `Active dispatches`, `Fleet capacity`). Remove trailing punctuation from headings and metric labels. — **Reversibility:** reversible
- **D-06: Weight Restraint & Tabular Numbers**: Restrain heading weights from heavy bold (700/800) to medium (500) and semibold (600). Enforce `tabular-nums` and monospace font metrics (`font-mono`) on all numerical counters, lat/lng coordinates, timestamps, and fuel/distance statistics to prevent numerical jitter. — **Reversibility:** reversible

### Pass 6 & 7: Layout Hierarchy & Nested Radius Math
- **D-07: Nested Radius Mathematics**: Correct nested border-radius distortion across all cards and child buttons using the exact formula $R_{\text{inner}} = R_{\text{outer}} - \text{padding}$. Ensure card borders use subtle single-opacity borders (`border-slate-800/80`) without artificial neon glow lines. — **Reversibility:** reversible

### Pass 8 & 9: Visual Grounding & Motion
- **D-08: Calm Tactile States & Looping Motion Removal**: Remove artificial looping animations (`animate-pulse`, `animate-ping`) from idle status tags. Restrain transitions to hardware-accelerated transforms and opacities with 120ms linear easing for tactile, grounded click and hover feedback. — **Reversibility:** reversible

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing:**
- `.agents/skills/unslop/SKILL.md`: 9-pass unslopping methodology by Damir Sokolovsky
- `.agents/skills/unslop/references/signs.md`: Slop signs vs. unslopped remedies
- `.agents/skills/unslop/references/tokens.md`: Exact spacing, neutral, and typographic scales
</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets & Core Files
- `client/src/components/layout/AdminHeader.tsx`: Admin top header and brand dock
- `client/src/components/layout/AdminSidebar.tsx`: Admin navigation sidebar
- `client/src/pages/admin/AdminControlCenterPage.tsx`: Operations Control Center orchestrator
- `client/src/components/dashboard/OperationsCommandStrip.tsx`: Top 4 operational KPI cards
- `client/src/components/dashboard/ConsignmentPipelineCard.tsx`: Consignment funnel card
- `client/src/components/dashboard/HubTerminalCard.tsx`: Hub terminal summary card
- `client/src/components/dashboard/RecentActivityStream.tsx`: Audit activity stream
- `client/src/components/dashboard/LiveDriverFleetBoard.tsx`: Real-time driver fleet table
</code_context>
