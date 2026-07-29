# 11 - Authentication & Access Control Specification

- **Version:** 1.0.0
- **Author:** Lead Security Architect & BPMS Core Team
- **Status:** Approved / Single Source of Truth
- **Created Date:** 2026-07-28
- **Last Updated:** 2026-07-28
- **Related Documents:** `docs/01_PROJECT_OVERVIEW.md`, `docs/02_SYSTEM_ARCHITECTURE.md`, `docs/07_API_SPEC.md`
- **Description:** Complete security architecture, Google Workspace OAuth 2.0 / JWT token protocols, session persistence, and Role-Based Access Control (RBAC) permission matrix for BPMS.

---

## Table of Contents

1. [Executive Overview](#1-executive-overview)
2. [Authentication Architecture & Protocols](#2-authentication-architecture--protocols)
3. [User Role Hierarchy](#3-user-role-hierarchy)
4. [Role-Based Access Control (RBAC) Permission Matrix](#4-role-based-access-control-rbac-permission-matrix)
5. [Token Session Management & Inactivity Lifecycles](#5-token-session-management--inactivity-lifecycles)
6. [Revision History](#6-revision-history)

---

## 1. Executive Overview

The **Body & Paint Management System (BPMS)** employs a Zero-Trust, Role-Based Access Control (RBAC) framework to safeguard workshop operational data, financial records, and administrative controls. Every user action is authenticated and authorized at both the React client routing tier and the Google Apps Script API endpoint layer.

---

## 2. Authentication Architecture & Protocols

```
+-----------------------------------------------------------------------------------+
|                        AUTHENTICATION & TOKEN ISSUANCE FLOW                       |
+-----------------------------------------------------------------------------------+
|                                                                                   |
|  [ User ] ──► Enter Credentials / Google SSO ──► [ AuthController.gs ]           |
|                                                            │                      |
|                                                            ▼                      |
|  [ Local Storage ] ◄── Return Signed JWT Token ◄── Verify Hash against `MASTER`   |
|         │                                                                         |
|         ▼                                                                         |
|  Include `Authorization: Bearer <token>` in every API Request Envelope            |
|                                                                                   |
+-----------------------------------------------------------------------------------+
```

---

## 3. User Role Hierarchy

```
+-----------------------------------------------------------------------------------+
|                             SYSTEM USER ROLE HIERARCHY                            |
+-------------------+-------------------+-------------------------------------------+
| Role Identifier   | Display Title     | Scope of Operational Authority            |
+-------------------+-------------------+-------------------------------------------+
| `SYSTEM_ADMIN`    | System Admin      | Full system access, configuration & master|
| `WORKSHOP_MGR`    | Workshop Manager  | Executive oversight, overrides & reports  |
| `SERVICE_ADVISOR` | Service Advisor   | Customer intake, estimates & gate passes  |
| `GROUP_HEAD`      | Production Foreman| Technician & stall assignments, JPCB mgmt |
| `TECHNICIAN`      | Body/Paint Tech   | Stage check-in/out, parts requests        |
| `QC_INSPECTOR`    | Quality Inspector | Multi-point checklist sign-off & rework   |
+-------------------+-------------------+-------------------------------------------+
```

---

## 4. Role-Based Access Control (RBAC) Permission Matrix

| Operational Capability | `SYSTEM_ADMIN` | `WORKSHOP_MGR` | `SERVICE_ADVISOR` | `GROUP_HEAD` | `TECHNICIAN` | `QC_INSPECTOR` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **View Digital JPCB Board** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Create Vehicle Intake** | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Edit Repair Estimate** | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Assign Tech & Bay** | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ |
| **Start / Stop Stage Time**| ✅ | ✅ | ❌ | ✅ | ✅ | ❌ |
| **Submit QC Inspection** | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ |
| **Requisition Spare Parts**| ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| **Generate Gate Pass** | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| **View Executive Dashboard**| ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Modify Master Settings** | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |

---

## 5. Token Session Management & Inactivity Lifecycles

1. **Token Expiration:** JWT session tokens remain valid for **8 hours** (matching a single shop-floor shift).
2. **Inactivity Auto-Logout:** Client app automatically clears session tokens and returns to the login screen after **60 minutes** of zero mouse/touch input.
3. **Token Revocation:** User logout invalidates token stored in client storage and logs session termination in `LOG_ACTIVITY`.

---

## 6. Revision History

| Version | Date | Description | Author |
| :--- | :--- | :--- | :--- |
| 1.0.0 | 2026-07-28 | Initial approved release of Authentication Spec | Lead Security Architect |
