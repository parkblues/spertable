# DESIGN.md: the Apple / macOS Design Language for any web app

Status: reusable design direction, distilled from the Charoller implementation.
Audience: designers, engineers, and LLM agents that must produce or review UI in this language.
Scope: any web app. A tool or dashboard uses the whole language; a marketing page uses the type, color, controls and motion without the desktop shell.

This is an original design language in the spirit of Apple's Human Interface Guidelines. It is not affiliated with Apple. Never copy Apple logos, product screenshots, or UI artwork into a product, and never ship SF Pro as a webfont: the system font stack resolves to it only on Apple devices.

---

## 0. How to read this document (for an LLM)

- MUST, MUST NOT, SHOULD, MAY are normative, as in RFC 2119. MUST is a gate. SHOULD is a strong default. MAY is optional.
- Every number in this document is a decision, not a suggestion. If a value is not specified, derive it from the 4px spacing scale or the type scale, and say so.
- The token block in section 15 is copy-paste ready. Start there.
- The checklist in section 17 is the definition of done. Do not claim a PASS without the recorded evidence.
- If a requirement conflicts with the product's real content or real data, content wins, and the deviation is written down with its reason.

---

## 1. Design Read and dials

Before generating anything, write one line:

> Reading this as: `<page kind>` for `<audience>`, in an Apple-style `<visual language>`, dial `ENERGY / RHYTHM / MOTION`.

This language sits at:

| Dial | Value | Why |
| --- | --- | --- |
| ENERGY | 2 | Confident but quiet. The interface says hello with structure, not decoration. |
| RHYTHM | 2 | A consistent shell, with composition changing inside it (header, document sections, data panels). |
| MOTION | 2 | Functional transitions only: content exchanges, busy overlays. No ambient motion. |

Use ENERGY 1 for dense professional tools, ENERGY 2 as the default, ENERGY 3 only for showcase builds. Never claim a dial the output does not show.

---

## 2. Principles

1. **Clarity.** Every element has one job and says it. Text is legible at a glance. No decoration competes with content.
2. **Deference.** The chrome recedes. The content is the interface. Sidebars, toolbars and status bars are quiet, thin and secondary.
3. **Depth.** Hierarchy is expressed with layers (desktop, window, card, control), not with glow. Exactly one surface is lifted per context.
4. **Directness.** Controls are real. A button that looks pressable MUST do something. A traffic light MUST close, minimize or go fullscreen. Dead chrome is the fastest way to look fake.
5. **Consistency.** One accent, one type system, one radius scale, one shadow logic. The same action looks the same everywhere.
6. **Accessibility is the floor.** Contrast, keyboard, focus, labels, reduced motion: never optional, never deferred.

The identity test: swap the product name and logo. If the result still feels like this product, it has identity. If it could be any app, it is a template.

---

## 3. Decide the shell: app window or plain page

The desktop metaphor (window, menu bar, traffic lights, sidebar, status bar) is powerful and easy to overuse.

Use the full shell when:
- the product is a tool: generator, editor, dashboard, file-like viewer, admin panel;
- users return to it, resize it, and keep it open;
- the content benefits from a persistent sidebar of controls and a scrollable document area.

Use the flat language (type, color, controls, motion, no fake desktop) when:
- the page is marketing, documentation, or a one-shot flow;
- there is no persistent tool state;
- a fake window would add decoration but no function.

MUST: every piece of chrome you render is functional. If you do not implement window behavior, do not draw traffic lights.

---

## 4. Layout system

### 4.1 Structure (app shell)

```
desktop (wallpaper field, fills 100dvh)
├── menubar            28px, full width, always above the window
└── desk               fills the rest, centers the window
    └── window         12px radius, one shadow, overflow hidden
        ├── titlebar   52px: traffic lights | centered title | toolbar actions
        ├── body       flex row, min-height 0
        │   ├── sidebar   292px fixed
        │   └── content   flex 1, scrolls independently
        └── statusbar   ~30px, secondary text
```

### 4.2 Measurements

