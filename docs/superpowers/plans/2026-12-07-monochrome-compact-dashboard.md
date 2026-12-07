# Monochrome Compact Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle VESSEL-CMD as the approved compact monochrome two-column dashboard without breaking existing AIS, copy, UTC, or cable features.

**Architecture:** Keep the existing dependency-free single-file `index.html`. Refactor only presentation markup/styles and minimally extend rendering for safely available vessel particulars; preserve the Open Waters request, cable geometry logic, and current browser behavior. Add a lightweight Node built-in smoke test with no third-party dependencies.

**Tech Stack:** HTML, CSS, vanilla JavaScript, Node.js built-in test runner.

**Spec:** `docs/superpowers/specs/2026-12-07-monochrome-compact-dashboard-design.md`

## Global Constraints

- Keep the app browser-only and dependency-free.
- Preserve the exact primary line: `Vessel Name | MMSI | Latitude <value> | Longitude <value> |`.
- Preserve MMSI validation, Open Waters API behavior, UTC timestamps, report age, copy position, copy CSV, cable calculations, raw API response, external links, and safety disclaimers.
- Never fabricate vessel particulars, ownership, or TELEX values; mark missing data as unavailable.
- Do not merge or publish to `main`.

## Review Focus

- Missing or partial AIS geometry: primary line must remain safe and readable without valid coordinates.
- Missing nested particulars: optional fields must render as unavailable, without throwing.
- Narrow screens: two-column desktop layout must collapse without horizontal overflow.
- Slow or failed cable GeoJSON fetch: existing error state and retry behavior must remain.
- Copy actions before and after a lookup: empty-state and populated copy strings must remain valid.

---

### Task 1: Add regression smoke tests for existing behavior and approved structure

**Files:**
- Create: `tests/dashboard-smoke.test.mjs`
- Modify: `index.html` only in later tasks

**Interfaces:**
- Tests read the root `index.html` and assert stable user-facing structure and required integration hooks.
- Run with `node --test`; no package install or third-party test framework.

- [ ] **Step 1: Write failing tests** for the primary line format/IDs, search controls, UTC/copy controls, cable panel, reference links, and responsive layout marker.
- [ ] **Step 2: Run `node --test`** and confirm the new layout-specific assertions fail against the current design while preservation assertions identify existing features.
- [ ] **Step 3: Keep tests focused on observable HTML/CSS/JS hooks**, not incidental implementation details.
- [ ] **Step 4: Run `node --test`** after subsequent implementation tasks and confirm all assertions pass.

### Task 2: Implement monochrome compact two-column presentation

**Files:**
- Modify: `index.html`

**Interfaces:**
- Keep all existing element IDs consumed by JavaScript unless a replacement is updated consistently.
- Keep `render(feature, raw, requestedMmsi)`, `search()`, `showNearestCables(lat, lon)`, and copy handlers behavior-compatible.

- [ ] **Step 1: Update the CSS design tokens** to the approved charcoal/slate/off-white/gray palette and neutral control styles.
- [ ] **Step 2: Recompose the results area** into compact desktop columns for identity/ownership/particulars/communication and AIS/cables/reference data, retaining mobile single-column behavior.
- [ ] **Step 3: Promote the exact copy-ready position string** into the prominent primary result area while retaining both existing copy buttons and their IDs.
- [ ] **Step 4: Add optional detail rows only for data actually supplied by the API**; show an explicit unavailable state for missing data, and never synthesize TELEX or ownership records.
- [ ] **Step 5: Preserve all existing reference URLs, raw response disclosure, API messages, and cable safety/data-source disclaimers.**

### Task 3: Verify behavior and prepare review branch

**Files:**
- Modify: `index.html`
- Test: `tests/dashboard-smoke.test.mjs`

- [ ] **Step 1: Run `node --test`** and require zero failures.
- [ ] **Step 2: Run an HTML/JavaScript syntax check** with available local tooling; if no validator is installed, use Node parsing checks and report that limitation.
- [ ] **Step 3: Inspect the complete diff** to confirm the AIS and cable calculation algorithms, endpoint, URLs, and disclaimers were not unintentionally removed.
- [ ] **Step 4: Perform browser smoke checks** for a successful lookup, invalid MMSI, failed API request, copy actions, cable loading/error state, and narrow viewport.
- [ ] **Step 5: Create a draft pull request** from `feature/monochrome-compact-dashboard` to `main`; do not merge it.
- [ ] **Step 6: Present the PR and a concise change/test summary** for the user's review.

