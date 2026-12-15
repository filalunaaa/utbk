---
version: alpha
name: "Nalarine"
description: "Platform latihan UTBK dengan bahasa visual editorial-akademik: tenang, terstruktur, dan berorientasi pada konten."
colors:
  primary: "#0A2C6E"
  accent: "#145CC5"
  focus: "#8793A5"
  background: "#F4F6F8"
  surface: "#FFFFFF"
  text: "#18283D"
  muted: "#647184"
  border: "#DCE2E9"
  success: "#16734A"
  danger: "#B42335"
typography:
  sans:
    fontFamily: '"IBM Plex Sans", Arial, sans-serif'
  mono:
    fontFamily: '"IBM Plex Mono", "SFMono-Regular", Consolas, monospace'
rounded:
  DEFAULT: "4px"
  control: "4px"
  compact: "2px"
spacing:
  content-max: "1260px"
  sidebar-width: "244px"
components:
  button:
    radius: "4px"
    shadow: "none"
  card:
    radius: "0"
    shadow: "none"
    treatment: "ruled sections or contextual panels; do not wrap every item in a card"
  navigation:
    active-background: "#EEF2F7"
    active-foreground: "#0A2C6E"
    active-indicator: "2px left rule"
---

# Nalarine Design System

## Creative direction

### North Star

Nalarine is an academic workspace for deliberate practice. Its visual language should feel closer to a well-designed assessment paper, a university research portal, or a data notebook than a generic SaaS dashboard. The information itself should create the hierarchy. The interface should not decorate every piece of information as a floating card.

### Product context

- Indonesian UTBK learners use Pytago to study material, practise questions, complete tryouts, review results, and monitor progress.
- The main usage contexts are focused desktop study and short mobile practice/check-ins.
- All product-facing labels remain in Bahasa Indonesia.
- The brand anchor is deep navy. Accent blue is reserved for restrained emphasis; focus treatment uses quiet neutral gray.
- The interface must retain the current information architecture, application behavior, routes, and state ownership.

### Anti-references

- Generic AI-generated SaaS dashboards.
- Repeating grids of identical floating cards.
- Every control rendered as a pill or capsule.
- Icon tiles that repeat regardless of meaning.
- Gradient, neon, glow, glassmorphism, blur, and decorative ambient motion.
- Hover lift, scale, or floating-card shadows.
- Excessive badges, uppercase micro-labels, and ornamental borders.

## Color tokens

| Token | Value | Usage |
|---|---|---|
| Primary | `#0A2C6E` | Main action, active navigation, lead dashboard block |
| Accent | `#145CC5` | Links and restrained interactive emphasis |
| Focus | `#8793A5` | Quiet neutral keyboard-focus indicator |
| Background | `#F4F6F8` | App canvas |
| Surface | `#FFFFFF` | Forms, exam paper, contextual panels |
| Text | `#18283D` | Primary copy |
| Muted | `#647184` | Secondary copy |
| Border | `#DCE2E9` | Rules and field boundaries |
| Success | `#16734A` | Correct/positive state |
| Danger | `#B42335` | Incorrect/destructive state |

Keep the neutral focus indicator restrained. Preserve semantic success, warning, and error colors.

## Typography

Use IBM Plex Sans for interface text and IBM Plex Mono for timers, large score values, and tabular numeric data. Establish hierarchy with size, weight, line length, and whitespace. Do not use heavy display typography or excessive letter spacing for small labels. Keep mathematical content and MathJax line height readable.

## Layout and composition

