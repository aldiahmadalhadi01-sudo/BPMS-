# 14 - Coding Standards & Style Guide

- **Version:** 1.0.0
- **Author:** Lead Frontend Engineer & BPMS Core Team
- **Status:** Approved / Single Source of Truth
- **Created Date:** 2026-07-28
- **Last Updated:** 2026-07-28
- **Related Documents:** `docs/02_SYSTEM_ARCHITECTURE.md`, `docs/08_UI_GUIDELINE.md`, `docs/13_TESTING.md`
- **Description:** Code conventions, TypeScript practices, React 19 component architecture, Tailwind CSS rules, and Google Apps Script conventions for BPMS codebase.

---

## Table of Contents

1. [Executive Overview](#1-executive-overview)
2. [TypeScript Conventions & Strict Type Safety](#2-typescript-conventions--strict-type-safety)
3. [React 19 Component Architecture & Custom Hooks](#3-react-19-component-architecture--custom-hooks)
4. [Tailwind CSS & Styling Rules](#4-tailwind-css--styling-rules)
5. [Google Apps Script JavaScript Conventions](#5-google-apps-script-javascript-conventions)
6. [ESLint & Prettier Configuration Rules](#6-eslint--prettier-configuration-rules)
7. [Revision History](#7-revision-history)

---

## 1. Executive Overview

The BPMS codebase demands high readability, modularity, strict type safety, and zero structural bloat. All software engineering contributions must conform to these conventions.

---

## 2. TypeScript Conventions & Strict Type Safety

1. **No `any` Types:** Explicitly define type contracts in `src/types/` for all entities, props, state objects, and API parameters.
2. **Top-Level Named Imports:** All imports must reside at top-of-file. Never destructure inline inside module definitions.
3. **Standard Enums:** Use standard `enum` declarations (e.g., `enum JobStatus { REGISTERED = 'REGISTERED' }`). Avoid `const enum`.

---

## 3. React 19 Component Architecture & Custom Hooks

1. **Single Responsibility Files:** Extract sub-components into dedicated files under `src/components/`. Never place entire application flows inside `App.tsx`.
2. **Custom Hook Data Fetching:** Encapsulate API communication inside custom hooks (e.g., `useJobs()`, `useJpcbBoard()`).
3. **useEffect Dependency Hygiene:** Never include unmemoized objects or functions in dependency arrays. Use primitive values (strings, numbers, booleans).

---

## 4. Tailwind CSS & Styling Rules

1. **Utility Classes Only:** Default to Tailwind CSS classes. Inline `style` attributes are strictly prohibited.
2. **Responsive Prefix Ordering:** Order utility classes from mobile base to large screens (`w-full md:w-1/2 lg:w-1/3`).
3. **Design Tokens:** Use semantic color tokens (`bg-slate-50`, `text-slate-900`, `border-blue-500`).

---

## 5. Google Apps Script JavaScript Conventions

1. **V8 Runtime Features:** Use modern ES6+ syntax (`const`/`let`, arrow functions, template literals) supported by GAS V8 engine.
2. **Global Namespace Protection:** Organize GAS functions into class modules or service objects (e.g., `SheetService.gs`, `JobController.gs`).
3. **Defensive Logging:** Wrap all sheet operational queries in `try/catch` blocks and log errors to `LOG_ACTIVITY`.

---

## 6. ESLint & Prettier Configuration Rules

```json
{
  "extends": [
    "eslint:recommended",
    "plugin:@typescript-eslint/recommended",
    "plugin:react-hooks/recommended"
  ],
  "rules": {
    "@typescript-eslint/no-explicit-any": "error",
    "react-hooks/rules-of-hooks": "error",
    "react-hooks/exhaustive-deps": "warn"
  }
}
```

---

## 7. Revision History

| Version | Date | Description | Author |
| :--- | :--- | :--- | :--- |
| 1.0.0 | 2026-07-28 | Initial approved release of Coding Standards Guide | Lead Frontend Engineer |
