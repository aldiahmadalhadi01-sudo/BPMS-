# 12 - Deployment & Infrastructure Guide

- **Version:** 1.0.0
- **Author:** Lead DevOps Architect & BPMS Core Team
- **Status:** Approved / Single Source of Truth
- **Created Date:** 2026-07-28
- **Last Updated:** 2026-07-28
- **Related Documents:** `docs/01_PROJECT_OVERVIEW.md`, `docs/02_SYSTEM_ARCHITECTURE.md`, `docs/07_API_SPEC.md`
- **Description:** Complete specification of build automation, Google Apps Script Clasp deployment, environment variable configuration, Cloud Run static hosting, and CI/CD pipelines.

---

## Table of Contents

1. [Executive Overview](#1-executive-overview)
2. [Environment Architecture](#2-environment-architecture)
3. [Frontend Build Pipeline (React + Vite)](#3-frontend-build-pipeline-react--vite)
4. [Backend Deployment via Clasp CLI](#4-backend-deployment-via-clasp-cli)
5. [Environment Variables & Configuration (.env.example)](#5-environment-variables--configuration-envexample)
6. [CI/CD Pipeline & Automated Health Checks](#6-ci-cd-pipeline--automated-health-checks)
7. [Revision History](#7-revision-history)

---

## 1. Executive Overview

BPMS operates a decoupled deployment architecture:
- **Frontend App:** Built with Vite and served as static web assets or hosted on Cloud Run / CDN endpoints.
- **Backend Service:** Deployed to Google Apps Script (GAS) using `@google/clasp` CLI and bound to a dedicated Google Spreadsheet database.

---

## 2. Environment Architecture

```
+-----------------------------------------------------------------------------------+
|                            ENVIRONMENT ISOLATION MATRIX                           |
+------------------+------------------------------+---------------------------------+
| Environment      | Frontend Base URL            | Google Apps Script Deployment   |
+------------------+------------------------------+---------------------------------+
| Development      | `http://localhost:3000`      | Dev GAS Web App Exec URL (HEAD) |
| Staging          | `https://staging-bpms.app`   | Staging Web App Version Deployment|
| Production       | `https://bpms.company.com`   | Production Web App Version (v1.0)|
+------------------+------------------------------+---------------------------------+
```

---

## 3. Frontend Build Pipeline (React + Vite)

```bash
# 1. Install dependencies
npm ci

# 2. Run TypeScript check & linter
npm run lint

# 3. Compile production build
npm run build
```

The output build directory (`dist/`) contains optimized HTML, CSS, and JS bundles ready for deployment.

---

## 4. Backend Deployment via Clasp CLI

The Google Apps Script backend code (`backend/Code.gs`, `backend/SheetService.gs`, `backend/ActionDispatcher.gs`) is published using Clasp:

```bash
# Login to Google Cloud / Apps Script Account
npx clasp login

# Push latest local script files to GAS project
npx clasp push

# Create new immutable deployment version
npx clasp deploy --version 1.0.0 --description "Production Release v1.0.0"
```

### GAS Web App Execution Settings
- **Execute As:** `Me (Spreadsheet Owner Account)`
- **Who Has Access:** `Anyone (Protected by API Bearer Token)`

---

## 5. Environment Variables & Configuration (`.env.example`)

```env
# BPMS Client Configuration
VITE_GAS_API_URL=https://script.google.com/macros/s/AKfycbx.../exec
VITE_APP_VERSION=1.0.0
VITE_ENABLE_MOCK_DATA=false
VITE_AUTO_REFRESH_INTERVAL_MS=15000
```

---

## 6. CI/CD Pipeline & Automated Health Checks

```mermaid
flowchart LR
    Push[Git Push to Main Branch] --> LintStep[1. Run Linter & Type Check]
    LintStep --> BuildStep[2. Vite Production Build]
    BuildStep --> ValidateStep[3. Execute Architecture Validator]
    ValidateStep --> DeployGAS[4. Clasp Push & GAS Deploy]
    DeployGAS --> HealthCheck[5. Ping `system.healthCheck` API]
    HealthCheck --> Finish[Deployment Complete]
```

---

## 7. Revision History

| Version | Date | Description | Author |
| :--- | :--- | :--- | :--- |
| 1.0.0 | 2026-07-28 | Initial approved release of Deployment Guide | Lead DevOps Architect |
