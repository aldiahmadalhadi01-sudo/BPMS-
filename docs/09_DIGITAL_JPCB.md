# 09 - Digital JPCB (Job Control Board) Specification

- **Version:** 1.0.0
- **Author:** Lead Workshop Operations Architect & BPMS Team
- **Status:** Approved / Single Source of Truth
- **Created Date:** 2026-07-28
- **Last Updated:** 2026-07-28
- **Related Documents:** `docs/01_PROJECT_OVERVIEW.md`, `docs/04_BUSINESS_RULE.md`, `docs/06_WORKFLOW.md`, `docs/08_UI_GUIDELINE.md`
- **Description:** Complete functional and technical specification for the Digital Job Progress Control Board (JPCB), real-time Kanban/Gantt timeline views, drag-and-drop mechanics, stage validation gates, and shop-floor visual alert systems.

---

## Table of Contents

1. [Executive Overview](#1-executive-overview)
2. [JPCB Architecture & Floor Visibility Objectives](#2-jpcb-architecture--floor-visibility-objectives)
3. [Board View Modes (Kanban vs. Gantt Timeline)](#3-board-view-modes-kanban-vs-gantt-timeline)
4. [Anatomy of the Digital Job Card](#4-anatomy-of-the-digital-job-card)
5. [Drag-and-Drop Interaction & Validation Gate Sequence](#5-drag-and-drop-interaction--validation-gate-sequence)
6. [Real-Time Sync, Polling, & Performance Optimization](#6-real-time-sync-polling--performance-optimization)
7. [Revision History](#7-revision-history)

---

## 1. Executive Overview

The **Digital Job Progress Control Board (JPCB)** serves as the central operational nerve center of the BPMS workshop. Replacing traditional physical magnetic whiteboards, the Digital JPCB provides real-time, visual tracking of every active repair vehicle across all 6 repair stages (`DISASSEMBLY`, `BODY_REPAIR`, `SURFACE_PREP`, `SPRAY_BOOTH`, `REASSEMBLY`, `FINAL_QC`).

---

## 2. JPCB Architecture & Floor Visibility Objectives

```
+---------------------------------------------------------------------------------------------------+
|                               DIGITAL JPCB VISUAL MANAGEMENT GRID                                 |
+-------------------+-------------------+-------------------+-------------------+-------------------+
| RECEPTION (BUFFER)| DISASSEMBLY (BAY) | BODY REPAIR (BAY) | SPRAY BOOTH (1-3) | FINAL QC & WASH   |
+-------------------+-------------------+-------------------+-------------------+-------------------+
| [ WO-2026-0041 ]  | [ WO-2026-0038 ]  | [ WO-2026-0029 ]  | [ WO-2026-0012 ]  | [ WO-2026-0008 ]  |
| Camry - Silver    | Civic - Black     | Fortuner - White  | Pajero - Red      | Yaris - Yellow    |
| Priority: NORMAL  | Priority: REWORK  | Priority: NORMAL  | Priority: EMERGENCY| Priority: NORMAL |
| SLA: 85% Elapsed  | SLA: OVERDUE! ⚠️   | SLA: 40% Elapsed  | SLA: 95% Elapsed  | SLA: PASS         |
+-------------------+-------------------+-------------------+-------------------+-------------------+
```

### Key Operational Objectives
1. **Immediate Bottleneck Detection:** Instantly spot stage capacity overloads (e.g., 8 cars waiting for Spray Booth).
2. **SLA Breach Visual Alerts:** Cards dynamically turn yellow (80% SLA elapsed), red (100% SLA elapsed), or flash red borders (150% overdue).
3. **Stoppage Visibility:** Jobs on `WAITING_PARTS` or `WAITING_INSURANCE` display clear lock icons and pause timers.

---

## 3. Board View Modes (Kanban vs. Gantt Timeline)

### 1. Stage Kanban View (Default)
Organizes active jobs into 6 vertical process columns plus Buffer and Delivery lanes. Supports quick filtering by Service Advisor, Technician, Insurance Provider, and Priority Level.

### 2. Gantt Timeline View
Plots repair jobs horizontally against a hourly/daily time grid. Enables Workshop Supervisors to inspect scheduled Spray Booth oven cycles, identify overlapping bay assignments, and balance technician workloads.

---

## 4. Anatomy of the Digital Job Card

```
+-----------------------------------------------------------------------+
|  [WO-2026-0042]                           [EMERGENCY 🚨] [WAIT PARTS ⏸️]|
|  Toyota Fortuner - Metallic Black (B 1234 CDG)                        |
|  -------------------------------------------------------------------  |
|  👨‍🔧 Tech: Budi Santoso               📍 Bay: Spray Booth #2          |
|  ⏱️ Stage SLA: 02h 45m / 03h 00m      [▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░] 85%          |
|  📦 Parts: 4/5 Delivered             📋 QC Status: PENDING           |
+-----------------------------------------------------------------------+
```

---

## 5. Drag-and-Drop Interaction & Validation Gate Sequence

Moving a job card between columns triggers the **Dual-Gate Validation Protocol**:

```mermaid
flowchart TD
    DragCard[User Drags Card to Next Stage Column] --> ClientCheck{Client Validation Gate}
    ClientCheck -- Allowed Roles? -- NO --> RejectClient[Toast: Unauthorized Role]
    ClientCheck -- Valid State Machine Step? -- NO --> RejectState[Toast: Cannot Jump Stages]
    ClientCheck -- YES --> PromptModal[Open Stage Confirmation Modal]
    
    PromptModal --> UserInput[Select Bay & Technician]
    UserInput --> ServerDispatch[Dispatch `job.updateStage` API]
    ServerDispatch --> ServerGate{Server Validation Gate}
    
    ServerGate -- Check QC Passed? -- NO --> RejectServer[Error 422: QC Gate Unpassed]
    ServerGate -- Check Bay Capacity? -- NO --> RejectCap[Error 422: Bay Occupancy Full]
    ServerGate -- YES --> CommitDB[Update Sheet DB & Broadcast State]
    CommitDB --> OptimisticSuccess[Animate Card into Column]
```

---

## 6. Real-Time Sync, Polling, & Performance Optimization

1. **Background Sync Protocol:** The React client polls `job.getJobs` every **15 seconds**.
2. **Optimistic UI Updates:** Card drags immediately update the local React state, reverting with an error toast if server confirmation fails.
3. **DOM Virtualization:** For workshops with 100+ active jobs, Kanban columns utilize `@tanstack/react-virtual` to ensure 60 FPS scrolling and zero lag.

---

## 7. Revision History

| Version | Date | Description | Author |
| :--- | :--- | :--- | :--- |
| 1.0.0 | 2026-07-28 | Initial approved release of Digital JPCB Specification | Lead Workshop Architect |
