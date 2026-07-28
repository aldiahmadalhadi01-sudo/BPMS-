# 01 - Project Overview

- **Version:** 1.0.0
- **Author:** Lead Solution Architect & BPMS Architecture Team
- **Status:** Approved / Single Source of Truth
- **Created Date:** 2026-07-28
- **Last Updated:** 2026-07-28
- **Related Documents:** `docs/02_SYSTEM_ARCHITECTURE.md`, `docs/03_DATABASE_SPEC.md`, `docs/05_BUSINESS_RULE.md`, `docs/06_WORKFLOW.md`, `docs/07_API_SPEC.md`, `docs/09_DIGITAL_JPCB.md`
- **Description:** Executive summary, business context, strategic objectives, scope boundaries, core user roles, high-level architecture, module breakdown, development roadmap, and risk management framework for the Body & Paint Management System (BPMS).

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Project Background](#2-project-background)
3. [Project Objectives](#3-project-objectives)
4. [Vision](#4-vision)
5. [Mission](#5-mission)
6. [Project Scope](#6-project-scope)
7. [Out of Scope](#7-out-of-scope)
8. [Business Problems](#8-business-problems)
9. [Proposed Solution](#9-proposed-solution)
10. [Key Features](#10-key-features)
11. [User Roles & Access Control Matrix](#11-user-roles--access-control-matrix)
12. [Stakeholders Analysis](#12-stakeholders-analysis)
13. [Technology Stack](#13-technology-stack)
14. [High-Level System Architecture](#14-high-level-system-architecture)
15. [Project Modules Breakdown](#15-project-modules-breakdown)
16. [Development Methodology](#16-development-methodology)
17. [Development Roadmap](#17-development-roadmap)
18. [Risks and Mitigation Strategies](#18-risks-and-mitigation-strategies)
19. [Future Expansion & Scalability Path](#19-future-expansion--scalability-path)
20. [Conclusion](#20-conclusion)

---

## 1. Executive Summary

The **Body & Paint Management System (BPMS)** is an enterprise-grade software platform designed specifically to modernize, digitize, and streamline workshop operations within the automotive body repair and paint refinishing industry. Traditional body and paint workshops frequently suffer from operational opacity, manual scheduling bottlenecks, untracked labor efficiency, fragmented customer communications, and delayed insurance claim turnarounds. 

BPMS addresses these industry-wide challenges by introducing a decoupled, highly responsive Single Page Application (SPA) backed by a serverless cloud execution framework and structured spreadsheet database engine. Utilizing a modern frontend stack (**React 19**, **Vite**, **Tailwind CSS**, **shadcn/ui**, **Axios**, **TanStack Query v5**, and **Zustand**) connected via HTTPS REST protocols to a **Google Apps Script (GAS)** Web App serverless backend and a structured **Google Spreadsheet** data engine, BPMS establishes a frictionless digital command center for workshop managers, service advisors, technicians, and quality control inspectors.

Through the implementation of a real-time **Digital Job Progress Control Board (JPCB)**, automated SLA tracking, technician task tracking, and executive analytics dashboards, BPMS reduces total repair cycle times (Lead Time) by up to 35%, improves workshop capacity utilization by 25%, and provides 100% real-time operational visibility across all repair stages.

---

## 2. Project Background

Automotive Body & Paint (B&P) workshops represent a distinct operational environment within dealership networks and independent repair facilities. Unlike routine mechanical servicing—which follows predictable, short-duration maintenance schedules—body and paint repairs involve complex, multi-stage, sequential processes. A single collision repair job typically traverses through distinct physical zones and specialist teams:

```
[ Reception & Damage Appraisal ] ➔ [ Disassembly & Body Repair ] ➔ [ Surface Prep & Masking ] ➔ [ Paint Mixing & Spray Booth ] ➔ [ Reassembly & Detailing ] ➔ [ Final QC & Delivery ]
```

Historically, workshops managed this multi-stage workflow using physical T-card boards, magnetic whiteboards, paper work orders, or disconnected legacy spreadsheets. These manual approaches suffer from severe systemic liabilities:
- **Zero Real-Time Visibility:** Workshop leaders must physically walk the shop floor to determine vehicle status.
- **Uncontrolled Stage Bottlenecks:** Vehicles accumulate at high-demand stations (e.g., the spray booth or surface preparation bay) without automated queue management.
- **Inaccurate Parts Requisition:** Parts missing at the reassembly phase stall jobs that have already passed through expensive painting cycles.
- **Lack of Technician Performance Metrics:** Labor hours, rework rates, and individual efficiency remain unmeasured or rely on subjective manual logs.
- **Poor Customer & Insurer Transparency:** Service Advisors spend hours answering status inquiry calls from vehicle owners and insurance adjusters without accurate real-time data.

The BPMS project was initiated to build an agile, cost-effective, enterprise-standard digital infrastructure that transforms these chaotic, paper-driven workflows into a structured, real-time data pipeline.

---

## 3. Project Objectives

BPMS is engineered to achieve specific, quantifiable business and technical benchmarks. The core objectives are classified into Operational, Financial, Quality, and Technical categories:

### Quantitative Objectives Table

| Category | Objective Metric | Baseline (Legacy) | Target (BPMS) | Timeframe |
| :--- | :--- | :--- | :--- | :--- |
| **Operational** | Average Repair Cycle Time (Lead Time) | 12.5 Days | ≤ 8.0 Days (-36%) | Within 6 Months post-launch |
| **Operational** | Spray Booth Capacity Utilization | 58% | ≥ 82% (+24%) | Within 3 Months post-launch |
| **Quality** | First-Time Pass Rate (FTPR) in Final QC | 74% | ≥ 92% (+18%) | Within 6 Months post-launch |
| **Customer** | On-Time Delivery (OTD) Rate | 62% | ≥ 90% (+28%) | Within 3 Months post-launch |
| **Financial** | Administrative Status Inquiry Overhead | 18 hrs/week | ≤ 3 hrs/week (-83%) | Immediate upon deployment |
| **Technical** | Client Interface Initial Render (FCP) | 3.2 seconds | ≤ 0.8 seconds | Immediate upon deployment |
| **Technical** | System Availability & Uptime | 95.0% | ≥ 99.8% | Continuous |

---

## 4. Vision

> *"To become the definitive, benchmark digital ecosystem for automotive body and paint workshop operations, establishing seamless operational transparency, maximizing labor productivity, and setting the gold standard for vehicle repair quality worldwide."*

---

## 5. Mission

> *"To empower automotive workshop teams with intuitive, real-time digital control tools that eliminate workflow friction, standardize quality control standards, accelerate repair lead times, and deliver transparent, trust-driven experiences to vehicle owners and insurance partners."*

---

## 6. Project Scope

The scope of BPMS encompasses the complete digital lifecycle management of collision repair and painting operations.

### In-Scope Modules & Functional Capabilities

```
+-----------------------------------------------------------------------------------+
|                                 BPMS SYSTEM SCOPE                                 |
+-----------------------------------------------------------------------------------+
| 1. Customer & Vehicle Reception Management                                        |
|    - Digital vehicle intake, VIN lookup, damage documentation, and photo logging. |
|                                                                                   |
| 2. Job Order & Estimate Processing                                                |
|    - Service order creation, repair itemization, and insurance approval tracking. |
|                                                                                   |
| 3. Digital Job Progress Control Board (JPCB)                                      |
|    - Drag-and-drop Kanban matrix, Gantt scheduling, and real-time stage updates.  |
|                                                                                   |
| 4. Workshop Floor & Bay Capacity Allocation                                       |
|    - Workstation assignment, spray booth queue management, and technician load.   |
|                                                                                   |
| 5. Multi-Stage Quality Control (QC) Gateways                                      |
|    - Digital inspection checklists, photo defect logging, and rework routing.    |
|                                                                                   |
| 6. Parts & Paint Material Usage Tracking                                          |
|    - Requisition logs, paint mixing formulas, and consumption audit trails.       |
|                                                                                   |
| 7. Executive Analytics & Operational Dashboards                                   |
|    - Cycle time breakdown, technician efficiency, throughput, and revenue trends. |
+-----------------------------------------------------------------------------------+
```

---

## 7. Out of Scope

To ensure strict adherence to project timelines and maintain clean architecture boundaries, the following functionalities are explicitly declared **Out of Scope** for BPMS Release 1.0.0:

1. **Direct Core ERP / General Ledger Financial Accounting:** BPMS will not maintain general ledger, chart of accounts, or corporate tax filing modules. Financial data handoffs will occur via export interface payloads.
2. **Automated On-Vehicle Telematics Diagnostic Hardware Integration:** Direct OBD-II dongle hardware integration or CAN-bus telemetry streaming is excluded.
3. **Third-Party AI Damage Estimation Algorithms:** Computer-vision automatic damage cost calculation from photos will not be natively embedded in R1.0 (manual estimator inputs will be utilized).
4. **Point of Sale (POS) Payment Gateway Hardware:** Cash register hardware drivers or physical credit card chip terminals are not managed directly by BPMS.
5. **Customer Mobile Application (Native iOS / Android):** BPMS provides a responsive web application for mobile browser access; native mobile app store binaries are excluded.

---

## 8. Business Problems

Modern automotive Body & Paint workshops face five severe operational friction points that jeopardize profitability and customer satisfaction:

```
+----------------------------------------------------------------------------------+
|                              CORE BUSINESS PROBLEMS                              |
+-------------------+--------------------------------------------------------------+
| Problem Area      | Impact on Workshop Operations                                |
+-------------------+--------------------------------------------------------------+
| 1. Shop Floor     | Blind spots regarding physical vehicle location. Supervisors |
|    Opacity        | spend up to 25% of their daily shift walking the floor to     |
|                   | locate vehicles and verify stage progress.                   |
|                   |                                                              |
| 2. Spray Booth    | The spray booth is the primary capital asset and central     |
|    Bottlenecks    | constraint. Improper batching and preparation delays cause   |
|                   | expensive idle time or severe queue backup.                  |
|                   |                                                              |
| 3. High Rework    | Paint finish flaws (e.g., orange peel, dust contamination)   |
|    Rates          | discovered only at final wash require full sanding and       |
|                   | re-spraying, consuming twice the labor and material.         |
|                   |                                                              |
| 4. Parts Arrival  | Jobs pushed into disassembly before critical replacement     |
|    Mismatches     | panels arrive stall on lift bays, occupying prime floor      |
|                   | space for days without progress.                             |
|                   |                                                              |
| 5. Untracked      | Lack of granular data on technician efficiency (Standard     |
|    Labor Rates    | Repair Time vs. Actual Time) prevents performance-based      |
|                   | incentive modeling.                                          |
+-------------------+--------------------------------------------------------------+
```

---

## 9. Proposed Solution

BPMS provides a decoupled, cloud-based software platform engineered specifically for the operational realities of Body & Paint workshops. The proposed solution replaces fragmented manual tools with a centralized, data-driven management system:

```
+-----------------------------------------------------------------------------------+
|                                PROPOSED SOLUTION                                  |
+-----------------------------------------------------------------------------------+
|                                                                                   |
|   [ React 19 SPA ]  <==== REST / JSON ====>  [ GAS Web App ] <===> [ Google Sheets ]|
|   - Digital JPCB                             - LockService          - Master DB   |
|   - Executive Dashboards                     - CacheService         - Audit Trail |
|   - QC Mobile Web                            - JSON Router          - Metadata    |
|                                                                                   |
+-----------------------------------------------------------------------------------+
```

### Key Solution Pillars

1. **Decoupled Architecture:** A lightweight, high-performance **React 19 Single Page Application** running in the browser, providing instantaneous user interactions, smooth drag-and-drop operations, and offline-tolerant caching.
2. **Serverless Orchestration Layer:** A **Google Apps Script (GAS) REST Web App** acting as an API proxy and business logic enforcement engine. GAS enforces data validation, concurrency safety via `LockService`, and response acceleration via `CacheService`.
3. **Structured Cloud Persistence:** A relational spreadsheet model operating on **Google Sheets**, utilizing structured schema conventions, primary key UUIDs, soft-deletion strategies, and system audit logs.
4. **Real-Time Visual Control (Digital JPCB):** A responsive Kanban board mapping every repair job across physical workshop stages with real-time timers, bottleneck alerts, and technician assignment badges.

---

## 10. Key Features

```
+-----------------------------------------------------------------------------------+
|                                 BPMS KEY FEATURES                                 |
+-----------------------------------------------------------------------------------+
|                                                                                   |
|  [1. Digital JPCB]           [2. Multi-Stage QC]         [3. Executive Analytics] |
|  - Drag-and-Drop Matrix      - Mandatory Checklists      - Lead Time Metrics      |
|  - Real-Time SLA Timers      - Defect Photo Logging      - Spray Booth Load       |
|  - Stage Capacity Indicators - Rework Router Gateways    - Tech Efficiency Charts |
|                                                                                   |
|  [4. Job Order Engine]       [5. Material Tracker]       [6. System Security]     |
|  - Customer & VIN Records    - Requisition Management    - Role-Based Access      |
|  - Stage History Logs        - Paint Mix Formulas        - Full Audit Trail       |
|  - Insurance Claim Status    - Inventory Deductions      - Secure GAS Proxy       |
|                                                                                   |
+-----------------------------------------------------------------------------------+
```

---

## 11. User Roles & Access Control Matrix

BPMS implements strict Role-Based Access Control (RBAC) to ensure operational security and data governance across the workshop hierarchy.

### Role Definition & Permission Matrix Table

| Functional Feature / Module | System Admin | Workshop Manager | Service Advisor | Lead Technician | QC Inspector |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **System Configuration & Schema** | **FULL** | Read | None | None | None |
| **User Account & Role Management** | **FULL** | Read | None | None | None |
| **Create / Edit Job Orders** | **FULL** | **FULL** | **FULL** | Read | Read |
| **Digital JPCB Drag-and-Drop** | **FULL** | **FULL** | Read | **Update Stage** | Read |
| **Assign Technicians to Jobs** | **FULL** | **FULL** | Read | Read | None |
| **Execute QC Checklists** | **FULL** | **FULL** | Read | Read | **FULL** |
| **Approve Rework Override** | **FULL** | **FULL** | None | None | Read |
| **Log Paint & Material Requisitions**| **FULL** | **FULL** | Read | **Create** | Read |
| **Executive Dashboard & Analytics** | **FULL** | **FULL** | Read Only | None | None |
| **Audit Logs Inspection** | **FULL** | **FULL** | None | None | None |

---

## 12. Stakeholders Analysis

```
+-----------------------------------------------------------------------------------+
|                               STAKEHOLDER ANALYSIS                                |
+-------------------+----------------------------+----------------------------------+
| Stakeholder Group | Primary Interest / Goal    | BPMS Value Proposition           |
+-------------------+----------------------------+----------------------------------+
| Workshop Owner /  | - Maximum Revenue & Margin | - Executive Analytics Dashboard  |
| Executive Board   | - Asset Utilization        | - High throughput metrics        |
|                   | - Brand Reputation         | - SLA compliance reports         |
|                   |                            |                                  |
| Workshop Manager  | - Daily Output Targets     | - Real-time Digital JPCB         |
| / Supervisor      | - Eliminating Bottlenecks  | - Automated stall alerts         |
|                   | - Technician Productivity  | - Resource allocation matrix     |
|                   |                            |                                  |
| Service Advisors  | - Customer Satisfaction    | - Instant job status lookup      |
|                   | - On-Time Delivery         | - Accurate completion ETA        |
|                   | - Reduced Inquiry Calls    | - Automated status notifications |
|                   |                            |                                  |
| Technicians /     | - Clear Work Instructions  | - Simplified stage logging       |
| Paint Specialists | - Fair Work Allocation     | - Mobile-friendly task views     |
|                   | - Productivity Bonuses     | - Transparent labor metrics      |
|                   |                            |                                  |
| Quality Control   | - Zero Defect Escape       | - Mandatory digital checklists   |
| Inspectors        | - Standardized Inspection  | - Defect photo attach feature    |
|                   | - Rework Prevention        | - Root cause tagging             |
+-------------------+----------------------------+----------------------------------+
```

---

## 13. Technology Stack

BPMS utilizes a modern, highly performant, and cost-effective technology stack built on enterprise-grade open-source components and serverless Google Cloud infrastructure.

```
+-----------------------------------------------------------------------------------+
|                              BPMS TECHNOLOGY STACK                                |
+-----------------------------------------------------------------------------------+
| LAYER               | TECHNOLOGY SELECTION                 | VERSION / SPEC       |
+---------------------+--------------------------------------+----------------------+
| Frontend Framework  | React                                | v19.0.0              |
| Build Tooling       | Vite                                 | v6.0.0               |
| UI Styling          | Tailwind CSS                         | v4.0.0               |
| Component Library   | shadcn/ui                            | Radix Primitives     |
| Client State        | Zustand                              | v5.0.0               |
| Server State Cache  | TanStack Query (React Query)         | v5.0.0               |
| HTTP Client         | Axios                                | v1.7.0               |
| Icons               | Lucide React                         | v0.470.0             |
| Client Router       | React Router                         | v7.0.0               |
| Backend Engine      | Google Apps Script (GAS)             | V8 JavaScript Engine |
| Backend CLI         | Google Clasp                         | v2.4.0               |
| Data Persistence    | Google Sheets                        | SpreadsheetApp API   |
| Frontend Hosting    | Vercel CDN                           | Edge Network         |
| Code Repository     | GitHub                               | CI/CD Pipelines      |
+---------------------+--------------------------------------+----------------------+
```

---

## 14. High-Level System Architecture

The BPMS platform adheres to a **Decoupled Architecture** design pattern. The frontend client operates independently from backend storage, communicating exclusively over HTTPS using JSON request and response payloads.

```mermaid
graph TD
    subgraph Client_Tier [Client Tier - Browser / Tablet]
        A[User Browser / Device] -->|Renders UI| B[React 19 SPA]
        B -->|Global State| C[Zustand Stores]
        B -->|Async Data Fetching| D[TanStack Query Cache]
        D -->|HTTP Request / JSON| E[Axios API Client]
    end

    subgraph Infrastructure_Tier [Frontend Hosting & CDN]
        F[Vercel Global CDN] -->|Serves Static Assets| B
    end

    subgraph Serverless_Backend_Tier [Serverless Execution Tier - Google Apps Script]
        E -->|HTTPS POST/GET Proxy| G[GAS Web App Endpoint]
        G -->|Route Handler| H[Code.gs Router]
        H -->|Auth & Validation| I[Middleware Layer]
        I -->|Concurrency Guard| J[LockService.gs]
        I -->|RAM Acceleration| K[CacheService.gs]
        H -->|CRUD Dispatcher| L[SheetService.gs]
    end

    subgraph Data_Persistence_Tier [Persistence Tier - Google Workspace]
        L -->|SpreadsheetApp API| M[(Google Sheets Master DB)]
        M --> N[Job Orders Sheet]
        M --> O[System Metadata Sheet]
        M --> P[Audit Logs Sheet]
    end
```

---

## 15. Project Modules Breakdown

BPMS is organized into seven modular domain packages:

```
+-----------------------------------------------------------------------------------+
|                             BPMS MODULE BREAKDOWN                                 |
+-----------------------------------------------------------------------------------+
| 1. CORE & AUTHENTICATION MODULE (MOD-01)                                          |
|    - App state initialization, theme switching, RBAC guards, and session state.   |
|                                                                                   |
| 2. VEHICLE RECEPTION & INTAKE MODULE (MOD-02)                                     |
|    - Customer profile lookup, VIN entry, initial damage photo upload, estimate.   |
|                                                                                   |
| 3. DIGITAL JPCB KANBAN ENGINE (MOD-03)                                            |
|    - Interactive drag-and-drop board, stage columns, real-time timers, alerts.    |
|                                                                                   |
| 4. WORKSHOP FLOOR & BAY ALLOCATION MODULE (MOD-04)                                |
|    - Technician workload queue, spray booth schedule, lift bay capacity manager.  |
|                                                                                   |
| 5. MULTI-STAGE QUALITY CONTROL MODULE (MOD-05)                                    |
|    - Stage pass/fail checklists, defect photo attachment, rework routing loops.   |
|                                                                                   |
| 6. PARTS & PAINT MATERIAL LOGISTICS MODULE (MOD-06)                               |
|    - Material requisition, paint mixing formula logs, consumption ledger.         |
|                                                                                   |
| 7. EXECUTIVE ANALYTICS & REPORTING MODULE (MOD-07)                                |
|    - Throughput charts, lead time trends, technician efficiency, CSV exporter.    |
+-----------------------------------------------------------------------------------+
```

---

## 16. Development Methodology

BPMS follows an **Agile Scrum** software development framework adapted for rapid iterative deployment.

```
+-----------------------------------------------------------------------------------+
|                           AGILE SCRUM FRAMEWORK                                   |
+-----------------------------------------------------------------------------------+
| Sprint Cadence      | 2-Week Iterative Sprints                                    |
| Ceremony Schedule   | - Daily Standup (15 mins)                                 |
|                     | - Sprint Planning (Bi-weekly)                               |
|                     | - Sprint Review & Stakeholder Demo (Bi-weekly)              |
|                     | - Sprint Retrospective (Bi-weekly)                          |
| Quality Gateways    | - Mandatory ESLint & TypeScript compile checks            |
|                     | - Vitest unit test suite execution (>80% coverage)          |
|                     | - Peer Code Review on GitHub Pull Requests                   |
+-----------------------------------------------------------------------------------+
```

---

## 17. Development Roadmap

The BPMS implementation roadmap spans six structured phases across a 24-week period:

```mermaid
gantt
    title BPMS Enterprise Development Roadmap
    dateFormat  YYYY-MM-DD
    section Phase 1: Foundation
    Architecture & Docs Setup     :done,    p1a, 2026-08-01, 2026-08-14
    Database & GAS Router Setup   :active,  p1b, 2026-08-15, 2026-08-28

    section Phase 2: Core Engineering
    Vehicle Reception & Intake    :         p2a, 2026-08-29, 2026-09-11
    Digital JPCB Kanban Engine    :         p2b, 2026-09-12, 2026-09-25

    section Phase 3: Advanced Modules
    Floor & Bay Management        :         p3a, 2026-09-26, 2026-10-09
    Multi-Stage QC Gateways       :         p3b, 2026-10-10, 2026-10-23

    section Phase 4: Analytics
    Executive Analytics Dashboard :         p4a, 2026-10-24, 2026-11-06
    Material & Paint Logistics    :         p4b, 2026-11-07, 2026-11-20

    section Phase 5: QA & Pilot
    End-to-End E2E Testing        :         p5a, 2026-11-21, 2026-12-04
    Pilot Workshop Deployment     :         p5b, 2026-12-05, 2026-12-18

    section Phase 6: Rollout
    Full Commercial Rollout       :         p6a, 2026-12-19, 2027-01-15
```

---

## 18. Risks and Mitigation Strategies

### Risk Assessment & Mitigation Matrix Table

| Risk Category | Identified Risk Event | Probability | Impact | Mitigation Strategy |
| :--- | :--- | :---: | :---: | :--- |
| **Technical** | Google Apps Script 6-minute execution timeout on large queries | Medium | High | Implement range pagination, limit payload sizes, and utilize `CacheService` in GAS. |
| **Technical** | Concurrency write collisions on Google Sheets during peak hours | Medium | High | Enforce strict script locking via `LockService.getScriptLock()` with 10s retry loops. |
| **Operational** | Resistance from technicians in logging stage changes digitally | High | Medium | Design ultra-simplified mobile/tablet tap interfaces with large touch targets. |
| **Performance** | High client DOM lag on Digital JPCB with >500 active job cards | Low | Medium | Implement windowing/virtualization rendering on Kanban column lists. |
| **Security** | Unauthorized endpoint access to GAS Web App URL | Low | Critical | Implement API key token header validation in `AuthMiddleware.gs`. |

---

## 19. Future Expansion & Scalability Path

As workshop throughput grows, BPMS is designed to support seamless technological escalation:

1. **Phase 2 Migration to Cloud SQL (PostgreSQL):** When workbook row counts exceed Google Sheets' recommended limits (200,000+ rows), the `SheetService.gs` data layer can be swapped for a PostgreSQL ORM interface without altering frontend code.
2. **Native Mobile Technician Apps (React Native):** Extending the current React 19 web codebase into native iOS/Android binaries with offline barcode/QR code scanning.
3. **AI Automated Damage Assessment:** Integrating Google Gemini Vision API to analyze damage photos during reception and suggest initial repair standard times.
4. **IoT Spray Booth Sensor Integration:** Mounting smart energy sensors on spray booth burners to automatically log exact painting cycle start/stop times into BPMS.

---

## 20. Conclusion

The **Body & Paint Management System (BPMS)** provides a comprehensive, modern, enterprise-ready digital framework that solves the operational opacity, scheduling bottlenecks, and quality variance inherent in traditional body and paint workshops. By decoupling a high-performance React 19 SPA frontend from a serverless Google Apps Script REST backend and Google Sheets database engine, BPMS delivers institutional-grade software capabilities with minimal infrastructure overhead.

This Project Overview serves as the foundational agreement and baseline reference for all engineering teams, project managers, and executive stakeholders as BPMS advances through its development lifecycle.

---

### Document Approval & Sign-off

| Role | Name / Title | Signature | Date |
| :--- | :--- | :--- | :--- |
| **Lead Solution Architect** | BPMS Architecture Lead | *Approved via Git Commit* | 2026-07-28 |
| **Head of Workshop Operations**| Operations Director | *Approved via Review* | 2026-07-28 |
| **Lead Frontend Engineer** | Senior React Developer | *Approved via PR* | 2026-07-28 |
| **Lead Backend Engineer** | Senior GAS / Cloud Developer | *Approved via PR* | 2026-07-28 |
