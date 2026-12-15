# Welcome Quote Section Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the approved Gandhi quote beneath the welcome-page sample-question preview, with a readable mobile fallback.

**Architecture:** Reuse the existing root SVG artwork by publishing an identical copy under `assets/quotes.svg`. Place an accessible responsive section after the preview; use the SVG above 680px and an HTML blockquote at 680px and below. Update the Cloudflare Worker source pin after the frontend commit so its static asset resolver serves the new files.

**Tech Stack:** Static HTML, CSS, SVG, GitHub Contents API, Cloudflare Workers.

**Spec:** `docs/superpowers/specs/2026-12-15-welcome-quote-section.md`

## Global Constraints
- Preserve welcome, login, onboarding, and sample-question behavior.
- Do not redesign or restructure unrelated welcome sections.
- Use the existing colors: navy `#0B2C6F`, blue `#145CC5`, pale blue `#DBEAFE`, muted `#64748B`.
- Keep the quote section unboxed: no card, shadow, gradient, or decorative panel.
- The mobile fallback must remain legible and must not depend on scaling the 720px SVG down to phone width.
- Update the Worker's frontend pin only after the frontend commit exists; preserve all Worker bindings and assets during deployment.

## Review Focus
- Desktop two-column layout: quote must span the full grid width and sit below the preview, not occupy a second-column slot.
- Tablet width: vector must preserve its aspect ratio without cropping.
- Narrow mobile width: HTML fallback must be visible and SVG hidden.
- Accessibility: image alt text and semantic blockquote/cite must communicate the same quotation.
- Cache/deployment: stylesheet query string and Worker frontend pin must point to the newly committed frontend.

---

### Task 1: Add the quote section and asset

**Files:**
- Create: `assets/quotes.svg`
- Modify: `index.html`
- Modify: `css/welcome-pytago-modern-20261215.css`

**Interfaces:**
- The image URL is `/assets/quotes.svg?v=20261215-01`.
- The quote section class is `.wl-quote-section`.
- The mobile HTML fallback class is `.wl-quote-mobile`.

- [ ] **Step 1: Verify the RED condition.** Run the static structural assertions against the current raw GitHub files: required quote section, new asset reference, mobile fallback, and quote CSS rules must be absent. Expected: the first assertion fails with “Quote section is missing from welcome markup”.
- [ ] **Step 2: Copy the existing approved SVG** from `gemini-svg.svg` to `assets/quotes.svg`, preserving its viewBox, wording, attribution, and color values.
- [ ] **Step 3: Add the accessible quote markup** immediately after `.wl-playground` and before the closing `#welcome .wl-main` tag. The SVG image must include the complete quote as alt text; the mobile fallback must contain the same quote and attribution.
- [ ] **Step 4: Append narrowly scoped quote styles** to the end of the welcome stylesheet. Desktop/tablet: full grid span, max-width 720px, centered. At max-width 680px: hide the SVG and display the text fallback at 16–20px, with “hari ini” in `#145CC5`.
- [ ] **Step 5: Bump the welcome stylesheet query string** to `?v=20261215-quotes-section-01`.
- [ ] **Step 6: Run the GREEN structural assertions** against the changed HTML, CSS, and SVG: placement after preview, asset path, mobile fallback, breakpoint rules, and quote wording must all pass.

### Task 2: Point the Worker at the committed frontend

**Files:**
- Modify: `worker/index.js`

**Interfaces:**
- `FRONTEND_COMMIT` must equal the exact SHA of the frontend commit containing `index.html`, CSS, and `assets/quotes.svg`.
- `FRONTEND_BUILD` must be a new unique build label.

- [ ] **Step 1: Update only the two frontend pin constants**; keep route logic and bindings unchanged.
- [ ] **Step 2: Commit the Worker pin change** and use that commit's worker module sources for the Cloudflare upload.
- [ ] **Step 3: Upload a new Worker version while preserving existing bindings and static assets.**
- [ ] **Step 4: Deploy the new Worker version to 100% traffic.**

### Task 3: Verify production

**Files:** No further edits expected.

- [ ] **Step 1: Fetch the live welcome HTML** and confirm it includes the quote section and the new stylesheet cache key.
- [ ] **Step 2: Fetch the live CSS** and confirm the responsive quote rules are present.
- [ ] **Step 3: Fetch `/assets/quotes.svg?v=20261215-01`** and confirm HTTP success, SVG content type, viewBox, and quote text.
- [ ] **Step 4: Check the rendered welcome screen at desktop and mobile widths when browser tooling is available.** If visual browser verification is unavailable, state that limitation and report the exact source/live-response checks completed.
