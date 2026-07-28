# BPMS REST API Specification (Google Apps Script Web App)

## Protocol & Conventions

- **Base URL**: Configured via `VITE_GAS_API_URL`
- **Transport**: HTTPS GET and POST
- **Content-Type**: `application/json`
- **Response Format**: Standard Response Envelope

```json
{
  "success": boolean,
  "data": object | array | null,
  "error": {
    "code": string,
    "message": string,
    "details": array | null
  } | null,
  "meta": {
    "timestamp": string,
    "version": string
  }
}
```

---

## 🚀 Core API Endpoints

### 1. System Health Check
- **Method**: `GET`
- **Action**: `health`
- **Request Parameters**: `?action=health`
- **Response**:
```json
{
  "success": true,
  "data": {
    "status": "UP",
    "version": "1.0.0",
    "spreadsheetConnected": true,
    "timestamp": "2026-07-28T07:00:00Z"
  },
  "error": null
}
```

### 2. Read Collection
- **Method**: `POST` / `GET`
- **Action**: `query`
- **Payload**:
```json
{
  "action": "query",
  "sheet": "work_orders",
  "filter": { "status": "IN_PROGRESS" },
  "limit": 50,
  "page": 1
}
```

### 3. Mutate Entity
- **Method**: `POST`
- **Action**: `mutate`
- **Payload**:
```json
{
  "action": "mutate",
  "sheet": "work_orders",
  "operation": "CREATE",
  "data": {
    "title": "Sample Work Order",
    "status": "PENDING"
  }
}
```
