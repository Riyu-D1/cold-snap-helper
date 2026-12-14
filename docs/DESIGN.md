# Design system — Day Five redesign

This document records the presentation system introduced in the industrial utilitarian editorial rebuild: a precision instrument for a winter night. It changes presentation only: simulation logic, parameters, results mathematics, data fetching, fallbacks, and copy meaning remain unchanged.

## Principles

- Industrial utilitarian editorial: dark-first, quiet, engineered. The interface should feel like a real product team designed it: content leads, chrome recedes, and every visual signal has a job.
- One story, one accent. Warm amber means warmth, a lit window, or someone checking. It is scarce. Nothing-red means only “still unvisited”.
- Numerals are the ornament. Dot-matrix type is reserved for hero-scale numbers such as `1,000`, `DAY 5`, temperatures, and key reliability percentages.
- Whitespace before boxes. Panels use hairline shadow-borders only when separation cannot be achieved by spacing.
- Offline is part of the design. Fonts, icons, street, simulation, and print assets are local static files.

## Tokens

Implemented as CSS custom properties in `static/styles.css`.

| Token | Value | Use |
|---|---:|---|
| `--canvas` | `#0A0A0A` | Page canvas |
| `--surface` | `#101010` | Standard surface |
| `--elevated` | `#161616` | Elevated panels |
| `--hairline` | `rgba(255,255,255,0.08)` | Shadow-as-border separators |
| `--ink` | `#FAFAFA` | Primary text |
| `--secondary` | `#A1A1AA` | Supporting text |
| `--muted` | `#71717A` | Metadata and disabled text |
| `--amber` | `#F59E0B` | Lit windows, primary action, Day Five marker |
| `--amber-soft` | `rgba(245,158,11,0.14)` | Sparse warm emphasis |
| `--danger` | `#D71921` | Still-unvisited state only |
| `--focus` | `#FAFAFA` | Visible focus ring |

No purple. No blue accent. No general gradients. The single permitted glow is a soft amber radial aura behind the hero street.

## Typography

Self-hosted SIL OFL fonts live in `static/fonts/`; licence texts are beside the `.woff2` files. The files are browser subsets covering Basic Latin, Latin-1, and the punctuation/symbols used by the product, reducing first-load cost while remaining fully offline. No Google Fonts or external font CDN is used at runtime.

- Geist Sans: display and body. Display headings use weight 600, tight negative tracking, and line-height around 1.0–1.1. Body is 16px/1.5.
- Geist Mono: labels, eyebrows, buttons, timestamps, provenance chips, table metadata. Usually uppercase 11–12px with `0.08em` tracking.
- Doto: hero numerals only. Its dot-matrix texture echoes the frost points in the street renderer.

## Space, radius, elevation

- 4px spacing grid; generous section whitespace; maximum content width about 1232px.
- Radius: none. Inputs, buttons, panels, and chips are rectangular precision-instrument surfaces.
- `box-shadow: 0 0 0 1px var(--hairline)` is preferred over visible borders. Layered soft shadow is reserved for true elevation.
- Touch targets remain at least 44px. Large-text and reduced-motion modes are non-negotiable.

## Street visual language

The Canvas street is product photography, not a diagram skin:

- near-black night scene with minimal architectural house forms;
- hairline rooflines and small rectangular windows;
- most windows dark; checked/contacted/visited windows lit amber;
- the highlighted resident's window is the brightest point on the page;
- still-unvisited uses Nothing-red only;
- frost is a field of fine dot-matrix points that accumulates with simulated days;
- no clip-art snowflakes and no decorative weather illustration.

## Motion

Motion explains state change only:

- 200–300ms ease-out transitions;
- panels rise/fade into hierarchy;
- key result numerals count up where practical;
- Canvas playback uses transform/opacity-style visual changes and remains usable as a static exact frame under reduced motion.

No parallax, bounce, scroll-jacking, or decorative animation.

## Print

The fridge calendar is a one-page instrument panel: mono labels, hairline rules, dot-matrix day numbers, generous blanks, and a legible escalation ladder. It remains black-and-white print-friendly and must fit one A4 page.
