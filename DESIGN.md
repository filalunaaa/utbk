---
version: alpha
name: "Pytago"
description: "Platform latihan UTBK dengan identitas akademik deep navy, navigasi terstruktur, dan antarmuka yang tenang."
colors:
  primary: "#0A2C6E"
  accent: "#166FFB"
  background: "#F5F7FA"
  surface: "#FFFFFF"
  text: "#17263D"
  muted: "#64748B"
  border: "#DCE3EC"
  success: "#16A34A"
  danger: "#E11D48"
typography:
  sans:
    fontFamily: '"Plus Jakarta Sans", Inter, system-ui, sans-serif'
  mono:
    fontFamily: 'ui-monospace, SFMono-Regular, Consolas, monospace'
rounded:
  DEFAULT: "12px"
  control: "8px"
  compact: "9px"
spacing:
  content-max: "1280px"
  sidebar-width: "252px"
components:
  button:
    radius: "8px"
    shadow: "none"
  card:
    radius: "12px"
    border: "1px solid #DCE3EC"
    shadow: "none"
  navigation:
    active-background: "#EAF0F8"
    active-foreground: "#0A2C6E"
---

# Pytago Design System

## Overview

### Creative North Star

Pytago should feel like a well-edited academic workspace: a quiet study room with a clear desk, printed assessment sheets, navy ink, and restrained blue annotation. The interface is a learning instrument, not a futuristic AI dashboard.

### Product context and register

- **Audience and primary job:** Indonesian UTBK learners use Pytago to practice, take tryouts, review results, and monitor learning progress.
- **Target market(s) and evidence:** Indonesian-language UTBK platform; interface copy and assessment categories are in Bahasa Indonesia.
- **Locale(s) and language policy:** Indonesian UI; use Indonesian labels and local date/number formatting already owned by the application.
- **Usage scene:** Desktop for study and analysis; mobile for short practice sessions and checking progress.
- **Register:** Product UI, with restrained academic brand expression.
- **Memorable signature:** Deep navy surfaces paired with a small, precise bright-blue accent; the dashboard uses an asymmetrical two-column editorial grid rather than a wall of equal cards.
- **Restraint:** White/soft-neutral surfaces, thin borders, low visual noise, and state changes communicated through solid color and border changes.
- **Anti-references:** Generic AI SaaS gradients, neon/cyan glows, glassmorphism, floating glowing blobs, oversized pill controls, and repetitive card grids.
- **Token ownership/runtime mapping:** This file documents the approved visual tokens; runtime mapping is implemented in the appended Pytago section of `css/style.css`. The root CSS custom properties are the runtime source for semantic colors and layout dimensions. Keep these values synchronized.

## Colors

The core brand navy is `#0A2C6E`. Use it for primary actions, selected navigation, headings with strong emphasis, and the dashboard's single dominant hero surface. Bright blue `#166FFB` is an interaction accent for keyboard focus and limited emphasis only; it must not become a large background. Neutral surfaces use `#F5F7FA` and `#FFFFFF`; borders use `#DCE3EC`. Success and error colors retain their semantic meanings.

## Typography

Use Plus Jakarta Sans for the existing UI to avoid unnecessary font-loading changes. Use weight and scale, not decorative display treatments, to create hierarchy. Dense statistics and timers should remain tabular/legible; mathematical content must preserve MathJax sizing and line-height.

## Layout

At desktop widths (900px and above), use a fixed 252px sidebar and a fluid content region capped at 1280px. The dashboard is an asymmetric two-column grid: the main study action and progress chart occupy the wider column; summary metrics and quick actions occupy the narrower column. At tablet and mobile widths, collapse to one content column and retain the existing bottom navigation. The assessment route remains a focused, distraction-minimized workspace.

## Elevation & Depth

Use borders and tonal contrast to define surfaces. Static cards and routine controls have no shadow. No glow, blurred backdrop, luminous gradient, or glass effect. Dialog dimming remains functional rather than decorative.

## Shapes

Use 12px radius for major content surfaces, 8–9px for controls and compact rows. Avoid universal pill shapes; reserve fully rounded shapes for avatars, progress tracks, or existing semantic chips where their shape communicates selection.

## Components

### Foundational visual states

- **Default:** white or neutral surface with a thin cool-gray border.
- **Hover:** subtle solid surface tint or border-color change only; no glow, lift, or scale.
- **Focus-visible:** 2px bright-blue outline with a 3px offset; no box-shadow.
- **Active/pressed:** no transform; use a darker solid fill.
- **Selected:** navy fill for high-priority selection or pale navy tint for navigation.
- **Disabled:** preserve readable contrast and a clear non-interactive cursor.
- **Busy:** retain control dimensions and use existing status text.
- **Success/warning/error:** retain semantic colors, not brand-blue substitutions.

### Buttons and actions

Primary actions use solid navy with white text. Secondary actions use a pale neutral-blue fill and thin border. Destructive actions retain red semantic styling. No gradients or glow.

### Navigation and data display

Desktop uses a fixed left sidebar; mobile keeps the existing bottom navigation. Active navigation is identified by pale navy fill and a narrow navy edge. Statistics use compact typographic hierarchy; tables and long lists retain existing application semantics.

### Forms and overlays

Inputs use thin neutral borders and a clear bright-blue focus outline. Existing dialogs and overlays retain their current behavior. Do not replace application flows as part of visual-only changes.

### Iconography

Keep the existing inline SVG icon set and its stroke geometry. Icons support labels rather than replacing them.

### Motion

Use short color/border transitions only. No floating decoration, hover lift, glow, or ambient animation in routine application interactions. Respect `prefers-reduced-motion`.

### Content and data visualization

Keep Indonesian UI language. Data visualization should use a restrained navy-led palette with semantic success/error colors and readable text alternatives.

## Do's and Don'ts

- **Do:** Use deep navy as the stable brand anchor and bright blue as a small interaction accent.
- **Do:** Let the dashboard's two-column information hierarchy reflect task importance.
- **Don't:** Put a luminous background, gradient, or glow behind routine interactions.
- **Don't:** turn every content block into an identically shaped floating card.
