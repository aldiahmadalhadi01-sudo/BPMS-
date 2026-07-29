# 07 - REST API Specification

- **Version:** 1.0.0
- **Author:** Lead API Architect & BPMS Core Team
- **Status:** Approved / Single Source of Truth
- **Created Date:** 2026-07-28
- **Last Updated:** 2026-07-28
- **Related Documents:** `docs/01_PROJECT_OVERVIEW.md`, `docs/02_SYSTEM_ARCHITECTURE.md`, `docs/03_DATABASE_SPEC.md`, `docs/05_BUSINESS_RULE.md`, `docs/11_AUTHENTICATION.md`
- **Description:** Complete REST API specification for the Body & Paint Management System (BPMS). Defines authentication, URI endpoints, HTTP methods, request/response bodies, validation schemas, error handling, pagination, filtering, sorting, API versioning, and enterprise security guardrails.

---

## Table of Contents

1. [Executive Overview](#1-executive-overview)
2. [API Architecture & Transport Rules](#2-api-architecture--transport-rules)
3. [Versioning Strategy](#3-versioning-strategy)
4. [Authentication & Security](#4-authentication--security)
5. [Standard Request & Response Envelopes](#5-standard-request--response-envelopes)
6. [HTTP Status Codes & Standard Error Codes](#6-http-status-codes--standard-error-codes)
7. [Pagination, Filtering, & Sorting Standards](#7-pagination-filtering--sorting-standards)
8. [API Endpoint Catalog](#8-api-endpoint-catalog)
   - [8.1 Authentication Endpoints](#81-authentication-endpoints)
   - [8.2 Customer Management Endpoints](#82-customer-management-endpoints)
   - [8.3 Vehicle Management Endpoints](#83-vehicle-management-endpoints)
   - [8.4 Repair Order & JPCB Endpoints](#84-repair-order--jpcb-endpoints)
   - [8.5 Quality Control (QC) Endpoints](#85-quality-control-qc-endpoints)
   - [8.6 Parts & Inventory Requisition Endpoints](#86-parts--inventory-requisition-endpoints)
   - [8.7 Delivery & Gate Pass Endpoints](#87-delivery--gate-pass-endpoints)
   - [8.8 System & Health Endpoints](#88-system--health-endpoints)
9. [Revision History](#9-revision-history)

---

## 1. Executive Overview

The **Body & Paint Management System (BPMS)** REST API provides standardized, secure, and predictable programmatic access to all workshop operations. Designed for high-frequency shop-floor tablet interactions, digital Kanban JPCB updates, parts requisitions, and executive dashboards, this specification acts as the binding contract between client applications (React 19 SPA, Mobile PWA) and backend service implementations.

---

## 2. API Architecture & Transport Rules

1. **Protocol:** All communication must enforce `HTTPS` (TLS 1.3). Unencrypted `HTTP` requests are rejected with a `403 Forbidden` response.
2. **Content Format:** All request payloads and response bodies must use `application/json; charset=UTF-8`.
3. **Stateless Execution:** Every request must contain all credentials and parameters necessary to execute independently.
4. **Idempotency:** `GET`, `PUT`, and `DELETE` methods are strictly idempotent. Repeated requests produce the same side effects.

---

## 3. Versioning Strategy

BPMS APIs utilize explicit URI Path Versioning:
- **Base URI Pattern:** `https://api.bpms-workshop.com/api/v1`
- **Version Major Revisions:** Any breaking change to input schema, response properties, or removal of attributes increments the path version (e.g., `/api/v2`).
- **Deprecation Header:** When an endpoint is marked for sunset, responses include the `Sunset: <date>` and `Deprecation: true` HTTP headers.

---

## 4. Authentication & Security

### Authentication Protocol
BPMS uses JSON Web Tokens (JWT) signed with HMAC-SHA256 (`HS256`).

- **Header Format:**
  ```http
  Authorization: Bearer <jwt_access_token>
  X-API-Version: 1.0.0
  X-Client-Id: bpms-tablet-app
  ```

### Security Guardrails
1. **Role-Based Access Control (RBAC):** Every endpoint defines the required user role scope (`SYSTEM_ADMIN`, `WORKSHOP_MGR`, `SERVICE_ADVISOR`, `GROUP_HEAD`, `TECHNICIAN`, `QC_INSPECTOR`).
2. **Rate Limiting:** IP and user-based limits set to 100 requests/minute. Exceeding limits returns `429 Too Many Requests`.
3. **CORS Policy:** Restricted to authorized domain origins configured in environment settings.
4. **Payload Size Limit:** Request bodies are restricted to maximum 10MB (photo attachments must be uploaded via presigned URLs).

---

## 5. Standard Request & Response Envelopes

### Standard Response Envelope (`ApiResponse<T>`)

Every API response strictly follows a uniform JSON wrapper:

```json
{
  "success": true,
  "statusCode": 200,
  "data": {},
  "error": null,
  "meta": {
    "requestId": "req-9842-4b21-8910",
    "timestamp": "2026-07-28T08:30:00.000Z",
    "version": "v1"
  }
}
```

### Standard Paginated Response Envelope (`ApiPaginatedResponse<T>`)

```json
{
  "success": true,
  "statusCode": 200,
  "data": [],
  "error": null,
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 142,
    "totalPages": 8,
    "hasNextPage": true,
    "hasPrevPage": false
  },
  "meta": {
    "requestId": "req-9842-4b21-8911",
    "timestamp": "2026-07-28T08:30:00.000Z",
    "version": "v1"
  }
}
```

---

## 6. HTTP Status Codes & Standard Error Codes

### Standard HTTP Status Codes

| HTTP Code | Description | Usage Context |
| :---: | :--- | :--- |
| **200 OK** | Success | Standard successful GET, PUT, or POST request |
| **201 Created** | Entity Created | Successfully registered job, customer, or part requisition |
| **400 Bad Request** | Invalid Input Syntax | Payload parsing error or invalid parameter format |
| **401 Unauthorized** | Unauthenticated | Missing or expired JWT Bearer token |
| **403 Forbidden** | RBAC Violation | User role lacks permission for action |
| **404 Not Found** | Resource Missing | Job ID, VIN, or Customer record does not exist |
| **409 Conflict** | State Conflict | Duplicate VIN active job, or concurrent stage edit |
| **422 Unprocessable**| Business Rule Failure | Fails business rules (e.g., QC gate unpassed) |
| **429 Too Many Req** | Rate Limit Breach | Exceeded 100 requests per minute |
| **500 Internal Error**| Server Crash | Unhandled system exception |

### Business Error Code Catalog

```json
{
  "success": false,
  "statusCode": 422,
  "data": null,
  "error": {
    "code": "BR_QC_ZERO_DEFECT_VIOLATION",
    "message": "Cannot advance job stage: 2 pending QC checklist items remain unpassed.",
    "details": [
      { "field": "checklist[4]", "issue": "Paint gloss rating below threshold (80 GU)" }
    ]
  },
  "meta": {
    "requestId": "req-9842-4b21-8912",
    "timestamp": "2026-07-28T08:30:00.000Z",
    "version": "v1"
  }
}
```

| Error Code | HTTP Status | Description & Remediation |
| :--- | :---: | :--- |
| `AUTH_EXPIRED_TOKEN` | 401 | Token signature or expiry time elapsed. Refresh token. |
| `AUTH_INSUFFICIENT_ROLE` | 403 | User role lacks authority for this endpoint. |
| `BR_DUPLICATE_ACTIVE_JOB` | 409 | Vehicle VIN/Plate already has an active work order in progress. |
| `BR_QC_ZERO_DEFECT_VIOLATION`| 422 | Attempted to complete stage without all QC items passed. |
| `BR_STALL_CAPACITY_FULL` | 422 | Target bay or booth has reached maximum vehicle capacity. |
| `BR_INVALID_STAGE_SEQUENCE` | 422 | Stage skip attempt (e.g., Disassembly directly to Spray Booth). |
| `BR_VIN_FORMAT_INVALID` | 400 | VIN string fails 17-character validation rule. |

---

## 7. Pagination, Filtering, & Sorting Standards

### Pagination Syntax
Paginated list endpoints support the following query parameters:
- `page` (integer, default: `1`): Target page number.
- `pageSize` (integer, default: `20`, max: `100`): Items returned per page.

### Filtering Syntax
Filtering uses field-level query parameters:
- Exact match: `?status=IN_PROGRESS`
- Multiple values: `?stage=DISASSEMBLY,BODY_REPAIR`
- Date range filtering: `?createdAfter=2026-07-01T00:00:00Z&createdBefore=2026-07-28T23:59:59Z`
- Search query: `?search=Fortuner` (performs multi-column match on VIN, license plate, customer name)

### Sorting Syntax
- `sortBy` (string): Field name to sort by (e.g., `targetDeliveryDate`, `createdAt`).
- `sortOrder` (string): Sort direction (`asc` or `desc`, default: `asc`).
- Multi-field sorting: `?sortBy=priorityLevel:desc,targetDeliveryDate:asc`

---

## 8. API Endpoint Catalog

---

### 8.1 Authentication Endpoints

#### POST `/api/v1/auth/login`
Authenticates user credentials and issues JWT Bearer token.

- **Security:** Public (Unauthenticated)
- **Request Body:**
```json
{
  "username": "advisor.budi",
  "password": "Password123!"
}
```
- **Validation Rules:** `username` and `password` are mandatory non-empty strings.
- **Response Body (200 OK):**
```json
{
  "success": true,
  "statusCode": 200,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "d89f81a7-2b34-4e92-a120-7f2832941011",
    "expiresIn": 28800,
    "user": {
      "userId": "USR-102",
      "fullName": "Budi Santoso",
      "email": "budi.santoso@bpms.com",
      "role": "SERVICE_ADVISOR"
    }
  },
  "error": null,
  "meta": { "requestId": "req-001", "timestamp": "2026-07-28T08:30:00Z", "version": "v1" }
}
```

#### POST `/api/v1/auth/refresh`
Refreshes an expired access token using a valid refresh token.

- **Request Body:** `{ "refreshToken": "d89f81a7-2b34-4e92-a120-7f2832941011" }`
- **Response Body (200 OK):** Returns new `accessToken` and updated `expiresIn`.

---

### 8.2 Customer Management Endpoints

#### GET `/api/v1/customers`
Retrieves a paginated list of registered customers.

- **Security:** Bearer Token (`SERVICE_ADVISOR`, `WORKSHOP_MGR`, `SYSTEM_ADMIN`)
- **Query Parameters:** `page`, `pageSize`, `search`, `customerType` (`INDIVIDUAL` \| `CORPORATE`)
- **Response Body (200 OK):** Returns paginated array of customer profiles.

#### POST `/api/v1/customers`
Registers a new customer profile.

- **Security:** Bearer Token (`SERVICE_ADVISOR`, `WORKSHOP_MGR`, `SYSTEM_ADMIN`)
- **Request Body:**
```json
{
  "customerName": "Ahmad Subagja",
  "customerPhone": "+6281234567890",
  "customerEmail": "ahmad.subagja@gmail.com",
  "customerType": "INDIVIDUAL",
  "taxId": "01.234.567.8-901.000",
  "address": "Jl. Sudirman No. 45, Jakarta"
}
```
- **Validation Rules:**
  - `customerName`: required, min 3 chars.
  - `customerPhone`: required, E.164 regex format (`BR-CR-002`).
  - `customerType`: required, enum (`INDIVIDUAL`, `CORPORATE`).
- **Response Body (201 Created):** Returns generated `customerId`.

---

### 8.3 Vehicle Management Endpoints

#### GET `/api/v1/vehicles/{vin}`
Retrieves vehicle details and repair history by 17-character VIN.

- **Security:** Bearer Token (All authenticated roles)
- **Path Parameters:** `vin` (string, 17 characters)
- **Validation:** Must be valid 17-character VIN (`BR-VR-001`).
- **Response Body (200 OK):**
```json
{
  "success": true,
  "statusCode": 200,
  "data": {
    "vinNumber": "MHMF1344078901234",
    "licensePlate": "B 1234 CDG",
    "make": "Toyota",
    "model": "Fortuner 2.8 VRZ",
    "color": "Attitude Black Metallic",
    "manufactureYear": 2023,
    "activeJobId": "JOB-2026-0042",
    "totalPastRepairs": 2
  },
  "error": null,
  "meta": { "requestId": "req-002", "timestamp": "2026-07-28T08:30:00Z", "version": "v1" }
}
```

---

### 8.4 Repair Order & JPCB Endpoints

#### GET `/api/v1/jobs`
Fetches collection of repair jobs for JPCB board, filters, or tabular lists.

- **Security:** Bearer Token (All authenticated roles)
- **Query Parameters:**
  - `page` (default: 1), `pageSize` (default: 50)
  - `status`: `REGISTERED`, `READY_FOR_PRODUCTION`, `IN_PROGRESS`, `ON_HOLD`, `QC_PENDING`, `COMPLETED`, `DELIVERED`
  - `stage`: `DISASSEMBLY`, `BODY_REPAIR`, `SURFACE_PREP`, `SPRAY_BOOTH`, `REASSEMBLY`, `FINAL_QC`
  - `priority`: `NORMAL`, `INSURANCE_SLA`, `REWORK`, `EMERGENCY`
  - `sortBy`: `targetDeliveryDate`, `createdAt`, `slaElapsedPct`
  - `sortOrder`: `asc`, `desc`

#### POST `/api/v1/jobs`
Registers a new vehicle repair order and attaches initial intake photos.

- **Security:** Bearer Token (`SERVICE_ADVISOR`, `WORKSHOP_MGR`, `SYSTEM_ADMIN`)
- **Request Body:**
```json
{
  "customerId": "CUST-9012",
  "vinNumber": "MHMF1344078901234",
  "licensePlate": "B 1234 CDG",
  "vehicleModel": "Fortuner 2.8 VRZ",
  "repairType": "INSURANCE",
  "insuranceId": "INS-004",
  "claimNumber": "CLM-2026-8812",
  "advisorId": "USR-102",
  "estimatedCost": 18500000,
  "targetDeliveryDate": "2026-08-05T17:00:00Z",
  "intakePhotoUrls": [
    "https://storage.googleapis.com/bpms-photos/intake-front.jpg",
    "https://storage.googleapis.com/bpms-photos/intake-rear.jpg",
    "https://storage.googleapis.com/bpms-photos/intake-left.jpg",
    "https://storage.googleapis.com/bpms-photos/intake-right.jpg"
  ]
}
```
- **Validation Rules:**
  - Active vehicle uniqueness check (`BR-VR-003`).
  - Minimum 4 intake photo attachments (`BR-VR-004`).
  - Mandatory insurance parameters if `repairType` == `INSURANCE` (`BR-VR-005`).

#### PUT `/api/v1/jobs/{jobId}/stage`
Advances a repair job to a new stage or reallocates bay/technician.

- **Security:** Bearer Token (`GROUP_HEAD`, `WORKSHOP_MGR`, `TECHNICIAN`)
- **Request Body:**
```json
{
  "targetStage": "SPRAY_BOOTH",
  "technicianId": "TECH-204",
  "bayId": "BAY-BOOTH-02",
  "notes": "Surface prep approved, moving to spray booth 2 for base coat application."
}
```
- **Validation Rules:**
  - Stage sequence progression check (`BR-PR-001`).
  - Target bay capacity validation (`BR-PR-003`, decision table).
  - Prior stage QC zero-defect verification (`BR-QC-001`).

#### POST `/api/v1/jobs/{jobId}/hold`
Triggers a Job Stop hold, pausing the SLA clock.

- **Security:** Bearer Token (`SERVICE_ADVISOR`, `WORKSHOP_MGR`, `GROUP_HEAD`)
- **Request Body:**
```json
{
  "stopReasonCode": "WAITING_PARTS",
  "description": "Awaiting rear bumper OEM replacement delivery from main supplier."
}
```

---

### 8.5 Quality Control (QC) Endpoints

#### POST `/api/v1/jobs/{jobId}/qc`
Submits a gateway inspection checklist result.

- **Security:** Bearer Token (`QC_INSPECTOR`, `WORKSHOP_MGR`)
- **Request Body:**
```json
{
  "stageCode": "SPRAY_BOOTH",
  "inspectorId": "USR-301",
  "checklistItems": [
    {
      "itemCode": "QC-PAINT-GLOSS",
      "itemLabel": "Paint Gloss & Color Match Rating",
      "passed": true,
      "notes": "Color match 100% accurate against OEM spec."
    },
    {
      "itemCode": "QC-SURFACE-DUST",
      "itemLabel": "Surface Dust & Orange Peel Check",
      "passed": false,
      "defectCategory": "PAINT_DEFECT",
      "photoUrl": "https://storage.googleapis.com/bpms-photos/qc-dust-defect.jpg",
      "notes": "Minor dust nibs detected on hood panel requiring re-polishing."
    }
  ]
}
```
- **Validation Rules:**
  - If any item `passed` == `false`, a defect photo and notes are mandatory (`BR-QC-002`).
  - Sets job state to rework and assigns origin technician (`BR-QC-003`).

---

### 8.6 Parts & Inventory Requisition Endpoints

#### POST `/api/v1/jobs/{jobId}/parts`
Requisitions spare parts or paint mixing materials for a job.

- **Security:** Bearer Token (`TECHNICIAN`, `GROUP_HEAD`, `SERVICE_ADVISOR`)
- **Request Body:**
```json
{
  "partNumber": "52119-0K980",
  "partName": "Front Bumper Cover",
  "quantity": 1,
  "unitCost": 2450000,
  "supplierId": "SUP-012"
}
```

---

### 8.7 Delivery & Gate Pass Endpoints

#### POST `/api/v1/jobs/{jobId}/gate-pass`
Generates an official digital gate pass for vehicle release.

- **Security:** Bearer Token (`SERVICE_ADVISOR`, `WORKSHOP_MGR`)
- **Validation Rules:** Verifies invoice `PAID` or insurance guarantee letter uploaded (`BR-DL-001`).
- **Response Body (200 OK):**
```json
{
  "success": true,
  "statusCode": 200,
  "data": {
    "gatePassNumber": "GP-2026-07-0089",
    "jobId": "JOB-2026-0042",
    "issuedAt": "2026-07-28T08:30:00Z",
    "qrCodeUrl": "https://storage.googleapis.com/bpms-qr/gp-2026-07-0089.png"
  },
  "error": null,
  "meta": { "requestId": "req-003", "timestamp": "2026-07-28T08:30:00Z", "version": "v1" }
}
```

---

### 8.8 System & Health Endpoints

#### GET `/api/v1/system/health`
Monitors API server availability and underlying storage node status.

- **Security:** Public
- **Response Body (200 OK):**
```json
{
  "success": true,
  "statusCode": 200,
  "data": {
    "status": "UP",
    "database": "CONNECTED",
    "responseTimeMs": 18,
    "environment": "production"
  },
  "error": null,
  "meta": { "requestId": "req-004", "timestamp": "2026-07-28T08:30:00Z", "version": "v1" }
}
```

---

## 9. Revision History

| Version | Date | Description | Author |
| :--- | :--- | :--- | :--- |
| 1.0.0 | 2026-07-28 | Initial approved release of REST API Specification | Lead API Architect |
