# Menu Latihan Redesign Implementation Plan

> **For agentic workers:** execute inline with superpowers:executing-plans, using the RED-GREEN verification sequence for each task.

**Goal:** Redesign the existing Latihan setup screen for desktop and mobile without changing session configuration or question-selection behavior.

**Architecture:** Add one page-scoped CSS file loaded after the current stylesheets, and make one semantic HTML improvement by labeling the question-count select. Keep app.js and all session logic unchanged.

**Tech Stack:** Existing HTML, CSS, Fredoka, GitHub repository workflow; no new dependency.

**Spec:** `docs/superpowers/specs/2026-12-18-latihan-menu-design.md`

## Global Constraints
- One page only: `#setup`.
- Preserve all existing behavior, IDs, roles, names, data attributes, question sources and taxonomy.
- Use the existing Pytago tokens and typography; no gradients, neon, glow, mascot, decorative illustration, or global CSS reset.
- Desktop and mobile are separate layout states; keep minimum touch targets at 40–44 px.
- Do not edit `js/app.js`, bank soal data, authentication, or tryout logic.

## Review Focus
- Guest mode has only the built-in question source; source choice remains readable without a folder picker.
- Signed-in users can still select custom folders and use the folder search popover.
- Topic group expand/collapse, per-group select/clear, and subtopic checkboxes remain usable.
- Empty question results still disable the start button and show the existing explanation.
- Dark mode retains readable text, borders, selected states and controls.

---

### Task 1: Redesign the Latihan setup layout

**Files:**
- Create: `css/setup-editorial-20261218.css`
- Modify: `index.html`
- Test: source-level responsive/markup assertions in this task

**Interfaces:**
- Consumes: existing `#setup` structure and IDs used by `app.js`.
- Produces: a page-scoped visual system for the setup screen; no new JavaScript API.

- [x] **Step 1: Write the failing checks** for a visible `pilih-jumlah` label, stylesheet inclusion, desktop two-column summary layout, mobile stacked layout, and preservation of all functional IDs.
- [x] **Step 2: Run the checks against current HTML/CSS** and confirm they fail for the missing label and new layout rules.
- [x] **Step 3: Add the quantity label** and create the scoped setup stylesheet. Source/mapel sit side by side on desktop; topic hierarchy spans the full card; mode/difficulty and question count form a compact settings row; summary is a desktop side panel and a mobile sticky action area.
- [x] **Step 4: Load the stylesheet after the existing CSS** and bump the HTML build marker. Do not change app.js or other pages.
- [x] **Step 5: Re-run source-level checks** for desktop/mobile rules, dark mode, preserved IDs, keyboard focus, and page-scoped selectors.
- [x] **Step 6: Review the diff and commit the task.**

## Completion checks
- All expected controls remain in `index.html`.
- No JavaScript or data files are changed.
- CSS selectors are scoped to `#setup`.
- Responsive rules exist for desktop, tablet/mobile, and narrow phones.
- Report that actual visual verification remains unverified unless a browser screenshot was captured.


## Execution result
- Static regression checks after the final tablet adjustment: 14/14 passed.
- `js/app.js` remained unchanged; all existing functional setup IDs were preserved.
- Browser screenshot/render verification was not available in this run, so the visual result still needs a real desktop and Android preview before production release.
