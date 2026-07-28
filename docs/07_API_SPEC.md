# 07 - API Specification

- **Version:** 1.0.0
- **Author:** BPMS Architecture Team
- **Status:** Draft / Specification Template
- **Created Date:** 2026-07-28
- **Last Updated:** 2026-07-28
- **Related Documents:** `docs/02_SYSTEM_ARCHITECTURE.md`, `docs/11_AUTHENTICATION.md`
- **Description:** Complete REST API endpoint contract specification, request/response payload schemas, error codes, and HTTP transport guidelines for Google Apps Script Web App API.

---

## Table of Contents

- [Purpose](#purpose)
- [Scope](#scope)
- [Overview](#overview)
- [Detailed Sections](#detailed-sections)
  - [1. API Design Principles & Base URLs](#1-api-design-principles--base-urls)
  - [2. Standard Request Envelope & Headers](#2-standard-request-envelope--headers)
  - [3. Standard Response Envelope (ApiResponse<T>)](#3-standard-response-envelope-apiresponset)
  - [4. Endpoint Catalog (Health, Jobs, JPCB, Techs, Inventory)](#4-endpoint-catalog-health-jobs-jpcb-techs-inventory)
  - [5. Error Codes & Exception Handling](#5-error-codes--exception-handling)
- [Technical Notes](#technical-notes)
- [References](#references)
- [Revision History](#revision-history)

---

## Purpose

> TODO: Describe the purpose of the API Specification in defining contract agreements between client and backend.

---

## Scope

> TODO: Define all REST endpoints, actions, input parameters, and output structures supported by the GAS REST API.

---

## Overview

> TODO: Provide an overview of the REST API model using Google Apps Script `doGet` and `doPost` routing dispatchers.

---

## Detailed Sections

### 1. API Design Principles & Base URLs

> TODO: Detail JSON RPC style action dispatching over HTTP POST/GET, CORS requirements, and base URL configuration.

### 2. Standard Request Envelope & Headers

> TODO: Specify request payload shape (`{ action: string, payload: object, meta: object }`) and HTTP content headers.

### 3. Standard Response Envelope (ApiResponse<T>)

> TODO: Document uniform response structure (`{ success: boolean, data: T, error: ApiError, meta: ApiMeta }`).

### 4. Endpoint Catalog (Health, Jobs, JPCB, Techs, Inventory)

> TODO: Detail request parameters, payload types, and response examples for all API actions (`healthCheck`, `getJobs`, `updateJobStage`, etc.).

### 5. Error Codes & Exception Handling

> TODO: Categorize error codes (`UNAUTHORIZED`, `INVALID_ACTION`, `LOCK_TIMEOUT`, `SHEET_NOT_FOUND`, `VALIDATION_ERROR`).

---

## Technical Notes

> TODO: Document CORS handling quirks with Google Apps Script redirects (302 responses), fetch options, and payload size limits.

---

## References

> TODO: Add links to OpenAPI / Swagger export files and TypeScript interface definitions (`src/types/api.ts`).

---

## Revision History

| Version | Date | Description | Author |
| :--- | :--- | :--- | :--- |
| 1.0.0 | 2026-07-28 | Initial document template creation | BPMS Architecture Team |
