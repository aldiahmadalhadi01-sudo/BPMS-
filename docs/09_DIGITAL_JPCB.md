# 09 - Digital JPCB (Job Control Board) Specification

- **Version:** 1.0.0
- **Author:** BPMS Architecture Team
- **Status:** Draft / Specification Template
- **Created Date:** 2026-07-28
- **Last Updated:** 2026-07-28
- **Related Documents:** `docs/05_BUSINESS_RULE.md`, `docs/06_WORKFLOW.md`, `docs/08_UI_GUIDELINE.md`
- **Description:** Functional and technical specifications for the Digital Job Progress Control Board (JPCB), real-time Kanban/timeline views, drag-and-drop stage updates, and workshop floor visual management.

---

## Table of Contents

- [Purpose](#purpose)
- [Scope](#scope)
- [Overview](#overview)
- [Detailed Sections](#detailed-sections)
  - [1. Digital JPCB Objectives & Floor Visibility](#1-digital-jpcb-objectives--floor-visibility)
  - [2. Board Views (Kanban Columns vs. Gantt Timeline)](#2-board-views-kanban-columns-vs-gantt-timeline)
  - [3. Job Card Component & Visual Badges](#3-job-card-component--visual-badges)
  - [4. Stage Transition Interactivity & Validation Gates](#4-stage-transition-interactivity--validation-gates)
  - [5. Auto-Refresh & Real-Time Sync Strategy](#5-auto-refresh--real-time-sync-strategy)
- [Technical Notes](#technical-notes)
- [References](#references)
- [Revision History](#revision-history)

---

## Purpose

> TODO: Describe the purpose of the Digital JPCB document in detailing the primary workshop management interface.

---

## Scope

> TODO: Define scope covering the visual board layout, card interactivity, technician assignment controls, and status sync.

---

## Overview

> TODO: Provide a summary of the Digital JPCB replacing physical magnetic boards with a digital, real-time visual control panel.

---

## Detailed Sections

### 1. Digital JPCB Objectives & Floor Visibility

> TODO: Detail goals: bottleneck identification, cycle time monitoring, stage capacity management, and visual alerting.

### 2. Board Views (Kanban Columns vs. Gantt Timeline)

> TODO: Outline column definitions (WIP by stage), filtering capabilities (by technician, bay, priority, insurance type), and view toggles.

### 3. Job Card Component & Visual Badges

> TODO: Detail card layout: Job ID, Vehicle Model, Color Code Badge, Technician Avatar, Elapsed Stage Time, Delay Indicator, Parts Status Icon.

### 4. Stage Transition Interactivity & Validation Gates

> TODO: Specify drag-and-drop mechanics, confirmation modals, mandatory checklist popups before stage advance, and constraint checks.

### 5. Auto-Refresh & Real-Time Sync Strategy

> TODO: Detail polling intervals (e.g. 15s background query), optimistic UI updates, conflict resolution, and stale data indicators.

---

## Technical Notes

> TODO: Detail performance optimizations for rendering large card counts (virtualization / windowing), drag-and-drop library integration (@hello-pangea/dnd or dnd-kit).

---

## References

> TODO: Link to Lean manufacturing JPCB guidelines, Japanese Kaizen workshop standards, and UI prototype screens.

---

## Revision History

| Version | Date | Description | Author |
| :--- | :--- | :--- | :--- |
| 1.0.0 | 2026-07-28 | Initial document template creation | BPMS Architecture Team |
