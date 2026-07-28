# 02 - System Architecture Specification

- **Version:** 1.0.0
- **Author:** Lead Solution Architect & BPMS Architecture Team
- **Status:** Approved / Single Source of Truth
- **Created Date:** 2026-07-28
- **Last Updated:** 2026-07-28
- **Related Documents:** `docs/01_PROJECT_OVERVIEW.md`, `docs/03_DATABASE_SPEC.md`, `docs/07_API_SPEC.md`, `docs/11_AUTHENTICATION.md`, `docs/12_DEPLOYMENT.md`
- **Description:** Enterprise system architecture design, structural topology, component breakdown, layered architecture, communication flows, data persistence strategy, security controls, folder organization, and deployment infrastructure for the Body & Paint Management System (BPMS).

---

## Table of Contents

1. [Executive Architectural Summary](#1-executive-architectural-summary)
2. [System Context Diagram (C4 Level 1)](#2-system-context-diagram-c4-level-1)
3. [Container & Component Diagram (C4 Level 2 & 3)](#3-container--component-diagram-c4-level-2--3)
4. [Layered Architecture Pattern](#4-layered-architecture-pattern)
5. [Frontend Architecture (React 19 SPA)](#5-frontend-architecture-react-19-spa)
6. [Backend Architecture (Google Apps Script REST Web App)](#6-backend-architecture-google-apps-script-rest-web-app)
7. [Spreadsheet Database Architecture](#7-spreadsheet-database-architecture)
8. [End-to-End Communication Flow](#8-end-to-end-communication-flow)
9. [Authentication & Authorization Flow](#9-authentication--authorization-flow)
10. [Error Handling & Resilience Strategy](#10-error-handling--resilience-strategy)
11. [Logging & Auditing Strategy](#11-logging--auditing-strategy)
12. [Project Directory & File Structure](#12-project-directory--file-structure)
13. [Deployment Topology Diagram](#13-deployment-topology-diagram)
14. [Technology Decision Rationale](#14-technology-decision-rationale)
15. [Scalability & Future Migration Path](#15-scalability--future-migration-path)
16. [Technical Notes & Architectural Constraints](#16-technical-notes--architectural-constraints)
17. [References](#17-references)
18. [Revision History](#18-revision-history)

---

## 1. Executive Architectural Summary

The **Body & Paint Management System (BPMS)** is structured around a **Decoupled Serverless Architecture** pattern. To maximize operational responsiveness, eliminate server maintenance costs, and ensure zero-downtime deployment, the application isolates the user interface from backend execution and data storage.

### Primary Architectural Pillars

1. **Client Tier (Browser SPA):** Built with **React 19**, **Vite**, **Tailwind CSS**, **shadcn/ui**, **Axios**, **TanStack Query v5**, and **Zustand**. The frontend operates as a static Single Page Application (SPA) hosted on Vercel's global CDN Edge network.
2. **Execution Tier (Serverless Micro-Backend):** Powered by a **Google Apps Script (GAS) V8 REST Web App**. GAS receives HTTPS JSON requests, validates auth tokens, applies business rules, manages concurrency locks, and queries the data layer.
3. **Persistence Tier (Relational Spreadsheet Engine):** Built on **Google Sheets**, abstracting workbook tabs into relational tables with primary key UUIDs, structured indexing, foreign key lookups, and immutable audit logging.

```
+-----------------------------------------------------------------------------------+
|                            BPMS DECOUPLED ARCHITECTURE                            |
+-----------------------------------------------------------------------------------+
|                                                                                   |
|  [ Client Layer ]          [ Transport / API ]         [ Persistence Engine ]     |
|  React 19 + Vite    ===>   HTTPS REST / JSON   ===>    Google Apps Script         |
|  Tailwind CSS              Zustand / Query             Google Sheets Master DB    |
|  Hosted on Vercel          Proxy Middleware            LockService + CacheService |
|                                                                                   |
+-----------------------------------------------------------------------------------+
```

---

## 2. System Context Diagram (C4 Level 1)

The C4 System Context diagram illustrates how BPMS interacts with human actors, external insurance platforms, and Google Workspace cloud infrastructure.

```mermaid
graph TD
    subgraph Primary_Users [Workshop Personnel & External Users]
        U1[Workshop Manager / Director]
        U2[Service Advisor]
        U3[Body / Paint Technician]
        U4[Quality Control Inspector]
        U5[Insurance Adjuster / Customer]
    end

    subgraph BPMS_System_Boundary [Body & Paint Management System - BPMS]
        BPMS[BPMS Platform<br/>React 19 SPA + GAS REST API]
    end

    subgraph External_Cloud_Services [Google Cloud & External Ecosystem]
        GWS[(Google Sheets Database)]
        GAS[Google Apps Script Runtime]
        VCL[Vercel CDN Edge Network]
        INS[Insurance Claim Systems / Email Gateways]
    end

    U1 -->|Monitors KPIs & Schedules| BPMS
    U2 -->|Creates Orders & Updates Status| BPMS
    U3 -->|Logs Task Stage Progress| BPMS
    U4 -->|Executes QC Checklists| BPMS
    U5 -->|Views Repair Status Updates| BPMS

    BPMS -->|Delivers Static SPA Assets| VCL
    BPMS -->|Executes REST Requests| GAS
    GAS -->|Reads / Writes Structured Data| GWS
    BPMS -.->|Exports Claim Statements| INS
```

---

## 3. Container & Component Diagram (C4 Level 2 & 3)

The Container diagram details the internal software containers and internal module interactions across Client, Execution, and Storage boundaries.

```mermaid
graph TB
    subgraph Client_Container [Client Container - React 19 SPA]
        UI_View[UI Page Components<br/>Overview, JPCB, QC, Analytics]
        UI_Comp[UI Primitive Components<br/>shadcn/ui, Cards, Buttons, Modals]
        UI_State[Global State Management<br/>Zustand AppContext]
        UI_Query[Server State & Caching<br/>TanStack Query v5]
        UI_HTTP[HTTP Transport Client<br/>Axios Adapter]
        
        UI_View --> UI_Comp
        UI_View --> UI_State
        UI_View --> UI_Query
        UI_Query --> UI_HTTP
    end

    subgraph CDN_Container [Distribution Container]
        Vercel[Vercel Global CDN]
        Vercel -->|Deploys Bundle| UI_View
    end

    subgraph Backend_Container [Backend Execution Container - GAS REST Web App]
        GAS_Route[HTTP Dispatcher Router<br/>doGet / doPost]
        GAS_Auth[Auth & Permission Middleware<br/>TokenValidator]
        GAS_Biz[Business Logic Controllers<br/>Job, Tech, QC, Inventory Controllers]
        GAS_Lock[Concurrency Lock Manager<br/>LockService.gs]
        GAS_Cache[In-Memory RAM Cache<br/>CacheService.gs]
        GAS_Sheet[Sheet Storage Access Layer<br/>SheetService.gs]

        GAS_Route --> GAS_Auth
        GAS_Auth --> GAS_Biz
        GAS_Biz --> GAS_Lock
        GAS_Biz --> GAS_Cache
        GAS_Biz --> GAS_Sheet
    end

    subgraph Storage_Container [Data Persistence Container - Google Workspace]
        Sheet_Jobs[(Jobs & Vehicles Sheet)]
        Sheet_Meta[(_sys_metadata Sheet)]
        Sheet_Logs[(_sys_audit_logs Sheet)]

        GAS_Sheet --> Sheet_Jobs
        GAS_Sheet --> Sheet_Meta
        GAS_Sheet --> Sheet_Logs
    end

    UI_HTTP -->|HTTPS POST JSON Payload| GAS_Route
```

---

## 4. Layered Architecture Pattern

BPMS strictly follows a **4-Tier Clean Layered Architecture** pattern, enforcing unidirectional data flow and strict separation of concerns.

```
+-----------------------------------------------------------------------------------+
|                           4-TIER LAYERED ARCHITECTURE                             |
+-----------------------------------------------------------------------------------+
| 1. PRESENTATION LAYER (Client Browser)                                            |
|    - React 19 Components, Tailwind CSS Layouts, shadcn/ui Primitives, Pages       |
|                                                                                   |
| 2. APPLICATION & STATE LAYER (Client Engine)                                      |
|    - React Router v7, Zustand Stores, TanStack Query v5, Custom Hooks             |
|                                                                                   |
| 3. DOMAIN & BUSINESS LOGIC LAYER (Serverless Backend)                             |
|    - GAS Action Controllers, Auth Middleware, LockService Concurrency Guards      |
|                                                                                   |
| 4. PERSISTENCE & DATA LAYER (Spreadsheet Engine)                                  |
|    - SheetService Data Access Layer, Range Query Engine, Google Sheets Master DB   |
+-----------------------------------------------------------------------------------+
```

### Layer Interaction Matrix

| Architecture Layer | Core Responsibilities | Key Technologies Used |
| :--- | :--- | :--- |
| **Presentation Layer** | User interaction, view rendering, responsiveness, accessibility | React 19, Tailwind CSS, Lucide Icons |
| **Application State Layer** | Async API queries, client caching, modal state, route guards | TanStack Query v5, Zustand, Axios |
| **Domain Logic Layer** | SLA calculations, QC gate enforcement, token checks, locking | Google Apps Script (V8), LockService |
| **Persistence Layer** | Sheet range mapping, CRUD operations, indexing, audit trailing | Google Sheets, SheetService.gs |

---

## 5. Frontend Architecture (React 19 SPA)

The frontend architecture is engineered for instant responsiveness, modularity, and high developer ergonomics.

```mermaid
graph TD
    subgraph Frontend_Architecture [React 19 Frontend Architecture]
        Main[main.tsx Entry Point] --> App[App.tsx Root]
        App --> Router[AppRoutes.tsx Router]
        Router --> Layout[MainLayout.tsx]

        subgraph Component_Tree [UI View Hierarchy]
            Layout --> OverviewPage[OverviewPage.tsx]
            Layout --> ArchitecturePage[ArchitecturePage.tsx]
            Layout --> BackendDocsPage[BackendDocsPage.tsx]
            Layout --> FrontendDocsPage[FrontendDocsPage.tsx]
            Layout --> DatabaseDocsPage[DatabaseDocsPage.tsx]
        end

        subgraph State_Management [Dual State Engine]
            Zustand[Zustand Stores<br/>UI Theme, Sidebar, Modals]
            Query[TanStack Query Cache<br/>Jobs, Technicians, QC Logs]
        end

        subgraph API_Integration [HTTP Communications]
            Axios[Axios Base Client<br/>src/services/api.ts]
            Env[Config Environment<br/>src/config/env.ts]
        end

        Component_Tree --> State_Management
        State_Management --> Axios
        Axios --> Env
    end
```

---

## 6. Backend Architecture (Google Apps Script REST Web App)

The backend operates within Google's V8 Apps Script engine, functioning as an HTTP JSON Web App.

```mermaid
graph LR
    subgraph GAS_Backend_Internal [GAS REST Web App Execution]
        Request[Incoming HTTPS Request] --> DoPost[doPost / doGet Entry]
        DoPost --> Router[JSON RPC Action Router]
        
        Router -->|Action Validation| AuthGuard[AuthMiddleware.gs]
        AuthGuard -->|Valid Token| Controller[Action Controllers]
        
        subgraph Controllers [Domain Logic Execution]
            Controller --> JobCtrl[JobController.gs]
            Controller --> QCCtrl[QCController.gs]
            Controller --> TechCtrl[TechController.gs]
        end

        Controllers --> Lock[LockService.gs Guard]
        Lock --> Cache[CacheService.gs Check]
        Cache --> DataAccess[SheetService.gs]
        DataAccess --> SheetDB[(Google Sheets DB)]
    end
```

---

## 7. Spreadsheet Database Architecture

Google Sheets serves as a structured database engine utilizing relational abstraction patterns.

```
+-----------------------------------------------------------------------------------+
|                        SPREADSHEET DATABASE TABLE SCHEMA                          |
+-----------------------------------------------------------------------------------+
| Master Workbook: BPMS_MASTER_DATABASE.xlsx                                        |
|                                                                                   |
| [1] Jobs_Table           -> Primary Job Orders, VIN, Status, SLA Timers          |
| [2] Customers_Table      -> Customer Profiles, Contact Info, Insurance Policy     |
| [3] Technicians_Table    -> Technician Roster, Skills, Current Assigned Bay       |
| [4] QC_Inspections_Table -> Checklist Pass/Fail Results, Defect Photos           |
| [5] Inventory_Table      -> Paint & Parts Requisitions, Usage Ledger              |
| [6] _sys_metadata        -> System Configuration Key-Value Pairs                 |
| [7] _sys_audit_logs      -> Immutable System Activity Audit Trail                 |
+-----------------------------------------------------------------------------------+
```

---

## 8. End-to-End Communication Flow

The sequence diagram below details a full request-response execution loop when a user drags a Job Card to a new stage on the Digital JPCB.

```mermaid
sequenceDiagram
    autonumber
    actor User as Workshop Supervisor
    participant UI as JPCB Kanban UI (React 19)
    participant Query as TanStack Query Cache
    participant Axios as Axios API Service
    participant GAS as GAS Web App Router
    participant Lock as GAS LockService
    participant Sheet as Google Sheets Master DB

    User->>UI: Drag Job Card to 'Spray Booth' Stage
    UI->>Query: Optimistic UI State Update (Immediate Render)
    UI->>Axios: POST /exec { action: 'updateJobStage', payload: { jobId, newStage } }
    Axios->>GAS: Send HTTPS POST Request
    GAS->>Lock: Acquire Script Lock (Wait max 10s)
    Lock-->>GAS: Lock Granted
    GAS->>Sheet: Read Jobs Sheet & Find Row Index by UUID
    Sheet-->>GAS: Row Located
    GAS->>Sheet: Update Stage Column & Timestamp
    Sheet-->>GAS: Write Confirmation
    GAS->>Lock: Release Script Lock
    GAS-->>Axios: Return 200 OK { success: true, data: updatedJob }
    Axios-->>Query: Confirm Mutation & Invalidate Stale Caches
    Query-->>UI: Re-sync UI with Server State
```

---

## 9. Authentication & Authorization Flow

BPMS provides secure token-based authentication enforced at the API proxy layer.

```mermaid
sequenceDiagram
    autonumber
    actor User as User / Service Advisor
    participant UI as Login Page (React 19)
    participant Store as Zustand Auth Store
    participant GAS as GAS Auth Middleware
    participant Sheet as Users Sheet

    User->>UI: Enter Username & Password
    UI->>GAS: POST { action: 'login', credentials }
    GAS->>Sheet: Query User Credentials & Password Hash
    Sheet-->>GAS: Return Matched User Profile
    GAS->>GAS: Validate Password Hash & Generate Auth Token
    GAS-->>UI: Return Auth Token + Role Permissions
    UI->>Store: Save Auth Token in Session Storage
    UI->>User: Redirect to Digital JPCB Dashboard
```

---

## 10. Error Handling & Resilience Strategy

BPMS enforces multi-tiered error boundaries and automated retry policies to guarantee operational resilience.

```
+-----------------------------------------------------------------------------------+
|                            ERROR HANDLING PIPELINE                                |
+-----------------------------------------------------------------------------------+
| 1. UI LAYER BOUNDARY (ErrorBoundary.tsx)                                          |
|    - Catches React component render crashes and displays elegant recovery UI.     |
|                                                                                   |
| 2. API TRANSPORT LAYER (api.ts Interceptors)                                      |
|    - Axios interceptors catch HTTP 4xx/5xx responses and execution timeouts.      |
|    - Applies exponential backoff retry policy (Max 3 retries).                    |
|                                                                                   |
| 3. SERVERLESS BACKEND LAYER (Code.gs Exception Handler)                           |
|    - Wraps all controller handlers in try/catch blocks.                           |
|    - Catches LockService timeouts and formats uniform JSON error envelopes.        |
+-----------------------------------------------------------------------------------+
```

---

## 11. Logging & Auditing Strategy

Every transaction, state mutation, and administrative override is logged into an immutable database audit sheet.

### System Audit Log Schema (`_sys_audit_logs`)

| Column Name | Data Type | Description | Example Value |
| :--- | :--- | :--- | :--- |
| `log_id` | String (UUID) | Unique identifier for audit record | `log-9823-41a2` |
| `timestamp` | String (ISO-8601) | Exact UTC timestamp of activity | `2026-07-28T07:40:42.000Z` |
| `actor_id` | String (UUID) | User account executing the action | `usr-Advisor-04` |
| `actor_role` | String (Enum) | User role during execution | `SERVICE_ADVISOR` |
| `action_name` | String (Enum) | Specific API action invoked | `UPDATE_JOB_STAGE` |
| `target_entity` | String (Enum) | Entity table modified | `JOBS` |
| `target_id` | String (UUID) | Specific record modified | `job-2026-8819` |
| `previous_state`| JSON String | Snapshot of data before change | `{"stage": "PREPARATION"}` |
| `new_state` | JSON String | Snapshot of data after change | `{"stage": "SPRAY_BOOTH"}` |
| `ip_address` | String | Client remote IP address | `180.252.12.94` |

---

## 12. Project Directory & File Structure

The codebase adheres to a modular, scalable directory design separating frontend components, backend Apps Script sources, documentation, and database specifications.

```
bpms-starter-kit/
├── .env.example                     # Environment variable declarations template
├── .gitignore                        # Git exclusion rules
├── AGENTS.md                         # Agent workspace instructions
├── GEMINI.md                         # Gemini model specific instructions
├── README.md                         # Repository documentation overview
├── components.json                   # shadcn/ui configuration manifest
├── index.html                        # Vite HTML entry point
├── metadata.json                     # AI Studio applet metadata & permissions
├── package.json                      # Node dependencies and build scripts
├── postcss.config.js                 # PostCSS styling pipeline config
├── tailwind.config.js                # Tailwind CSS design token configuration
├── tsconfig.json                     # TypeScript compiler settings
├── vite.config.ts                    # Vite build configuration
│
├── backend/                          # Google Apps Script Backend Sources
│   ├── appsscript.json               # GAS deployment manifest
│   ├── clasp.json                    # Google Clasp CLI configuration
│   └── src/                          # GAS Backend Source Code
│       ├── Code.gs                   # Entry router (doGet / doPost)
│       ├── config/                   # Configuration & constants (.gs)
│       ├── controllers/              # Domain Controllers (.gs)
│       ├── middleware/               # Auth & CORS Middleware (.gs)
│       └── services/                 # Lock, Cache, & Sheet Services (.gs)
│
├── database/                         # Database Schema & Initial Data
│   ├── google-sheets-schema.json     # Master JSON schema definition
│   └── seed-data.json                # Starter database seed content
│
├── docs/                             # Official Project Documentation (15 Docs)
│   ├── 01_PROJECT_OVERVIEW.md        # Project Overview & Executive Strategy
│   ├── 02_SYSTEM_ARCHITECTURE.md     # System Architecture Specification
│   ├── 03_DATABASE_SPEC.md           # Database Schema Specification
│   ├── 04_ERD.md                     # Entity Relationship Diagrams
│   ├── 05_BUSINESS_RULE.md           # Business Validation & SLA Rules
│   ├── 06_WORKFLOW.md                # Operational Workflows & BPMN Maps
│   ├── 07_API_SPEC.md                # REST API Endpoint Contract
│   ├── 08_UI_GUIDELINE.md            # Design System & UI/UX Standards
│   ├── 09_DIGITAL_JPCB.md            # Digital Job Control Board Specification
│   ├── 10_DASHBOARD.md               # Executive Analytics & KPIs
│   ├── 11_AUTHENTICATION.md          # Auth & Role-Based Access Control
│   ├── 12_DEPLOYMENT.md              # Deployment Pipelines & DevOps
│   ├── 13_TESTING.md                 # QA Testing Strategy & Vitest Suite
│   ├── 14_CODING_STANDARD.md         # Coding Standards & Style Guide
│   └── 15_CHANGELOG.md               # Version History & Release Notes
│
├── public/                           # Static Public Assets
│   └── favicon.ico                   # Application favicon
│
├── scripts/                          # Build & Architectural Validation Scripts
│   └── validate-structure.js         # Automated directory validator
│
├── src/                              # Frontend Source Code (React 19)
│   ├── App.tsx                       # Root App Component
│   ├── main.tsx                      # Vite React mounting entry
│   ├── index.css                     # Global Tailwind CSS entry
│   ├── assets/                       # SVG Vectors & Brand Assets
│   ├── components/                   # React Components
│   │   ├── architecture/             # Architecture Diagram Components
│   │   ├── common/                   # Reusable ErrorBoundaries, Headers, Footers
│   │   ├── layout/                   # MainLayout, Sidebar, Navigation
│   │   └── ui/                       # shadcn/ui Atomic Primitives (Button, Badge, Card)
│   ├── config/                       # Client Constants & Env Access
│   ├── context/                      # React Context Stores
│   ├── hooks/                        # Custom React Hooks
│   ├── pages/                        # Page View Components (Overview, Docs, Architecture)
│   ├── routes/                       # React Router AppRoutes
│   ├── services/                     # Axios API Service Layer
│   └── types/                        # TypeScript Interface Declarations
│
└── testing/                          # Test Suite Directory
    └── unit/                         # Unit & Component Test Cases (*.test.ts)
```

---

## 13. Deployment Topology Diagram

The deployment diagram illustrates the physical distribution of software artifacts across Vercel Edge CDN, Google Apps Script serverless environment, and Google Workspace cloud storage.

```mermaid
graph TD
    subgraph Client_Environment [Client Device / Browser Engine]
        Browser[Modern Web Browser<br/>Chrome, Edge, Safari, Mobile Web]
    end

    subgraph Vercel_CDN_Infrastructure [Vercel CDN Global Edge Network]
        EdgeNode[Edge Server Node]
        StaticAssets[React 19 SPA Static Distribution<br/>HTML, JS, CSS, Vector Assets]
        EdgeNode --> StaticAssets
    end

    subgraph Google_Cloud_Infrastructure [Google Cloud / Google Workspace Platform]
        GAS_Deployment[Google Apps Script Executable<br/>Deployment ID: AKfycbx...]
        GAS_V8[GAS V8 Execution Context]
        
        SheetDB[(Google Spreadsheet Master DB<br/>Spreadsheet ID: 1BxiM...)]
        
        GAS_Deployment --> GAS_V8
        GAS_V8 --> SheetDB
    end

    Browser -->|1. Fetch SPA Bundle| EdgeNode
    Browser -->|2. HTTPS REST Calls| GAS_Deployment
```

---

## 14. Technology Decision Rationale

The table below outlines the architectural rationale behind key technology selections for BPMS.

| Technology Choice | Evaluated Alternatives | Rationale & Enterprise Benefits |
| :--- | :--- | :--- |
| **React 19 + Vite** | Angular v18, Vue 3, Next.js | Provides superior render speed, minimal bundle sizes, high developer ergonomics, and native component modularity. |
| **Tailwind CSS v4** | Styled Components, Bootstrap | Zero-runtime CSS extraction, utility-first design consistency, and rapid mobile responsiveness. |
| **Zustand & TanStack Query** | Redux Toolkit, MobX | Complete separation of local UI state (Zustand) from asynchronous server caching (TanStack Query) without boilerplate code. |
| **Google Apps Script REST API**| Express / Node.js, AWS Lambda | Eliminates cloud server costs, provides native zero-auth bindings to Google Sheets API, and requires zero DevOps maintenance. |
| **Google Sheets Database** | PostgreSQL, MongoDB | Provides instant data visibility to non-technical managers, requires zero database hosting fees, and supports flexible spreadsheet views. |

---

## 15. Scalability & Future Migration Path

While Google Sheets and Google Apps Script provide a zero-cost, maintenance-free foundation for Release 1.0, BPMS includes a built-in migration path for high-volume enterprise expansion:

```
+-----------------------------------------------------------------------------------+
|                            SCALABILITY MIGRATION PATH                             |
+-----------------------------------------------------------------------------------+
| PHASE 1: STARTER KIT (Current Architecture)                                       |
| - Google Sheets DB + Google Apps Script REST Web App + React 19 SPA               |
| - Supports: Up to 5 Workshops, ~5,000 active jobs/year                            |
|                                                                                   |
| PHASE 2: HYBRID ENTERPRISE (Growth Stage)                                         |
| - Cloud SQL (PostgreSQL) + Node.js / Express Server on Cloud Run                  |
| - React 19 Frontend remains 100% UNCHANGED (Swaps API Base URL)                  |
| - Supports: Up to 50 Workshops, ~100,000 active jobs/year                         |
+-----------------------------------------------------------------------------------+
```

---

## 16. Technical Notes & Architectural Constraints

1. **Google Apps Script Timeout Limit:** Individual GAS execution triggers cap at **6 minutes**. All API actions are engineered for fast processing (< 1.5 seconds) using batch range reads.
2. **Spreadsheet Lock Management:** To prevent concurrent row overwrite issues during high-volume periods, `LockService.getScriptLock()` is applied to all mutating operations.
3. **CORS Headers in GAS:** Google Apps Script Web Apps automatically execute a 302 redirect on HTTPS calls. The Axios client adapter handles redirect tracking seamlessly.

---

## 17. References

- [React 19 Documentation](https://react.dev/)
- [Google Apps Script V8 Runtime Guide](https://developers.google.com/apps-script/guides/v8)
- [TanStack Query v5 Architecture](https://tanstack.com/query/latest)
- [Tailwind CSS v4 Specification](https://tailwindcss.com/)
- [Vite Documentation](https://vitejs.dev/)

---

## 18. Revision History

| Version | Date | Description | Author |
| :--- | :--- | :--- | :--- |
| 1.0.0 | 2026-07-28 | Initial system architecture specification release | BPMS Architecture Team |
