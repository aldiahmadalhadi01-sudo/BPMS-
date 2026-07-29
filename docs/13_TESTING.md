# 13 - Testing Strategy & Quality Assurance

- **Version:** 1.0.0
- **Author:** Lead QA Architect & BPMS Core Team
- **Status:** Approved / Single Source of Truth
- **Created Date:** 2026-07-28
- **Last Updated:** 2026-07-28
- **Related Documents:** `docs/04_BUSINESS_RULE.md`, `docs/07_API_SPEC.md`, `docs/14_CODING_STANDARD.md`
- **Description:** Complete testing strategy, unit test suite specifications, API contract mocking, E2E user scenario verification, and code coverage targets.

---

## Table of Contents

1. [Executive Overview](#1-executive-overview)
2. [Testing Pyramid & Quality Coverage Benchmarks](#2-testing-pyramid--quality-coverage-benchmarks)
3. [Unit Testing Suite (Vitest & React Testing Library)](#3-unit-testing-suite-vitest--react-testing-library)
4. [API Contract & Integration Testing (MSW)](#4-api-contract--integration-testing-msw)
5. [End-to-End (E2E) Scenario Testing (Playwright)](#5-end-to-end-e2e-scenario-testing-playwright)
6. [Structure & Architecture Validation Scripts](#6-structure--architecture-validation-scripts)
7. [Revision History](#7-revision-history)

---

## 1. Executive Overview

To guarantee zero regression across mission-critical repair workflows, BPMS enforces a comprehensive **Multi-Layered Testing Pyramid**. All business rules, state transition mechanics, and API contracts defined in `04_BUSINESS_RULE.md` and `07_API_SPEC.md` must possess corresponding automated test coverage.

---

## 2. Testing Pyramid & Quality Coverage Benchmarks

```
+-----------------------------------------------------------------------------------+
|                            TESTING PYRAMID BENCHMARKS                             |
+-------------------+-------------------+-------------------+-----------------------+
| Test Level        | Primary Tooling   | Target Coverage   | Execution Frequency   |
+-------------------+-------------------+-------------------+-----------------------+
| Architecture      | Node Validator    | 100% Core Paths   | Every Git Commit / PR |
| Validation        | (`validate-...`)  |                   |                       |
|                   |                   |                   |                       |
| Unit Tests        | Vitest / RTL      | >= 85% Code       | Every Build           |
|                   |                   | 100% Business Rules                   |
|                   |                   |                   |                       |
| API Contract      | MSW / Axios Mock  | 100% Action Types | Pre-Deployment        |
|                   |                   |                   |                       |
| End-to-End (E2E)  | Playwright        | Critical Paths    | Nightly Regression    |
+-------------------+-------------------+-------------------+-----------------------+
```

---

## 3. Unit Testing Suite (Vitest & React Testing Library)

Unit tests focus on isolated business rules, date calculators, SLA percentage math, and atomic React component rendering:

```typescript
// Example: testing/unit/businessRules.test.ts
import { describe, it, expect } from 'vitest';
import { calculateSlaProgress } from '../../src/utils/slaCalculator';

describe('BR-OD-001 / SLA Calculator', () => {
  it('should calculate correct SLA percentage elapsed', () => {
    const startTime = new Date('2026-07-28T08:00:00Z').getTime();
    const currentTime = new Date('2026-07-28T10:00:00Z').getTime(); // 2 hours
    const targetMinutes = 180; // 3 hours

    const progress = calculateSlaProgress(startTime, currentTime, targetMinutes);
    expect(progress.percentElapsed).toBe(66.67);
    expect(progress.isWarning).toBe(false);
  });
});
```

---

## 4. API Contract & Integration Testing (MSW)

Using **Mock Service Worker (MSW)**, integration tests simulate Google Apps Script backend responses to verify `ApiResponse<T>` envelope handling and error state recovery without network side-effects.

---

## 5. End-to-End (E2E) Scenario Testing (Playwright)

Key E2E User Scenarios:
1. **Intake to JPCB Transition:** SA creates a new vehicle intake -> verifies job card appears in JPCB Reception buffer.
2. **QC Gate Enforcement:** Inspector submits failed QC item -> verifies card routes back to previous stage column with rework badge.
3. **Delivery & Gate Pass:** SA inputs payment confirmation -> verifies digital gate pass PDF generation.

---

## 6. Structure & Architecture Validation Scripts

BPMS includes a custom architecture validator (`scripts/validate-structure.js`) that automatically inspects directory structures, documentation completeness, and file naming conventions before every build.

```bash
# Run structure validation script
node scripts/validate-structure.js
```

---

## 7. Revision History

| Version | Date | Description | Author |
| :--- | :--- | :--- | :--- |
| 1.0.0 | 2026-07-28 | Initial approved release of Testing Strategy | Lead QA Architect |
