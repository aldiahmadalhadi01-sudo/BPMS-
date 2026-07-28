# BPMS Google Spreadsheet Database Schema Specification

## Database Architecture Overview

The database engine for BPMS uses Google Spreadsheet as a structured, tabular relational data store accessed via the Google Apps Script `SpreadsheetApp` service.

---

## 📋 Core System Tables (Sheets)

### 1. `_sys_metadata` (System Configuration & Schema Control)
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `key` | STRING | PRIMARY KEY | Configuration key name (e.g., `SCHEMA_VERSION`, `LOCK_TIMEOUT`) |
| `value` | STRING | NOT NULL | Config value string |
| `updated_at` | TIMESTAMP | ISO 8601 | Last updated timestamp |

### 2. `_sys_audit_logs` (System Audit Trail)
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | UUID | PRIMARY KEY | Unique log record ID |
| `timestamp` | TIMESTAMP | ISO 8601 | Log event timestamp |
| `actor_id` | STRING | INDEXED | User or system process ID |
| `action` | STRING | NOT NULL | Action code (e.g. `WORK_ORDER_CREATE`, `UPDATE`) |
| `entity` | STRING | NOT NULL | Target entity sheet name |
| `payload_json` | TEXT | JSON | Mutation payload snapshot |

---

## 📐 Data Normalization Guidelines

1. **Primary Keys**: Every data table must use a column named `id` formatted as a UUID v4 string.
2. **Timestamps**: All tables must include `created_at` and `updated_at` formatted as ISO-8601 string dates (`YYYY-MM-DDTHH:mm:ss.sssZ`).
3. **Soft Deletes**: Deletion of records must set `is_deleted` = `true` rather than removing row data.