| Element | Value |
| --- | --- |
| Window max width | 1180px |
| Window height | `min(880px, calc(100dvh - 28px - 52px))` |
| Desk padding | 26px (0 in fullscreen) |
| Sidebar | 292px fixed, its own scroll |
| Titlebar | 52px, wraps below 760px |
| Menu bar | 28px |
| Content padding | 22px (14px under 900px) |
| Record max width | 820px, centered |
| Record padding | 30px 34px (26px 28px under 640px) |

### 4.3 Spacing scale

Base unit 4px. Allowed steps: 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 32, 34, 36, 44, 52.

Related items use 4 to 8. Field groups use 12. Sections use 18 to 20 vertical padding. Layout gutters use 20 to 32.

MUST NOT invent spacing outside the scale without a reason.

### 4.4 Breakpoints (mobile first)

| Width | Behavior |
| --- | --- |
| `< 640px` | Single column. Record padding 26/28. Section headings stack above content. |
| `>= 640px` | Sections become a 118px label column plus a fluid content column. Record gets 30/34 padding. |
| `>= 900px` | Window becomes sidebar + content. Fixed window height. Sidebar visible |
| `< 900px` | Window height auto, page scrolls. Sidebar stacks under content. |
| `< 760px` | Menu bar and traffic lights hidden. Title becomes inline, actions take a full row. 44px targets everywhere. |

Use `dvh`, not `vh`, for anything involving viewport height. Respect `env(safe-area-inset-*)` on notched devices.

### 4.5 Fullscreen

The green light MUST toggle a real fullscreen state that does not cover the menu bar:

```css
.window.is-fullscreen { width: 100%; height: calc(100dvh - 28px); border-radius: 0; box-shadow: none; }
.desk.is-fullscreen { padding: 0; }
```

Rules: keep the menu bar visible, remove radius and shadow, fill the desk, and make a second press restore the previous size. `aria-pressed` and the label track the state. Under 900px the window keeps `height: auto`.

---

## 5. Typography

### 5.1 Families

```css
--font-ui:      -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", "Helvetica Neue", Arial, sans-serif;
--font-display: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", "Helvetica Neue", Arial, sans-serif;
--font-mono:    ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;
```

Use the system stack. It renders as genuine SF on Apple hardware, Segoe UI on Windows, and needs no download. Mono is for machine text only: seed codes, IDs, tokens, measurements.

### 5.2 Scale

| Role | Size / line | Weight | Notes |
| --- | --- | --- | --- |
| Micro label, section header | 11px / 1.3 | 600 | Uppercase allowed only here, letter-spacing 0.05em |
| Meta, hints | 11.5 to 12px / 1.4 | 400 | Secondary color |
| UI base | 13px / 1.45 | 400 to 500 | Controls, menus, sidebar |
| Body | 15px / 1.5 | 400 to 500 | Record values |
| Subtitle | 15px / 1.4 | 500 | |
| Section title | 20 to 26px / 1.15 | 600 | Negative tracking -0.015em |
| Display name | `clamp(28px, 4.6vw, 40px)` / 1.05 | 700 | Tracking -0.022em, `text-wrap: balance` |
| Big number | 26px / 1.1 | 600 | `font-variant-numeric: tabular-nums` |

Rules:
- MUST: negative letter-spacing on display sizes, zero or positive only for 11px uppercase labels.
- MUST: line height 1.05 to 1.15 for display, 1.4 to 1.5 for body.
- MUST NOT: large monospace headings, uppercase with wide tracking outside micro labels.
- SHOULD: at most three sizes visible per section.

### 5.3 Text wrapping

Long names, places and org names MUST wrap: `overflow-wrap: anywhere` on dynamic text. Headlines SHOULD use `text-wrap: balance`.

---

## 6. Color system

### 6.1 Semantic tokens

Never name colors by hue in components (`--blue-button`). Name by role (`--accent`, `--ink-2`, `--sep`). The token block in section 15 holds the exact values.