- Desktop: 244px fixed left navigation and a fluid content column capped at 1260px.
- Mobile: existing bottom navigation remains; all page content collapses to one column.
- Dashboard: asymmetric composition. A single navy lead block, an open three-metric strip, a broad progress chart, and compact quick-action rows.
- Setup: form groups are separated by rules; the session summary is a contextual side panel.
- Quiz: focused exam-paper surface with persistent progress/navigation and an unambiguous answer area.
- Results and statistics: numeric hierarchy, compact metric strips, rules, and readable tables instead of card grids.
- Settings and navigation: simple list rows with subtle dividers.
- Tryout catalogue: package metadata and action hierarchy should be legible without decorative cards.
- Dialogs: restrained square-corner panels with clear title, body, and actions.
- Welcome/login: use the approved tagline “Selalu ada yang menarik untuk dipikirkan.” as the hero headline. Keep the full page background pure white (#FFFFFF), the existing navy-and-blue brand palette, and the page mascot-free. Restrict the welcome palette to navy, one restrained blue accent, white, and neutral grays; do not add coral, yellow, teal, gradients, or multicolor decoration. Give the entry its character through an asymmetric composition, a single purposeful blue underline, and an open mathematical question sheet rather than a floating card. Use the Pytago Axis as the signature: a bold navy section bar joined to a cobalt segment with an angled cut, paired with a single chapter-number marker. Reserve it for major structural boundaries, and keep supporting rules neutral and secondary. Build the main visual from actual dot arrangements, aligned sequence values, and answer choices separated by thin rules. Keep the primary action clear, login quiet in the top bar, and the guest path secondary. On mobile, stack the copy and actions before a simplified question preview. Onboarding remains a separate flow and must not inherit the welcome mascot automatically.

## Shape and elevation

Use 4px control radius and 2–4px compact geometry. Use 0 radius for editorial section rules and large content groupings. Profile avatars and avatar previews are circular across onboarding, settings, dashboard, sidebar, and public profiles. Avoid universal rounded surfaces. Default elevation is none; use a modest shadow only for overlays that must separate from the page.

## Component behavior and states

- Buttons: compact, rectangular, navy primary; white outlined secondary.
- All choice/filter menus use one shared treatment: flat text choices on a quiet baseline, with a navy underline for the selected option. This applies to segmented controls, filter rows, radio/checkbox choice chips, topic selectors, settings choices, and statistics filters. Only the direct option label receives the underline; nested label content stays unboxed. No outlined button boxes or filled capsules. Primary action buttons, calendar cells, and quiz answer choices remain distinct.
- Inputs/select triggers: square corners, thin neutral border, and a restrained neutral focus outline; never use a bright-blue halo.
- Badges: small rectangular status labels; only show when the status adds meaning.
- Navigation: quiet inactive labels and a narrow navy active indicator.
- Hover: subtle surface or border change; never lift, scale, glow, or animate position.
- Focus: visible 1px neutral-gray outline with offset; no glow, neon ring, or colored halo.
- Onboarding: use only illustrations that genuinely support a specific onboarding step. The welcome/login page is intentionally mascot-free. The form itself stays open and unboxed; choices use quiet rectangular rows with a restrained selected state.
- Active/pressed: solid color change without transform.
- Disabled and busy states retain their semantic and dimensional affordances.
- Progress indicators: low-height rectangular tracks.
- Grafik dan gambar diagram di dalam soal menyediakan kontrol pembesaran/perkecilan yang ringkas, persentase zoom, dan reset. Kontrol tetap dapat digunakan dengan keyboard dan layar sentuh; kontrol tidak ikut dicetak.
- Grafik fungsi tidak meminta batas X minimum/maksimum atau Y minimum/maksimum saat dibuat maupun diedit. Jendela koordinat awal dihitung otomatis; kurva dihitung ulang pada rentang yang sedang terlihat, sehingga tidak berhenti di batas rentang yang ditentukan pembuat soal. Roda mouse, pinch dua jari, dan tombol zoom mengubah skala matematika; geser area kosong untuk berpindah bidang. Tahan dan geser di atas kurva untuk membaca koordinat secara langsung.
- Grafik fungsi dengan dua atau lebih kurva menandai setiap titik potong atau titik singgung yang terdeteksi pada jendela yang terlihat, disertai koordinatnya. Kurva yang berhimpit tidak menghasilkan penanda berulang.
- Tables and histories: use alignment, typography, and row dividers before card treatments.

## Interaction and accessibility

Keep the existing JavaScript state model and native semantics. All existing buttons, form controls, select/listbox, calendar, keyboard navigation, quiz answer handling, authentication, tryout actions, and data persistence must continue to behave as before. Maintain keyboard-visible focus, semantic labels, contrast, and reduced-motion support. Never hide a functional control solely for aesthetic reasons.

## Runtime mapping

The semantic CSS custom properties in the final **EDITORIAL ACADEMIC WORKSPACE** section of `css/style.css` are the runtime token source. Keep this section and the token table in this document synchronized. The original HTML/JS component contracts remain the behavioral source of truth.

## Verification scope

This pass updates `js/graph-builder.js` for the graph editor, automatic coordinate ranges, and interactive mathematical viewport; `css/style.css` for its presentation; `index.html` for asset cache references; and this document. It does not change backend functions, database schema, authentication, scoring, IRT, or answer persistence.


### Dashboard metrics
The dashboard summary (`#kartu-ringkasan`) is a compact three-column metric rail, not a set of bordered tiles or a table. It uses transparent surfaces, no vertical dividers, tabular numerals, restrained spacing, and only top/bottom hairline rules. On narrow screens it keeps three readable columns with compact vertical rhythm. Metric values remain clickable for opening full statistics; preserve focus-visible behavior and dark-theme contrast.