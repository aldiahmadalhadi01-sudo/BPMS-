# BPMS System Architecture & Design Specification

## 1. Architectural Overview

BPMS (Body & Paint Management System) follows a **Decoupled Serverless Architecture** separating the Single Page Application (SPA) user interface from the asynchronous Google Apps Script REST execution layer.

```
+-------------------------------------------------------------------------+
|                              CLIENT LAYER                               |
|  +-------------------------------------------------------------------+  |
|  |                 React 19 SPA (Vercel CDN / SPA)                   |  |
|  |  +-------------------+ +-------------------+ +-----------------+  |  |
|  |  | React Router Shell| | Zustand Global Store| | TanStack Query  |  |  |
|  |  +-------------------+ +-------------------+ +-----------------+  |  |
|  |  +-------------------------------------------------------------+  |  |
|  |  | Axios HTTP Interceptor Layer + CORS Handling Adapter        |  |  |
|  |  +-------------------------------------------------------------+  |  |
|  +-------------------------------------------------------------------+  |
+-----------------------------------||------------------------------------+
                                    || HTTPS REST JSON
                                    \/
+-------------------------------------------------------------------------+
|                              BACKEND LAYER                              |
|  +-------------------------------------------------------------------+  |
|  |           Google Apps Script Web App (Serverless Endpoint)        |  |
|  |  +--------------------+ +--------------------+ +---------------+  |  |
|  |  | Auth Middleware    | | Router & Dispatch | | Error Handler |  |  |
|  |  +--------------------+ +--------------------+ +---------------+  |  |
|  |  +--------------------+ +--------------------+ +---------------+  |  |
|  |  | CacheService (RAM) | | LockService (Lock) | | SheetService  |  |  |
|  |  +--------------------+ +--------------------+ +---------------+  |  |
|  +-------------------------------------------------------------------+  |
+-----------------------------------||------------------------------------+
                                    || SpreadsheetApp API
                                    \/
+-------------------------------------------------------------------------+
|                             DATABASE LAYER                              |
|  +-------------------------------------------------------------------+  |
|  |                 Google Spreadsheet Relational Engine              |  |
|  |  [System Config]  [Work Orders]  [Technicians]  [Audit Logs]      |  |
|  +-------------------------------------------------------------------+  |
+-------------------------------------------------------------------------+
```

---

## 2. Key Architectural Guarantees

1. **Decoupled Scalability**:
   - The React frontend relies strictly on standard REST endpoints and typed API client interfaces (`gasClient.ts`).
   - The GAS backend converts incoming HTTP GET/POST queries into structured operations handled by `SheetService`.

2. **Concurrency & Thread Safety**:
   - Write operations execute through `LockService.getScriptLock()` with a configurable lock timeout (e.g., 10,000 ms) to prevent race conditions during simultaneous database mutations.

3. **High-Performance Caching**:
   - Read-heavy operational lookup queries utilize `CacheService.getScriptCache()` with short TTL invalidated on write mutations.

4. **Error Handling & Resilience**:
   - All GAS routes execute inside `ErrorHandler.wrapRoute()` returning standard JSON structures:
     ```json
     {
       "success": true,
       "data": {},
       "error": null,
       "meta": { "executionTimeMs": 42, "timestamp": "2026-07-28T07:00:00Z" }
     }
     ```