| Token | Role |
| --- | --- |
| `--wall-1`, `--wall-2` | Desktop backdrop gradient (shell only) |
| `--window` | Window and content background |
| `--chrome` | Translucent material for menu bar and sidebar |
| `--card` | Record, popover and panel surface |
| `--ink` | Primary text |
| `--ink-2` | Secondary text, labels, hints |
| `--ink-3` | Disabled and decorative only, never required text |
| `--sep` | Hairline separators and card borders |
| `--accent` | The single accent: primary action, selected state, focus |
| `--accent-hover` | Pressed/hover accent |
| `--accent-ink` | Text on accent |
| `--control`, `--control-hover`, `--control-border` | Secondary buttons, fields |
| `--seg-track`, `--seg-thumb` | Segmented controls |
| `--hover` | Subtle hover wash |
| `--focus` | Focus ring |
| `--err` | Errors and invalid fields |
| `--mark` / `--mark-ink` | Ruler marker and other inverted chips |

### 6.2 Rules

- MUST: one accent only. It marks the primary action, the selected segment, and focus. Nothing else.
- MUST: palette = neutrals + 1 accent. Traffic-light dots are the only other color, and only in a real window.
- MUST: dark mode is a designed palette, not an inversion. Surfaces step up: `#1E1E20` window, `#2C2C2E` card, `#3A3A3C` control, `#48484A` hover.
- MUST: light mode is paper, not pure white everywhere: window `#ECECEE`, card `#FFFFFF`.
- MUST NOT: pure black text on pure white in dark mode, neon glows, purple gradients, gradient text.
- SHOULD: separators are 1px hairlines (`rgba`), never heavy lines.

### 6.3 Contrast math (WCAG 2.x)

Relative luminance for one channel `c` in 0 to 1:

```
c_lin = c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ^ 2.4
L = 0.2126 R_lin + 0.7152 G_lin + 0.0722 B_lin
ratio = (L_light + 0.05) / (L_dark + 0.05)
```

Thresholds: 4.5:1 for normal text, 3:1 for large text (18px+ or 14px bold), 3:1 for control boundaries, focus rings and meaningful graphics.

Worked example, `#5F6368` text on `#FFFFFF`:

```
#5F6368 -> (95, 99, 104) -> (0.3725, 0.3882, 0.4078)
linear -> (0.1144, 0.1248, 0.1384)
L = 0.2126*0.1144 + 0.7152*0.1248 + 0.0722*0.1384 = 0.1236
ratio = (1.05) / (0.1236 + 0.05) = 6.05:1  PASS
```

MUST: compute, never eyeball. Round only for display: 4.498:1 prints as 4.50 and still fails 4.5.

Verified pairs from the reference implementation:

| Pair | Ratio | Normal text |
| --- | --- | --- |
| `#1D1D1F` on `#FFFFFF` | 16.83 | PASS |
| `#1D1D1F` on `#ECECEE` | 14.26 | PASS |
| `#1D1D1F` on `#CFDCE8` | 12.07 | PASS |
| `#5F6368` on `#FFFFFF` | 6.05 | PASS |
| `#5F6368` on `#ECECEE` | 5.13 | PASS |
| `#FFFFFF` on `#0071E3` | 4.70 | PASS |
| `#C7161B` on `#ECECEE` | 5.00 | PASS |
| `#F5F5F7` on `#1E1E20` | 15.29 | PASS |
| `#F5F5F7` on `#2C2C2E` | 12.80 | PASS |
| `#F5F5F7` on `#1B2432` | 14.34 | PASS |
| `#A1A1A6` on `#1E1E20` | 6.47 | PASS |
| `#A1A1A6` on `#2C2C2E` | 5.42 | PASS |
| `#0B0B0C` on `#409CFF` | 6.95 | PASS |
| `#FF6961` on `#1E1E20` | 5.90 | PASS |

Note the design choice behind `#0071E3` instead of `#007AFF` for filled buttons: system blue `#007AFF` with white text is 4.02:1 and fails AA. `#0071E3` is 4.70:1 and still reads as Apple blue.

