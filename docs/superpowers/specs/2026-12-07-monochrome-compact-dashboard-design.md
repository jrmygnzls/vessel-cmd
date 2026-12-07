# VESSEL-CMD Monochrome Compact Dashboard Design

**Status:** Approved by the user on 2026-12-07  
**Repository:** `jrmygnzls/vessel-cmd`  
**Target:** Existing browser-only `index.html`

## Goal

Restyle the existing VESSEL-CMD dashboard into the approved compact, monochrome two-column layout while preserving the current browser-based vessel lookup and subsea-cable workflow.

## Approved visual direction

- Monochrome industrial / maritime control-room appearance.
- Deep charcoal page background (`#101214`), slate panels (`#202428`), muted gray borders (`#45494D`), off-white primary text (`#F2F2F2`), gray secondary text (`#92989D`).
- Neutral buttons and status treatments; retain clear warning/error distinction without returning to the green theme.
- Compact two-column desktop layout that collapses cleanly on narrow screens.
- Dense but legible typography, restrained spacing, and clear section hierarchy.

## Required primary identification format

The primary result line must retain the exact copy-ready structure:

`Vessel Name | MMSI | Latitude <value> | Longitude <value> |`

The line must appear near the top of the results and remain copyable from the existing quick-access and position-copy controls. Preserve decimal-degree coordinates and the trailing separator.

## Information layout

1. Search input.
2. Primary copy-ready vessel identification line.
3. Two-column identification groups: vessel identity, ownership/management, vessel particulars, and communication details where supported.
4. AIS position and report details, including UTC timestamp, age, source/feed, speed, course, navigation status, and destination when returned by the existing API.
5. Three nearest mapped subsea cables, retaining current calculation and disclaimer.
6. Existing reference links and raw API response/debug details.

## Data integrity constraints

- Preserve the existing Open Waters AIS lookup endpoint and current field mappings.
- Do not invent or infer vessel identity, owner, manager, dimensions, or communication numbers.
- Render unavailable fields as an explicit unavailable/not supplied state.
- Display TELEX only if a real value is present in a source returned by the existing integration; otherwise mark it unverified/not supplied and retain the Inmarsat manual reference link.
- Do not claim that Equasis, IMO GISIS, or Inmarsat is automatically queried.
- Preserve the current subsea cable dataset, distance calculation, planned-route exclusion, and approximation/safety disclaimer.

## Preservation constraints

- Keep the single-file, dependency-free HTML/CSS/JavaScript architecture.
- Preserve MMSI-only 9-digit search validation, API error handling, raw response view, copy position, copy CSV, UTC formatting, report age, and external reference links.
- No new backend, API key, paid service, or framework.
- Do not publish to `main` or merge automatically. Provide a review branch and let the user approve integration.

## Acceptance criteria

- Existing lookup and cable-calculation logic remains intact except for changes required to render the compact layout.
- The exact primary identification format is preserved for successful results and empty state.
- Desktop uses a compact two-column arrangement; mobile uses a single column without horizontal overflow.
- The UI uses the approved monochrome palette consistently.
- Unsupported ownership/particulars/TELEX values are clearly marked unavailable, never fabricated.
- Existing external links and safety disclaimers remain available.
- Static regression checks and browser-level smoke checks are completed before review.
