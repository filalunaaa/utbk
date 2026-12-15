# Welcome Quote Section — Design Spec

**Date:** 2026-12-15  
**Status:** Approved for implementation

## Goal
Add the existing motivational quote artwork beneath the sample-question preview in the welcome screen, without changing the login or question-preview behavior.

## Approved content
“Masa depan dibentuk oleh apa yang kamu lakukan hari ini, bukan besok.”  
— Mahatma Gandhi

The existing artwork in `gemini-svg.svg` is the source of truth. Publish the same SVG at `assets/quotes.svg` so the current Worker static-asset route can serve it from the frontend commit.

## Layout and responsive behavior
- Insert the quote section as the final child of `#welcome .wl-main`, immediately after `.wl-playground`.
- On desktop and tablet, show the SVG at its natural aspect ratio, capped at 720px wide. The section spans the full `.wl-main` grid width and is centered beneath the preview.
- At viewport widths up to 680px, hide the scaled SVG and show an HTML text fallback. Keep the copy readable at 16–20px, emphasize “hari ini” in the existing blue accent, and show the attribution below it.
- Keep the section unboxed: no card, gradient, shadow, or extra decorative panel. Reuse the SVG's existing palette and the welcome page's restrained visual language.

## Constraints
- Scope is limited to `index.html`, `css/welcome-pytago-modern-20261215.css`, and the new `assets/quotes.svg` asset.
- Preserve all login, onboarding, preview, and authentication behavior.
- Bump the welcome stylesheet query string to invalidate the old cached CSS.
- Because the Worker fetches static assets from a pinned Git commit, update its frontend source pin only after the frontend commit exists, then deploy and verify the live HTML, CSS, and SVG response.