---

## 7. Materials, depth, radius

### 7.1 Vibrancy (glass)

Allowed on at most 1 to 2 surfaces, typically the menu bar and the sidebar:

```css
background: var(--chrome);
-webkit-backdrop-filter: blur(20px) saturate(180%);
backdrop-filter: blur(20px) saturate(180%);
```

MUST NOT: blur on navbar, cards, modals and sidebar at the same time. MUST: remove vibrancy under 900px where it buys nothing.

### 7.2 Shadows (exactly these, no more)

```css
/* window over desktop */
box-shadow: 0 0 0 0.5px rgba(0,0,0,.28), 0 30px 70px -18px rgba(0,0,0,.5);
/* popover or menu */
box-shadow: 0 12px 32px rgba(0,0,0,.28);
/* segmented thumb */
box-shadow: 0 0.5px 2px rgba(0,0,0,.18);
```

Cards, panels and controls inside the window are flat, separated by hairlines.

### 7.3 Radius scale

| Value | Use |
| --- | --- |
| 2px | window corner inner detail (rare) |
| 4px | kbd chips, small chips |
| 5px | segment thumb, menu items |
| 6 to 7px | buttons, inputs, selects, segments |
| 8px | popovers and menus |
| 10px | record and cards |
| 12px | window |
| 999px | tag pills only |

MUST NOT: make every element pill-shaped. Radius is hierarchy.

### 7.4 Borders

Hairline `0.5px` to `1px` with `--sep` or `--control-border`. The window itself needs no border, the shadow's 0.5px ring is enough.

---

## 8. Controls

All controls MUST be native elements first: `button`, `select`, `input`, `summary`, `label`.

### 8.1 Buttons

| Variant | Anatomy |
| --- | --- |
| Primary | Filled `--accent`, `--accent-ink`, transparent border, weight 600 |
| Secondary | `--control` fill, `--control-border`, text `--ink` |
| Icon | Square, 30px on desktop, 44px on touch, one 15px SVG, `aria-label` required |

State contract for every button:

- hover: lighten/darken surface, never jump
- active: `translateY(0.5px)`
- disabled: `opacity: .45`, `cursor: not-allowed`
- focus-visible: 3px `--focus` outline, 2px offset

```css
.btn { font: 500 13px var(--font-ui); min-height: 30px; padding: 5px 13px; border-radius: 7px;
       border: 0.5px solid var(--control-border); background: var(--control); color: var(--ink);
       white-space: nowrap; }
```

### 8.2 Segmented control

Track `--seg-track`, 2px padding, 7px radius. Thumb `--seg-thumb`, 5px radius, subtle shadow, weight 600 when selected. Radio inputs stay in the DOM, visually hidden but focusable, and the label shows `:has(input:focus-visible)`.

### 8.3 Text fields and selects

30px tall (44px touch), 7px radius, `--control` fill, hairline border, 13px text. Selects use `appearance: none` plus a CSS chevron, never the OS arrow. Invalid fields get `--err` border and a text error below, never color alone.

### 8.4 Traffic lights

12px dots, colors `#FF5F57`, `#FEBC2E`, `#28C840`, 8px gap, glyphs (`× − +`) only on group hover or focus-within. Hit area at least 24px via an invisible `::before`. Every one MUST be a real button with an `aria-label` and working behavior: close (hide, with a way back), minimize (collapse), fullscreen (section 4.5).

### 8.5 Menu bar and popup menus

28px bar, 12px weight 600 items, hover wash, expanded item = accent fill. Popup: `--card`, 8px radius, 5px padding, 8px item radius, accent hover, hairline separators. Items are real actions. Open with click, close on Escape and outside click, return focus on Escape.

### 8.6 Status bar

Secondary 11.5px text, hairline top border. Shows factual status only: version, counts, current state. Never fake activity.

---

## 9. Content display

