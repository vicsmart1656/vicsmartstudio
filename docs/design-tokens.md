# Design tokens — decisions

Tokens live in `src/app/globals.css` (`@theme`). They merge the FrameCraft design system with PRD v2.0.

| Decision              | Value                                                                                                       | Why                                                                                                                    |
| --------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Primary action colour | `bg-primary` = `#1D4ED8`, hover `#0037B0`                                                                   | PRD names `#1D4ED8` for CTAs; design system's `#0037B0` becomes the hover/pressed state                                |
| Dark sections         | `bg-deep-navy` = `#0B1326`                                                                                  | Design system value replaces PRD's `#0B1120`                                                                           |
| Body text             | `text-on-surface` = `#131B2E`                                                                               | Design system                                                                                                          |
| Form-control borders  | `border-outline` = `#747686`                                                                                | `outline-variant` (`#C4C5D7`) is ~1.7:1 on white and fails WCAG 1.4.11 for inputs; keep it for decorative borders only |
| Status colours        | success, warning, error, **info**, **neutral**                                                              | Added info/neutral so all 9 order states + payment states get a pill. Always pair colour with a text label             |
| Radius                | `rounded-base` 8px (buttons, inputs), `rounded-md` 12px / `rounded-lg` 16px (cards), `rounded-full` (pills) | Design system                                                                                                          |
| Type scale            | `type-display-lg` … `type-mono-sm` utilities                                                                | Mobile sizes by default, desktop sizes from `md` (768px)                                                               |
| Focus                 | 2px `primary` outline, 2px offset (`focus-ring`)                                                            | Was undefined in the design system                                                                                     |
| Motion                | 120ms state, 220ms enter, 150ms exit; all disabled under `prefers-reduced-motion`                           | Design system + PRD §13.2                                                                                              |
| Breakpoints           | Tailwind defaults: `sm` 640, `md` 768, `lg` 1024, `xl` 1280                                                 | Sidebar layouts collapse below `lg`                                                                                    |
| Dark mode             | Not wired for launch                                                                                        | PRD is light-first; dark palette stays in the design-system doc                                                        |

The default Tailwind colour palette is disabled (`--color-*: initial`) so only approved tokens can be used.
