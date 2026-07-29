# 08 - UI & UX Design Guidelines

- **Version:** 1.0.0
- **Author:** Lead UX Architect & BPMS Frontend Team
- **Status:** Approved / Single Source of Truth
- **Created Date:** 2026-07-28
- **Last Updated:** 2026-07-28
- **Related Documents:** `docs/01_PROJECT_OVERVIEW.md`, `docs/08_UI_GUIDELINE.md`, `docs/09_DIGITAL_JPCB.md`, `docs/10_DASHBOARD.md`
- **Description:** Complete visual identity specification, design system tokens, typography scales, atomic component behaviors, accessibility rules, and layout math for the Body & Paint Management System (BPMS).

---

## Table of Contents

1. [Design Philosophy & "Anti-Slop" Principles](#1-design-philosophy--anti-slop-principles)
2. [Visual Identity & Color Tokens](#2-visual-identity--color-tokens)
3. [Typography Hierarchy & Scale](#3-typography-hierarchy--scale)
4. [Layout Math, Radius Rules, & Grid](#4-layout-math-radius-rules--grid)
5. [Atomic Component System](#5-atomic-component-system)
6. [Accessibility & Touch Target Standards](#6-accessibility--touch-target-standards)
7. [Revision History](#7-revision-history)

---

## 1. Design Philosophy & "Anti-Slop" Principles

BPMS interfaces are engineered for operational clarity under shop-floor conditions (high ambient noise, grease/dust environments, tablet touch operations). The design system strictly rejects generic "AI Slop" visual templates:

- **Banned Visual Patterns:** No arbitrary purple-to-blue gradients, no glow shadows, no 1px side-tab accent lines, no nested rounded cards, and no hero metric blocks with tiny labels.
- **Craft Principles:** High contrast text (>4.5:1 WCAG AA), clear typographic hierarchy, mathematical border-radius alignment, single-line control labels, and spacious touch targets (minimum 44x44px).

---

## 2. Visual Identity & Color Tokens

BPMS utilizes a sophisticated Slate/Indigo neutral base paired with distinct semantic status tokens.

```
+-----------------------------------------------------------------------------------+
|                            BPMS COLOR TOKEN MATRIX                                |
+------------------+------------------+------------------+--------------------------+
| Token Category   | Light Mode (Hex) | Dark Mode (Hex)  | Semantic Usage           |
+------------------+------------------+------------------+--------------------------+
| Canvas Background| `#F8FAFC`        | `#0F172A`        | Main page background     |
| Surface Card     | `#FFFFFF`        | `#1E293B`        | Component containers     |
| Primary Neutral  | `#0F172A`        | `#F8FAFC`        | Primary text & headings  |
| Muted Text       | `#64748B`        | `#94A3B8`        | Secondary labels & hints |
| Accent Brand     | `#2563EB`        | `#3B82F6`        | Primary buttons & active |
| Status Success   | `#16A34A`        | `#22C55E`        | Completed, QC Pass       |
| Status Warning   | `#D97706`        | `#F59E0B`        | Stoppage hold, Warning   |
| Status Danger    | `#DC2626`        | `#EF4444`        | Overdue SLA, QC Fail     |
+------------------+------------------+------------------+--------------------------+
```

---

## 3. Typography Hierarchy & Scale

BPMS pairs **Plus Jakarta Sans** (clean, highly legible UI body text) with **Inter** for technical numerical data displays.

```
+-----------------------------------------------------------------------------------+
|                         TYPOGRAPHIC SCALE (RATIO: 1.25)                           |
+-------------------+------------+-------------+--------------+---------------------+
| Element           | Size (px)  | Weight      | Line Height  | Tracking / Lettering|
+-------------------+------------+-------------+--------------+---------------------+
| Display H1        | 32px       | Bold (700)  | 1.25 (40px)  | -0.02em             |
| Page Heading H2   | 24px       | Semi (600)  | 1.33 (32px)  | -0.01em             |
| Section Head H3   | 18px       | Semi (600)  | 1.40 (25px)  | Normal              |
| Body Primary      | 16px       | Regular(400)| 1.50 (24px)  | Normal              |
| Body Small / Tag  | 14px       | Medium (500)| 1.43 (20px)  | +0.01em             |
| Caption / Meta    | 12px       | Medium (500)| 1.33 (16px)  | +0.02em             |
+-------------------+------------+-------------+--------------+---------------------+
```

---

## 4. Layout Math, Radius Rules, & Grid

### Mathematical Border Radius Rule
To eliminate visual jarring, when an inner container sits inside an outer card, the inner radius must satisfy:
$$\text{Inner Radius} = \text{Outer Radius} - \text{Padding}$$

- **Outer Card Radius:** `12px` (`rounded-xl`)
- **Container Padding:** `16px` (`p-4`)
- **Inner Badge/Button Radius:** `6px` (`rounded-md`)

---

## 5. Atomic Component System

### Button Variants

```
+-----------------------------------------------------------------------------------+
|                                  BUTTON VARIANTS                                  |
+------------------+--------------------------------------+-------------------------+
| Variant          | Visual Appearance                    | Usage Context           |
+------------------+--------------------------------------+-------------------------+
| Primary          | Solid Indigo/Blue bg, White text     | Main call-to-action     |
| Secondary        | Outline Slate border, Dark text      | Cancel, Back, Filter    |
| Success          | Solid Emerald Green bg, White text   | Approve, QC Pass        |
| Danger           | Solid Red bg, White text             | Stop Job, QC Reject     |
+------------------+--------------------------------------+-------------------------+
```

---

## 6. Accessibility & Touch Target Standards

1. **Touch Target Size:** On tablet shop-floor interfaces, all interactive buttons, card drop targets, and checkboxes must feature a minimum physical target of **44px x 44px**.
2. **Keyboard Focus Indicators:** All interactive controls display an explicit 2px offset focus ring (`ring-2 ring-blue-500 ring-offset-2`).
3. **Color Contrast Verification:** Text combinations pass WCAG 2.1 AA with contrast ratios >= 4.5:1 for body copy and >= 3.0:1 for large display headers.

---

## 7. Revision History

| Version | Date | Description | Author |
| :--- | :--- | :--- | :--- |
| 1.0.0 | 2026-07-28 | Initial approved release of UI/UX Design Guidelines | Lead UX Architect |