- The record is a card on the window background, max 820px, centered.
- Header: tag pill (category + code), display name, optional local-order line, subtitle.
- Sections are separated by hairlines, each with a micro label and body. At 640px+ labels sit in a 118px left column.
- Definition lists for fields. Big numbers for measurements. One data visualization per section at most.
- Machine strings (seeds, IDs) in mono, selectable, `overflow-wrap: anywhere`.
- Every record footer holds its actions and a plain note about what was generated.

---

## 10. States and feedback

MUST: every data view has all of these, actually rendered:

| State | Pattern |
| --- | --- |
| Empty | One sentence explaining why it is empty and what to do next |
| Loading | Busy overlay: content dimmed to 35%, short message, controls disabled during the wait |
| Error | Alert card with what failed and a retry action |
| Success | The new content itself, plus an `aria-live` announcement |
| Invalid input | Field marked `aria-invalid`, inline text error, error summary `role="alert"` |

Timing: a busy state shorter than 300ms should not flash. The reference waits 260ms before swapping content.

---

## 11. Motion

MOTION 2 means transitions, not choreography.

| Moment | Duration | Easing |
| --- | --- | --- |
| Hover/press | 100 to 150ms | ease |
| Busy overlay fade | 150ms | ease |
| Content exchange | 220ms | ease-out, 5px rise + 0.995 scale |
| Oversized data fill | up to 500ms | ease-out |

Rules:
- Animate opacity and transform. Never animate width, height or position of layout.
- No endless loops. A live clock is data, not animation.
- `@media (prefers-reduced-motion: reduce)` kills all animation and transitions, and the JS must skip its own entrance classes and timeouts.

---

## 12. Iconography

- 16px viewBox, 1.5px stroke, round caps and joins, `currentColor`, no fills except intentional dots.
- Monochrome in the UI. Color only in the app mark.
- MUST: an icon is relevant to its action. No sparkles, stars, lightning, robot or magic as decoration.
- MUST: icon-only controls carry `aria-label` and `title`, and the SVG is `aria-hidden="true" focusable="false"`.
- SHOULD: avoid a uniform third-party icon-library look. Draw or choose the set deliberately.
- The app mark: one simple idea, here a record card with a stamp dot, drawn as SVG in the accent blue. Never emoji.

---

## 13. Accessibility contract (non-negotiable)

- Contrast per section 6.3.
- Full keyboard operation: Tab order follows visual order, Enter/Space activate, Escape closes menus.
- Visible focus on every interactive element in both themes.
- Every control has an accessible name. Every field a visible label. Every image an `alt`.
- One `h1` per document, no skipped heading levels, landmarks `header`, `nav`, `main`, `footer`, `html lang`, unique `title`.
- Never block zoom (`user-scalable=no` is forbidden).
- Touch targets 44px minimum on touch, 24px minimum on pointer.
- `aria-live="polite"` region for generated content announcements.
- `cursor: pointer` on every enabled control, `not-allowed` on disabled.
- Color is never the only signal.
- Test at 200% zoom and with the mobile keyboard open.

---

## 14. Content rules

- All copy is specific. No "AI Powered", "Seamless", "Revolutionary", "Get Started".
- No fabricated statistics, testimonials, logos or trust claims. If data is not real, show none.
- Empty is better than invented.
- Use the product's own vocabulary. One term per thing.
- No em dashes in UI copy. Use commas, periods, colons or parentheses.
- Numbers carry units and a source when they are claims.

---

## 15. Reference tokens (copy-paste)

