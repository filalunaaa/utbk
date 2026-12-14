# Nalarine Frontend Engineering Rules

## Mandatory design skill

Before planning, editing, reviewing, or refactoring any user-facing frontend (HTML, CSS, UI components, client-side interactions, responsive layouts, or visual assets), read and apply the Nalarine Unslop skill:

- Project adapter: `.agents/skills/unslop/SKILL.md`
- Original skill source: `.agents/skills/unslop-source/skills/unslop/SKILL.md`
- Original references: `.agents/skills/unslop-source/skills/unslop/references/`

The complete upstream `unslop` repository is pinned as a Git submodule. If its directory is missing or empty, initialize it before frontend work:

```bash
git submodule update --init --recursive
```

This is a mandatory workflow for every frontend change, not an optional style suggestion. Read the skill and the relevant references before editing. Do not merely mention the skill in a summary.

## Nalarine-specific guardrails

- Work on one page or one explicitly scoped component at a time. Do not redesign all pages when the request concerns one page.
- Preserve Nalarine's identity, existing logo, product purpose, content, features, and information architecture unless the user explicitly asks to change them.
- The welcome/login page is intentionally mascot-free. Do not reintroduce NARO or substitute another decorative illustration there. Use a real Nalarine question preview as the product visual, and keep the entire welcome background pure white (#FFFFFF).
- Avoid generic AI-generated/SaaS-template aesthetics: no decorative gradients, neon glows, gradient text, glossy blobs, gratuitous shadows, emoji UI labels, arbitrary pill cards, or animation without a functional purpose.
- Keep the visual language restrained and purposeful. Use the current Nalarine design tokens as the source of truth; prefer white and quiet neutral surfaces, deep navy as the primary identity color, and blue only as a purposeful accent. Do not invent a new palette or typography system without first checking the existing design tokens.
- Prefer clear hierarchy, intentional whitespace, aligned typography, and a small number of meaningful containers. Do not nest cards or add decorative wrappers without a usability reason.
- Treat mobile and desktop as separate layout states. Check both; do not simply shrink the desktop layout. Preserve readable type, touch targets, sensible scroll behavior, and full-screen interactions on mobile.
- Do not invent content, product features, claims, or data to make a screen look fuller. Use real Nalarine content and actual product components.
- Preserve existing behavior and compatibility. Keep visual changes separate from backend, authentication, exam logic, and question data unless the user explicitly requests those changes.

## Required workflow for frontend tasks

1. Identify the exact page/component and its actual render path. Inspect related components, styles, design tokens, and existing responsive rules before editing.
2. View the real rendered screen when possible using the connected browser or the project's browser-test tooling. Capture desktop and mobile states where relevant. If visual access is unavailable, state that limitation and do not claim visual verification.
3. Write a concise audit of concrete issues found on the requested scope. Distinguish observed defects from design preferences and avoid speculative redesign.
4. Follow the Unslop skill's audit, product-specific direction, and appropriate implementation passes. Do not blindly copy its examples or force one visual style onto every page.
5. Implement only the requested scope. Reuse existing tokens and components where appropriate; avoid broad CSS overrides and duplicated style systems.
6. Verify the changed screen at relevant breakpoints and check interactions, keyboard/touch behavior, overflow, and console/build errors where tooling allows.
7. Report exactly what changed, what was tested, and what remains unverified. Never claim a commit, deployment, browser test, or visual result unless it actually happened.

## Page-by-page review rule

When the user asks for an opinion or redesign of a page, evaluate only that page first. Do not modify other pages or roll the recommendation into a site-wide redesign without an explicit request.
