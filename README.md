# BPMS (Body & Paint Management System) - Enterprise Starter Kit Architecture

> **Production-Ready Starter Kit for BPMS**  
> Built with React 19, Vite, Tailwind CSS, TanStack Query v5, Zustand, React Hook Form, Zod, and Google Apps Script REST API backend integrated with Google Spreadsheet database.

---

## 📌 Project Overview

**BPMS (Body & Paint Management System)** is an enterprise architecture blueprint designed for automotive body and paint workshop operation management. This starter kit provides a modular, scalable, and decoupled architecture separating the React frontend SPA from a serverless Google Apps Script REST backend backed by Google Sheets.

This codebase contains **pure architectural scaffolding, reusable design system components, typed hooks, API clients, testing setup, and backend templates**. It contains **no business logic, no CRUD mutations, no simulated mock databases, and no hardcoded domain features**.

---

## 🛠️ Technology Stack

| Layer | Technology | Version / Spec | Description |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | React | `19.0.x` | Functional components with Hooks |
| **Build Tool & Bundler** | Vite | `6.x` | Lightning fast ESM HMR build engine |
| **Routing** | React Router | `7.x` | Client-side routing with layouts |
| **Styling** | Tailwind CSS | `4.x` | Utility-first CSS engine |
| **UI Primitive Library** | shadcn/ui | Standard | Accessible UI primitives & design tokens |
| **State Management** | Zustand | `5.x` | Light, reactive global store |
| **Data Fetching / Cache**| TanStack Query | `5.x` | Server-state caching & automatic refetching |
| **Form Management** | React Hook Form | `7.x` | Performance-focused form state validation |
| **Schema Validation** | Zod | `3.x` | TypeScript-first schema declaration |
| **HTTP Client** | Axios | `1.x` | Promise-based HTTP client with interceptors |
| **Backend API** | Google Apps Script | ES2022 (V8) | Serverless REST API Web App |
| **Database** | Google Sheets | SpreadsheetApp | Structured tabular storage |
| **Deployment** | Vercel & GAS | Cloud | Frontend on Vercel, API on Google Apps Script |

---

## 📁 Repository Structure

```
bpms-v1/
├── .github/                  # GitHub Actions CI/CD Workflows
│   └── workflows/            # CI, Vercel & GAS deployment pipelines
├── docs/                     # Comprehensive System Documentation
│   ├── ARCHITECTURE.md       # Enterprise System Design & Sequence Diagrams
│   ├── DATABASE_SCHEMA.md    # Google Sheets Table Definitions & Indexes
│   ├── API_SPECIFICATION.md  # REST API Contract Specifications
│   ├── DEVOPS_GUIDE.md       # Deployment & Environment Configuration
│   └── CODING_STANDARDS.md   # Architectural Rules & SOLID Guidelines
├── database/                 # Google Sheets Database Blueprints
│   ├── google-sheets-schema.json # JSON Database Schema Blueprint
│   ├── initial-seed.js       # Spreadsheet Initialization & Formatting script
│   └── README.md             # Database Maintenance Guide
├── backend/                  # Google Apps Script Serverless Backend
│   ├── appscript/            # GAS Entry Points (Code.gs, appsscript.json)
│   ├── services/             # SheetService, CacheService, LockService
│   ├── helpers/              # Utils.gs, Validator.gs
│   ├── middleware/           # AuthMiddleware.gs, ErrorHandler.gs
│   ├── config/               # Config.gs Settings
│   └── README.md             # Apps Script Backend Setup Guide
├── frontend/                 # Frontend Reference Copy & Assets
│   └── README.md             # SPA Architecture & Guide
├── src/                      # Active React 19 Frontend Source
│   ├── api/                  # Axios & GAS REST API Client Setup
│   ├── assets/               # System Logotypes & Vector Visuals
│   ├── components/           # Atomic Design Primitives & Scaffolding
│   ├── config/               # Validated Environment & System Constants
│   ├── context/              # React Context Providers
│   ├── hooks/                # Custom React & TanStack Query Hooks
│   ├── layouts/              # Main Layout & Auth Layout Shells
│   ├── pages/                # Architecture Explorer Views & Documentation
│   ├── routes/               # React Router Configuration
│   ├── services/             # Storage & REST Service Abstractions
│   ├── store/                # Zustand Global Stores
│   ├── styles/               # Tailwind CSS Base & Theme Directives
│   ├── types/                # Strict TypeScript Interfaces & Schemas
│   └── utils/                # Helper Utility Functions
├── prompts/                  # AI Coding Agent Prompts & Engineering Templates
├── testing/                  # Vitest & Playwright Test Harness
└── scripts/                  # DevOps, Validation & Deployment Scripts
```

---

## ⚡ Quick Start & Development

### 1. Requirements
- Node.js >= 18.0.0
- npm >= 9.0.0

### 2. Environment Setup
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

### 3. Installation
Install frontend dependencies:
```bash
npm install
```

### 4. Run Development Server
Start Vite dev server on port `3000`:
```bash
npm run dev
```

### 5. Type Checking & Verification
Validate TypeScript types:
```bash
npm run lint
```

### 6. Production Build
Compile for production deployment:
```bash
npm run build
```

---

## 🚀 Deployment

### Frontend (Vercel)
1. Push project repository to GitHub.
2. Import repository into Vercel Dashboard.
3. Configure Environment Variables (`VITE_GAS_API_URL`, `VITE_GAS_API_KEY`).
4. Set Build Command: `npm run build` and Output Directory: `dist`.

### Backend (Google Apps Script)
1. Install Clasp CLI: `npm install -g @google/clasp`.
2. Login to Google: `clasp login`.
3. Push script code from `backend/`: `clasp push`.
4. Deploy Web App with Execute as "Me" and Access as "Anyone".

---

## 📜 License
Licensed under the Apache License, Version 2.0. See [LICENSE](LICENSE) for details.