```css
:root {
  color-scheme: light;
  --font-ui: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", "Helvetica Neue", Arial, sans-serif;
  --font-display: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", "Helvetica Neue", Arial, sans-serif;
  --font-mono: ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;

  --wall-1: #CFDCE8;
  --wall-2: #A7BBCE;
  --window: #ECECEE;
  --chrome: rgba(246, 246, 248, 0.72);
  --card: #FFFFFF;
  --ink: #1D1D1F;
  --ink-2: #5F6368;
  --ink-3: #86868B;
  --sep: rgba(0, 0, 0, 0.13);
  --accent: #0071E3;
  --accent-hover: #0062C4;
  --accent-ink: #FFFFFF;
  --control: #FFFFFF;
  --control-hover: #F4F4F6;
  --control-border: rgba(0, 0, 0, 0.18);
  --seg-track: rgba(120, 120, 128, 0.16);
  --seg-thumb: #FFFFFF;
  --hover: rgba(0, 0, 0, 0.05);
  --focus: #0071E3;
  --err: #C7161B;
  --mark: #1D1D1F;
  --mark-ink: #FFFFFF;
}
:root[data-theme="dark"] {
  color-scheme: dark;
  --wall-1: #1B2432;
  --wall-2: #0B0F16;
  --window: #1E1E20;
  --chrome: rgba(44, 44, 46, 0.72);
  --card: #2C2C2E;
  --ink: #F5F5F7;
  --ink-2: #A1A1A6;
  --ink-3: #7C7C82;
  --sep: rgba(255, 255, 255, 0.14);
  --accent: #409CFF;
  --accent-hover: #6FB4FF;
  --accent-ink: #0B0B0C;
  --control: #3A3A3C;
  --control-hover: #48484A;
  --control-border: rgba(255, 255, 255, 0.22);
  --seg-track: rgba(120, 120, 128, 0.32);
  --seg-thumb: #636366;
  --hover: rgba(255, 255, 255, 0.08);
  --focus: #409CFF;
  --err: #FF6961;
  --mark: #F5F5F7;
  --mark-ink: #1D1D1F;
}
```

Theme resolution order: saved choice, then `prefers-color-scheme`, then light. Set `data-theme` on `<html>` before first paint with a tiny inline script to avoid a flash.

---

## 16. Workflow: applying this to a new app

1. **Understand the product.** What is it, who uses it, what is the one thing they do repeatedly? Write two sentences.
2. **Design Read.** Declare the line and dials from section 1. Adjust ENERGY only if the product justifies it.
3. **Choose the shell.** Full window metaphor or flat page (section 3). Write the choice down.
4. **Tokens first.** Paste section 15. Add only semantic tokens the product needs. No raw hex in components.
5. **Skeleton.** Landmarks, heading order, window anatomy, responsive behavior at 320, 640, 900, 1200. Content first, chrome second.
6. **Controls.** Build every control from section 8 with all states. Icon-only controls get names. Chrome gets behavior.
7. **States.** Empty, loading, error, success, invalid. Render each one, do not just plan it.
8. **Content.** Real data or honest placeholders. No fabricated proof.
9. **Themes.** Both light and dark, fully working. No theme that breaks layout or contrast.
10. **Motion.** Only the table in section 11, with reduced-motion handling.
11. **Verify.** Section 17, in a real browser, at multiple widths, with the console open.
12. **Deliver.** Report what was run, what was clicked, and what was measured. A PASS without evidence is not a PASS.

---

## 17. Verification checklist

Run before delivery. Every line needs evidence.

Hard gates:
- [ ] No em dash in UI copy.
- [ ] No horizontal overflow at 320px and 768px.
- [ ] Every button, link, menu item, toggle and light does something real.
- [ ] Empty, loading and error states exist and are reachable.
- [ ] All text meets AA in both themes (measured, not eyeballed).
- [ ] Keyboard-only pass: Tab reaches everything, focus is visible, Escape closes overlays.
- [ ] Icon-only controls have accessible names.
- [ ] No fake statistics, testimonials or claims.
- [ ] No console errors after a full interaction pass.
- [ ] Both themes exercised, plus the 640/900 breakpoints.

Quality:
- [ ] One accent, one type system, one radius scale, one shadow logic.
- [ ] Window/state transitions respect reduced motion.
- [ ] The identity test passes: swap the name and it still feels like this product.
- [ ] Every visual decision has a one-line reason.

---

## 18. Anti-patterns: what breaks the Apple impression

