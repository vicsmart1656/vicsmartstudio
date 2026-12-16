---
name: "FrameCraft"
description: "A crisp, high-contrast SaaS and studio design system for a solo YouTube Automation freelancer platform, pairing deep navy authority with electric blue precision."
---

## Overview

FrameCraft is built for a solo YouTube Automation specialist who delivers end-to-end channel production—video editing, thumbnail design, scriptwriting, SEO, and full channel management. The visual system blends **Corporate / Modern** SaaS clarity with **Minimalism**: generous whitespace, crisp typographic hierarchy, deep navy anchors, and a single electric blue accent that signals interactive focus and creative momentum.

The interface avoids agency bloat and marketplace clutter. Every surface—from the public marketing site to the client inbox and admin control center—feels like one cohesive, personal studio product.

## Colors

The palette pairs deep navy (`#131B2E` / `#0B1326`) with crisp white and cool neutral surfaces (`#FAF8FF`, `#F2F3FF`) and an electric blue primary (`#0037B0` / `#1D4ED8`). Semantic status tokens (`success`, `warning`) are reserved strictly for order, payment, and delivery states.

```yaml
colors:
  electric-blue: "#1D4ED8"
  deep-navy: "#0B1326"
  success: "#15803D"
  on-success: "#FFFFFF"
  success-container: "#DCFCE7"
  on-success-container: "#14532D"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  light:
    primary: "#0037B0"
    on-primary: "#FFFFFF"
    primary-container: "#1D4ED8"
    on-primary-container: "#FFFFFF"
    secondary: "#4D5B94"
    on-secondary: "#FFFFFF"
    secondary-container: "#DCE1FF"
    on-secondary-container: "#1D2C63"
    tertiary: "#7F2500"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FFDBCF"
    on-tertiary-container: "#5C1900"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FAF8FF"
    on-background: "#131B2E"
    surface: "#FAF8FF"
    surface-dim: "#D2D9F4"
    surface-bright: "#FAF8FF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F2F3FF"
    surface-container: "#EAEDFF"
    surface-container-high: "#E2E7FF"
    surface-container-highest: "#DAE2FD"
    on-surface: "#131B2E"
    surface-variant: "#E0E1F4"
    on-surface-variant: "#434655"
    outline: "#747686"
    outline-variant: "#C4C5D7"
    inverse-surface: "#131B2E"
    inverse-on-surface: "#EEF0FF"
    inverse-primary: "#B7C4FF"
  dark:
    primary: "#B7C4FF"
    on-primary: "#002682"
    primary-container: "#1D4ED8"
    on-primary-container: "#FFFFFF"
    secondary: "#B7C4FF"
    on-secondary: "#1D2C63"
    secondary-container: "#35437B"
    on-secondary-container: "#DCE1FF"
    tertiary: "#FFB59C"
    on-tertiary: "#5C1900"
    tertiary-container: "#832700"
    on-tertiary-container: "#FFDBCF"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#0B1326"
    on-background: "#DAE2FD"
    surface: "#0B1326"
    surface-dim: "#0B1326"
    surface-bright: "#31394D"
    surface-container-lowest: "#060E20"
    surface-container-low: "#131B2E"
    surface-container: "#171F33"
    surface-container-high: "#222A3D"
    surface-container-highest: "#2D3449"
    on-surface: "#DAE2FD"
    surface-variant: "#434655"
    on-surface-variant: "#C4C5D7"
    outline: "#8E90A0"
    outline-variant: "#434655"
    inverse-surface: "#DAE2FD"
    inverse-on-surface: "#131B2E"
    inverse-primary: "#2151DA"
```

## Typography

**Manrope** leads all display, headline, and title roles with geometric precision and tight tracking. **Instrument Sans** handles body copy, form labels, and navigation for crisp legibility at small sizes. **Red Hat Mono** formats order IDs, timestamps, pricing figures, and analytics metrics with `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Manrope"
    fontSize: 56px
    fontWeight: 800
    lineHeight: 62px
    letterSpacing: -1.2px
  display-lg-mobile:
    fontFamily: "Manrope"
    fontSize: 32px
    fontWeight: 800
    lineHeight: 38px
    letterSpacing: -0.6px
  display-md:
    fontFamily: "Manrope"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 50px
    letterSpacing: -0.8px
  display-md-mobile:
    fontFamily: "Manrope"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.4px
  headline-lg:
    fontFamily: "Manrope"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.6px
  headline-lg-mobile:
    fontFamily: "Manrope"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Manrope"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.4px
  headline-sm:
    fontFamily: "Manrope"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Manrope"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Red Hat Mono"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

The public site uses a **Fixed-Max-Width Grid** (`max-w-7xl`, 1280px) with 12 columns, 24px gutters on desktop, and 16px gutters on mobile. Dashboards use a persistent 256px left sidebar paired with a fluid main content area. All spacing follows a strict 4px/8px grid.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  gutter-2xl: 48px
  section: 80px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on **Tonal Layers** and **Low-Contrast Outlines** (`1px solid outline-variant`) rather than heavy drop shadows. Cards sit on `surface-container-lowest` (`#FFFFFF`) over `surface` (`#FAF8FF`) or `surface-container-low` (`#F2F3FF`), with subtle `shadow-sm` reserved for floating dropdowns, modals, and the hero production composite.

## Shapes

Corners are crisp and modern—never overly bubbly. Buttons and inputs use `8px` (`DEFAULT`), cards and panels use `12px` (`md`) or `16px` (`lg`), and status pills or avatars use `9999px` (`full`).

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp and purposeful. Hover states and button presses resolve in `120ms`, while drawers, modals, and accordion panels enter over `220ms` with a smooth deceleration curve. Nothing loops or bounces.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone**: Direct, confident, creator-literate, and personal ("I" / "me", never "we" or "our agency"). Avoid generic SaaS buzzwords ("elevate", "reimagine", "seamlessly").
- **Capitalisation**: Title Case for navigation items, service titles, and primary CTAs; Sentence case for descriptions, FAQ answers, and form labels.
- **Action Labels**: Verb-first outcome labels (`Explore Services`, `Get Started`, `View Details`, `Send Message`).
- **Numbers & Dates**: Use `tabular-nums` for all pricing (`$240`, `$1,200/mo`), delivery timelines (`48h`, `3–5 days`), and channel metrics (`+142% CTR`, `1.8M views`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