| Anti-pattern | Why it fails |
| --- | --- |
| Traffic lights that do nothing | Apple chrome is functional. Dead dots read as a mockup. |
| Glass on every surface | Vibrancy is an accent. Everywhere it removes hierarchy. |
| Pill everything | Pills are for tags. Controls need their radius. |
| Emoji as icons | Instantly unserious, inconsistent across platforms. |
| Gradient hero with glow | Generic AI aesthetic, not Apple. |
| Fake stats and logo walls | Trust theater. Apple shows the product. |
| Menu items pointing nowhere | Broken promise. Remove or disable with a label. |
| Uppercase tracked labels everywhere | Only micro labels. Headings are sentence or title case. |
| Shadow on every card | Elevation must mean something. |
| Dark-only because it looks tech | Choose from the product. If no reason, build both. |
| Copying Apple's marketing pages | Different language. This document is about app UI conventions. |
| Text-only icon buttons with no tooltip | Users cannot learn them. Always name them. |

---

## 19. Reference implementation map (Charoller)

```
ROLLER/
├── LEGACY/Dossier roller.html   original single-file app, untouched
└── Dossier/
    ├── index.html              shell, controls, shortcut legend
    ├── styles.css              this language, implemented
    ├── app.js                  behavior, content generation
    ├── data.js                 optional expanded content pools
    ├── favicon.svg             app mark
    ├── DESIGN.md               this document
    └── CHANGELOG.md            version history
```

It demonstrates: the full window shell, functional traffic lights and fullscreen, menu bar with live clock, sidebar controls with a long data-driven list, seeded deterministic content, icon toolbar with text menus, light/dark, keyboard shortcuts, and a legend panel. Use it as the proof that this language can carry a real app, not as a template to copy verbatim.

---

## 20. SPERTABLE notes (product-specific)

SPERTABLE is a local photo organizer built in this language. These notes record choices that go beyond the reusable text above.

### Shell
- Full window shell: 28px menu bar, 1180px window, 52px titlebar, 292px sidebar, 30px status bar, 26px desk padding.
- The sidebar stacks under the content below 900px. The menu bar and traffic lights hide below 760px.
- The three traffic light dots are the only chrome color outside the neutral palette and the single accent.
- Stage bar controls share one 30px height. State cards never show the loading and empty cards together. Long folder names wrap in cards and ellipsize in the sidebar.

### Tags
Color tags are the only saturated UI color besides the accent:
| Tag | Light | Dark |
| --- | --- | --- |
| Cyan | `#0FA3B1` | `#4DD8EE` |
| Magenta | `#D6218B` | `#FF6FBE` |
| Yellow | `#E0A800` | `#FFD60A` |
| Purple | `#8E44AD` | `#B98AF0` |

- One color tag per photo. Technical tags are multi-select.
- Keys: `Q` `W` `E` `R` set Cyan, Magenta, Yellow, Purple. `\` `]` `[` set Blurry, Over Exposure, Under Exposure. `P` and `I` set Noisy and Invalid Photo. The same key clears a color or toggles a technical tag.
- Technical tags use monochrome in-house SVG glyphs, 24 viewBox, 1.5 stroke: Blurry, Over Exposure, Under Exposure, Noisy, Invalid Photo.
- A tag is never color alone. The stage pill carries an `aria-label`, the thumbnail button names its tags, and each technical tag has a distinct shape.
- Badges: a 16px color corner on the thumbnail, a 12px glyph row on a 0.72 black scrim that wraps instead of shrinking, and a tag pill for the active photo on the stage. Filmstrip thumbnails are 72px so all five technical tags fit.

### Sort and filter popover
- The Sort trigger opens an 8px popover: a segmented radio control for order, then color and technical filter chips.
- Filter chips are tag pills. Any selected tag within a group matches, and both groups must match.
- The trigger carries the active filter count. A zero-match view names the cause and offers Clear Filters.
- Below 760px the popover becomes a bottom sheet inset 8px.

### Saved workspace
- Source and destination handles live in IndexedDB. Tags live in `localStorage`.
- Directory handles need a user gesture after a restart, so a Reconnect banner appears instead of failing silently. Reset in the menu bar clears the saved handles.
