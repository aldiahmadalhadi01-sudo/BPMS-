# 03 - Database Specification

- **Version:** 1.1.0
- **Author:** Lead Solution Architect & Database Architect
- **Status:** Approved / Single Source of Truth
- **Created Date:** 2026-07-28
- **Last Updated:** 2026-07-29
- **Related Documents:** `docs/02_SYSTEM_ARCHITECTURE.md`, `docs/04_ERD.md`, `docs/05_BUSINESS_RULE.md`, `docs/07_API_SPEC.md`
- **Description:** Official Enterprise Database Specification (Single Source of Truth) synchronized with `BPMS_V1.1_DATABASE.xlsx`. Defines spreadsheet schema, data dictionaries, primary key structures, field constraints, relational integrity, logical indexes, Google Apps Script optimizations, and data lifecycle management for the Body & Paint Management System (BPMS).

---

## Table of Contents

1. [Executive Database Overview](#1-executive-database-overview)
2. [Database Design Conventions & Naming Standards](#2-database-design-conventions--naming-standards)
3. [Entity Relationship Diagram (ERD) & Relationship Matrix](#3-entity-relationship-diagram-erd--relationship-matrix)
4. [Master Tables Specification](#4-master-tables-specification)
   - [4.1 MASTER_USER Table Specification](#41-master_user-table-specification)
   - [4.2 MASTER_ROLE Table Specification](#42-master_role-table-specification)
   - [4.3 MASTER_VENDOR Table Specification](#43-master_vendor-table-specification)
   - [4.4 MASTER_STALL Table Specification](#44-master_stall-table-specification)
   - [4.5 MASTER_CUSTOMER Table Specification](#45-master_customer-table-specification)
   - [4.6 MASTER_VEHICLE Table Specification](#46-master_vehicle-table-specification)
   - [4.7 MASTER_PROCESS Table Specification](#47-master_process-table-specification)
   - [4.8 MASTER_PANEL Table Specification](#48-master_panel-table-specification)
   - [4.9 MASTER_DAMAGE_TYPE Table Specification](#49-master_damage_type-table-specification)
5. [Lookup Tables Specification](#5-lookup-tables-specification)
   - [5.1 LOOKUP Architecture & Usage](#51-lookup-architecture--usage)
   - [5.2 Core Enum Reference Categories](#52-core-enum-reference-categories)
6. [Job & Transactional Tables Specification](#6-job--transactional-tables-specification)
   - [6.1 JOB_HEADER Table Specification](#61-job_header-table-specification)
   - [6.2 JOB_PROCESS Table Specification (Single Source of Truth)](#62-job_process-table-specification-single-source-of-truth)
   - [6.3 JOB_PROCESS_HISTORY Table Specification](#63-job_process_history-table-specification)
   - [6.4 JOB_DAMAGE Table Specification](#64-job_damage-table-specification)
   - [6.5 JOB_PHOTO Table Specification](#65-job_photo-table-specification)
   - [6.6 JOB_DOCUMENT Table Specification](#66-job_document-table-specification)
   - [6.7 JOB_QC Table Specification](#67-job_qc-table-specification)
   - [6.8 JOB_STOP Table Specification](#68-job_stop-table-specification)
   - [6.9 DELIVERY Table Specification](#69-delivery-table-specification)
   - [6.10 LOG_ACTIVITY Table Specification](#610-log_activity-table-specification)
7. [Deprecation & Removal of Obsolete Source Tables](#7-deprecation--removal-of-obsolete-source-tables)
8. [Logical Indexing Strategy](#8-logical-indexing-strategy)
9. [Google Apps Script Optimization & Performance Architecture](#9-google-apps-script-optimization--performance-architecture)
10. [Audit & Data Lifecycle Management](#10-audit--data-lifecycle-management)
11. [Revision History](#11-revision-history)

---

## 1. Executive Database Overview

The **Body & Paint Management System (BPMS)** persistence layer is architected as an **Enterprise Relational Spreadsheet Engine** on Google Sheets, synchronized with the master database workbook (`BPMS_V1.1_DATABASE.xlsx`). The backend logic is executed serverlessly via Google Apps Script (GAS) utilizing structured Range Abstraction, CacheService, and LockService wrappers.

To ensure deterministic performance, absolute auditability, and simple data governance, **all tables standardize on an auto-incrementing sequential integer primary key named `call_id`** (e.g., `40673`, `40674`, `40675`). All string-based UUID identifiers have been permanently removed.

This specification serves as the definitive Single Source of Truth for backend Apps Script REST APIs, frontend state management, reporting routines, and Google Sheets schema definition.

---

## 2. Database Design Conventions & Naming Standards

BPMS enforces strict database conventions across all master, lookup, and transactional sheets:

1. **Table/Sheet Naming:** UPPERCASE `snake_case` (e.g., `MASTER_USER`, `JOB_HEADER`, `JOB_PROCESS`).
2. **Primary Key Standard:** Every table strictly uses `call_id` (INTEGER, sequential auto-increment) as its primary key.
3. **Foreign Keys:** Named `<entity>_id` (e.g., `user_id`, `job_id`, `process_id`, `vendor_id`, `stall_id`).
4. **Boolean Standard:** Named `is_<property>` (e.g., `is_active`, `is_current`, `is_completed`, `is_deleted`). Stored as stringified `TRUE` / `FALSE`.
5. **Timestamp Standard:** Named `<action>_at` or `<action>_date` formatted in ISO-8601 UTC (`YYYY-MM-DDTHH:mm:ss.sssZ`) or standard DATE string (`YYYY-MM-DD`).
6. **User Reference Standard:** Named `<action>_by` (INTEGER/STRING) referencing user IDs (e.g., `created_by`, `updated_by`, `start_by`, `finish_by`).
7. **Audit Trail Standard:** Every table contains standardized audit fields: `created_at`, `created_by`, `updated_at`, `updated_by`, `is_active`, `is_deleted`, `deleted_at`, `deleted_by`.

---

## 3. Entity Relationship Diagram (ERD) & Relationship Matrix

### 3.1 Mermaid ER Diagram

```mermaid
erDiagram
    MASTER_CUSTOMER ||--o{ JOB_HEADER : "owns"
    MASTER_VEHICLE ||--o{ JOB_HEADER : "serviced in"
    MASTER_USER ||--o{ JOB_HEADER : "advises"
    MASTER_USER ||--o{ JOB_PROCESS : "assigned"
    MASTER_ROLE ||--o{ MASTER_USER : "defines permissions"
    MASTER_VENDOR ||--o{ JOB_PROCESS : "sublets"
    MASTER_STALL ||--o{ JOB_PROCESS : "occupies"
    MASTER_PROCESS ||--o{ JOB_PROCESS : "defines stage"
    
    JOB_HEADER ||--|{ JOB_PROCESS : "contains stages"
    JOB_HEADER ||--o{ JOB_DAMAGE : "logs damage"
    JOB_HEADER ||--o{ JOB_PHOTO : "attaches photos"
    JOB_HEADER ||--o{ JOB_DOCUMENT : "stores files"
    JOB_HEADER ||--o{ DELIVERY : "final handover"
    
    JOB_PROCESS ||--o{ JOB_PROCESS_HISTORY : "tracks timeline"
    JOB_PROCESS ||--o{ JOB_QC : "inspects gateway"
    JOB_PROCESS ||--o{ JOB_STOP : "halts execution"
    
    MASTER_PANEL ||--o{ JOB_DAMAGE : "affected panel"
    MASTER_DAMAGE_TYPE ||--o{ JOB_DAMAGE : "damage category"
    
    LOOKUP ||--o{ JOB_HEADER : "validates enum"
    LOOKUP ||--o{ JOB_PROCESS : "validates status"
```

### 3.2 Relationship Matrix

| Source Table | Primary Key | Target Table | Foreign Key | Cardinality | Business Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`MASTER_CUSTOMER`** | `call_id` | `JOB_HEADER` | `customer_id` | 1 : N | One customer owns multiple repair jobs |
| **`MASTER_VEHICLE`** | `call_id` | `JOB_HEADER` | `vehicle_id` | 1 : N | One vehicle has multiple repair job histories |
| **`MASTER_USER`** | `call_id` | `JOB_HEADER` | `advisor_id` | 1 : N | Service advisor manages multiple work orders |
| **`JOB_HEADER`** | `call_id` | `JOB_PROCESS` | `job_id` | 1 : N | Work order breaks down into sequential stages |
| **`JOB_HEADER`** | `call_id` | `JOB_DAMAGE` | `job_id` | 1 : N | Work order tracks multiple damaged body panels |
| **`JOB_HEADER`** | `call_id` | `JOB_PHOTO` | `job_id` | 1 : N | Work order contains intake/inspection photos |
| **`JOB_HEADER`** | `call_id` | `JOB_DOCUMENT` | `job_id` | 1 : N | Work order holds insurance/invoice PDFs |
| **`JOB_HEADER`** | `call_id` | `DELIVERY` | `job_id` | 1 : 1 | Work order culminates in a single delivery pass |
| **`JOB_PROCESS`** | `call_id` | `JOB_PROCESS_HISTORY` | `process_id` | 1 : N | Process logs transition and duration history |
| **`JOB_PROCESS`** | `call_id` | `JOB_QC` | `process_id` | 1 : N | Stage execution undergoes QC inspections |
| **`JOB_PROCESS`** | `call_id` | `JOB_STOP` | `process_id` | 1 : N | Stage execution logs stoppage/hold events |

---

## 4. Master Tables Specification

---

### 4.1 MASTER_USER Table Specification

#### Purpose
Stores system user accounts, credentials, contact information, role assignments, and active session statuses.

#### Business Function
Provides user identity and authentication for Service Advisors, Foremen, Technicians, QC Inspectors, and Workshop Managers.

#### Primary Key
- `call_id` (INTEGER, Auto-increment)

#### Relationships
- **Parent To:** `JOB_HEADER` (`advisor_id`), `JOB_PROCESS` (`technician_id`), `LOG_ACTIVITY` (`user_id`).
- **Child To:** `MASTER_ROLE` (`role_id`).

#### Business Rules
- `username` and `email` must be unique across all active user accounts.
- Every user must be linked to a valid `role_id` in `MASTER_ROLE`.

#### Validation Rules
- `email` must conform to standard email syntax.
- `phone` must contain 10-15 digits.

#### Field Dictionary

| Field Name | Data Type | Length | Nullable | Required | Unique | Default Value | Lookup Reference | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `call_id` | Integer | 10 | No | Yes | Yes | Auto-Seq | None | Primary Key | `40673` |
| `user_id` | String | 30 | No | Yes | Yes | None | None | Business User ID | `USR-101` |
| `role_id` | Integer | 10 | No | Yes | No | None | `MASTER_ROLE.call_id` | FK to Master Role | `2` |
| `username` | String | 50 | No | Yes | Yes | None | None | Login username | `advisor.budi` |
| `full_name` | String | 100 | No | Yes | No | None | None | User full name | `Budi Santoso` |
| `email` | String | 100 | No | Yes | Yes | None | None | Contact email | `budi@bpms.com` |
| `phone` | String | 20 | Yes | No | No | None | None | Contact phone | `+628123456789` |
| `created_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Record creation | `2026-07-28T08:00:00Z` |
| `created_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Creator identifier | `usr-admin` |
| `updated_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Last update time | `2026-07-28T08:00:00Z` |
| `updated_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Updater identifier | `usr-admin` |
| `is_active` | Boolean | 5 | No | Yes | No | `TRUE` | None | Active status flag | `TRUE` |
| `is_deleted` | Boolean | 5 | No | Yes | No | `FALSE` | None | Soft delete flag | `FALSE` |
| `deleted_at` | Datetime | 24 | Yes | No | No | `NULL` | None | Soft deletion time | `NULL` |
| `deleted_by` | String | 50 | Yes | No | No | `NULL` | None | Soft deleter ID | `NULL` |

---

### 4.2 MASTER_ROLE Table Specification

#### Purpose
Defines user access roles, permissions, authorization levels, and feature visibility scopes.

#### Business Function
Enforces Role-Based Access Control (RBAC) across API endpoints and UI navigation menus.

#### Primary Key
- `call_id` (INTEGER, Auto-increment)

#### Relationships
- **Parent To:** `MASTER_USER` (`role_id`).
- **Child To:** None.

#### Business Rules
- `role_code` must be unique (e.g., `SYSTEM_ADMIN`, `WORKSHOP_MGR`, `SERVICE_ADVISOR`, `GROUP_HEAD`, `TECHNICIAN`, `QC_INSPECTOR`).

#### Validation Rules
- `role_code` must be uppercase alphanumeric with underscores.

#### Field Dictionary

| Field Name | Data Type | Length | Nullable | Required | Unique | Default Value | Lookup Reference | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `call_id` | Integer | 10 | No | Yes | Yes | Auto-Seq | None | Primary Key | `40674` |
| `role_id` | String | 30 | No | Yes | Yes | None | None | Business Role ID | `ROL-002` |
| `role_code` | String | 30 | No | Yes | Yes | None | None | Standard Role Code | `SERVICE_ADVISOR` |
| `role_name` | String | 50 | No | Yes | No | None | None | Role Display Name | `Service Advisor` |
| `permissions_json`| String | 1000| Yes | No | No | `{}` | None | JSON permissions map | `{"can_create_job":true}`|
| `created_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Record creation | `2026-07-28T08:00:00Z` |
| `created_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Creator identifier | `usr-admin` |
| `updated_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Last update time | `2026-07-28T08:00:00Z` |
| `updated_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Updater identifier | `usr-admin` |
| `is_active` | Boolean | 5 | No | Yes | No | `TRUE` | None | Active status flag | `TRUE` |
| `is_deleted` | Boolean | 5 | No | Yes | No | `FALSE` | None | Soft delete flag | `FALSE` |
| `deleted_at` | Datetime | 24 | Yes | No | No | `NULL` | None | Soft deletion time | `NULL` |
| `deleted_by` | String | 50 | Yes | No | No | `NULL` | None | Soft deleter ID | `NULL` |

---

### 4.3 MASTER_VENDOR Table Specification

#### Purpose
Stores external vendors, suppliers, sublet repair contractors, and insurance company records.

#### Business Function
Manages sublet job dispatching, spare parts sourcing, and insurance claim approvals.

#### Primary Key
- `call_id` (INTEGER, Auto-increment)

#### Relationships
- **Parent To:** `JOB_PROCESS` (`vendor_id`), `JOB_HEADER` (`insurance_id`).
- **Child To:** None.

#### Field Dictionary

| Field Name | Data Type | Length | Nullable | Required | Unique | Default Value | Lookup Reference | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `call_id` | Integer | 10 | No | Yes | Yes | Auto-Seq | None | Primary Key | `40675` |
| `vendor_id` | String | 30 | No | Yes | Yes | None | None | Business Vendor ID | `VND-005` |
| `vendor_name` | String | 100 | No | Yes | No | None | None | Vendor Company Name | `Autoglass Sublet Specialist` |
| `vendor_type` | String | 30 | No | Yes | No | `SUBLET` | `LOOKUP.VENDOR_TYPE` | Type (SUBLET, SUPPLIER, INSURANCE) | `SUBLET` |
| `contact_person`| String | 100 | Yes | No | No | None | None | Contact Name | `Hendra Gunawan` |
| `phone` | String | 20 | Yes | No | No | None | None | Contact Phone | `+62811223344` |
| `email` | String | 100 | Yes | No | No | None | None | Vendor Email | `info@autoglass.co.id` |
| `address` | String | 255 | Yes | No | No | None | None | Office Address | `Jl. Industri No. 12` |
| `created_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Record creation | `2026-07-28T08:00:00Z` |
| `created_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Creator identifier | `usr-admin` |
| `updated_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Last update time | `2026-07-28T08:00:00Z` |
| `updated_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Updater identifier | `usr-admin` |
| `is_active` | Boolean | 5 | No | Yes | No | `TRUE` | None | Active status flag | `TRUE` |
| `is_deleted` | Boolean | 5 | No | Yes | No | `FALSE` | None | Soft delete flag | `FALSE` |
| `deleted_at` | Datetime | 24 | Yes | No | No | `NULL` | None | Soft deletion time | `NULL` |
| `deleted_by` | String | 50 | Yes | No | No | `NULL` | None | Soft deleter ID | `NULL` |

---

### 4.4 MASTER_STALL Table Specification

#### Purpose
Registers physical workshop bays, preparation stalls, spray booths, and polishing areas.

#### Business Function
Controls stall capacity allocation and physical job placement on Digital JPCB.

#### Primary Key
- `call_id` (INTEGER, Auto-increment)

#### Relationships
- **Parent To:** `JOB_PROCESS` (`stall_id`).
- **Child To:** None.

#### Field Dictionary

| Field Name | Data Type | Length | Nullable | Required | Unique | Default Value | Lookup Reference | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `call_id` | Integer | 10 | No | Yes | Yes | Auto-Seq | None | Primary Key | `40676` |
| `stall_id` | String | 30 | No | Yes | Yes | None | None | Business Stall ID | `STL-BOOTH-01` |
| `stall_name` | String | 50 | No | Yes | No | None | None | Stall Display Name | `Spray Booth 1` |
| `stall_type` | String | 30 | No | Yes | No | None | `LOOKUP.STALL_TYPE` | Type (BODY, PREP, BOOTH, POLISH) | `SPRAY_BOOTH` |
| `max_capacity` | Integer | 3 | No | Yes | No | `1` | None | Maximum vehicles | `1` |
| `created_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Record creation | `2026-07-28T08:00:00Z` |
| `created_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Creator identifier | `usr-admin` |
| `updated_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Last update time | `2026-07-28T08:00:00Z` |
| `updated_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Updater identifier | `usr-admin` |
| `is_active` | Boolean | 5 | No | Yes | No | `TRUE` | None | Active status flag | `TRUE` |
| `is_deleted` | Boolean | 5 | No | Yes | No | `FALSE` | None | Soft delete flag | `FALSE` |
| `deleted_at` | Datetime | 24 | Yes | No | No | `NULL` | None | Soft deletion time | `NULL` |
| `deleted_by` | String | 50 | Yes | No | No | `NULL` | None | Soft deleter ID | `NULL` |

---

### 4.5 MASTER_CUSTOMER Table Specification

#### Purpose
Stores customer profile records, contact data, customer type (Individual/Corporate), and tax details.

#### Primary Key
- `call_id` (INTEGER, Auto-increment)

#### Relationships
- **Parent To:** `JOB_HEADER` (`customer_id`), `MASTER_VEHICLE` (`customer_id`).

#### Field Dictionary

| Field Name | Data Type | Length | Nullable | Required | Unique | Default Value | Lookup Reference | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `call_id` | Integer | 10 | No | Yes | Yes | Auto-Seq | None | Primary Key | `40677` |
| `customer_id` | String | 30 | No | Yes | Yes | None | None | Business Customer ID | `CUST-9012` |
| `customer_name`| String | 100 | No | Yes | No | None | None | Customer Name | `Ahmad Subagja` |
| `customer_type`| String | 20 | No | Yes | No | `INDIVIDUAL` | `LOOKUP.CUST_TYPE` | Type (INDIVIDUAL, CORPORATE) | `INDIVIDUAL` |
| `phone` | String | 20 | No | Yes | No | None | None | Primary Phone | `+6281234567890` |
| `email` | String | 100 | Yes | No | No | None | None | Customer Email | `ahmad@gmail.com` |
| `tax_id` | String | 30 | Yes | No | No | None | None | Tax ID / NPWP | `01.234.567.8-901` |
| `address` | String | 255 | Yes | No | No | None | None | Street Address | `Jl. Sudirman No. 45` |
| `created_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Record creation | `2026-07-28T08:00:00Z` |
| `created_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Creator identifier | `usr-advisor` |
| `updated_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Last update time | `2026-07-28T08:00:00Z` |
| `updated_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Updater identifier | `usr-advisor` |
| `is_active` | Boolean | 5 | No | Yes | No | `TRUE` | None | Active status flag | `TRUE` |
| `is_deleted` | Boolean | 5 | No | Yes | No | `FALSE` | None | Soft delete flag | `FALSE` |
| `deleted_at` | Datetime | 24 | Yes | No | No | `NULL` | None | Soft deletion time | `NULL` |
| `deleted_by` | String | 50 | Yes | No | No | `NULL` | None | Soft deleter ID | `NULL` |

---

### 4.6 MASTER_VEHICLE Table Specification

#### Purpose
Stores vehicle specifications, VIN, license plate, color code, manufacture year, and owner link.

#### Primary Key
- `call_id` (INTEGER, Auto-increment)

#### Relationships
- **Parent To:** `JOB_HEADER` (`vehicle_id`).
- **Child To:** `MASTER_CUSTOMER` (`customer_id`).

#### Field Dictionary

| Field Name | Data Type | Length | Nullable | Required | Unique | Default Value | Lookup Reference | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `call_id` | Integer | 10 | No | Yes | Yes | Auto-Seq | None | Primary Key | `40678` |
| `vehicle_id` | String | 30 | No | Yes | Yes | None | None | Business Vehicle ID | `VEH-8812` |
| `customer_id` | String | 30 | No | Yes | No | None | `MASTER_CUSTOMER.customer_id` | FK to Customer | `CUST-9012` |
| `plate_no` | String | 15 | No | Yes | No | None | None | License Plate No | `B 1234 CDG` |
| `vin_no` | String | 17 | No | Yes | Yes | None | None | 17-Char VIN | `MHMF1344078901234` |
| `make` | String | 30 | No | Yes | No | None | None | Vehicle Make | `Toyota` |
| `model` | String | 50 | No | Yes | No | None | None | Vehicle Model | `Fortuner 2.8 VRZ` |
| `color_code` | String | 30 | Yes | No | No | None | None | Paint Color Code | `070 - White Pearl` |
| `year` | Integer | 4 | Yes | No | No | None | None | Manufacture Year | `2023` |
| `created_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Record creation | `2026-07-28T08:00:00Z` |
| `created_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Creator identifier | `usr-advisor` |
| `updated_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Last update time | `2026-07-28T08:00:00Z` |
| `updated_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Updater identifier | `usr-advisor` |
| `is_active` | Boolean | 5 | No | Yes | No | `TRUE` | None | Active status flag | `TRUE` |
| `is_deleted` | Boolean | 5 | No | Yes | No | `FALSE` | None | Soft delete flag | `FALSE` |
| `deleted_at` | Datetime | 24 | Yes | No | No | `NULL` | None | Soft deletion time | `NULL` |
| `deleted_by` | String | 50 | Yes | No | No | `NULL` | None | Soft deleter ID | `NULL` |

---

### 4.7 MASTER_PROCESS Table Specification

#### Purpose
Defines standard repair workflow stages, standard lead times, sequence numbers, and milestone gates.

#### Primary Key
- `call_id` (INTEGER, Auto-increment)

#### Field Dictionary

| Field Name | Data Type | Length | Nullable | Required | Unique | Default Value | Lookup Reference | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `call_id` | Integer | 10 | No | Yes | Yes | Auto-Seq | None | Primary Key | `40679` |
| `process_id` | String | 30 | No | Yes | Yes | None | None | Business Process ID| `PRC-004` |
| `process_code` | String | 30 | No | Yes | Yes | None | None | Stage Code | `SPRAY_BOOTH` |
| `process_name` | String | 50 | No | Yes | No | None | None | Stage Display Name | `Spray Booth Painting`|
| `sequence_no` | Integer | 3 | No | Yes | No | `1` | None | Sequential Order | `4` |
| `standard_duration`| Decimal | 6,2| No | Yes | No | `1.0` | None | Standard Hours | `3.0` |
| `created_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Record creation | `2026-07-28T08:00:00Z` |
| `created_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Creator identifier | `usr-admin` |
| `updated_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Last update time | `2026-07-28T08:00:00Z` |
| `updated_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Updater identifier | `usr-admin` |
| `is_active` | Boolean | 5 | No | Yes | No | `TRUE` | None | Active status flag | `TRUE` |
| `is_deleted` | Boolean | 5 | No | Yes | No | `FALSE` | None | Soft delete flag | `FALSE` |
| `deleted_at` | Datetime | 24 | Yes | No | No | `NULL` | None | Soft deletion time | `NULL` |
| `deleted_by` | String | 50 | Yes | No | No | `NULL` | None | Soft deleter ID | `NULL` |

---

### 4.8 MASTER_PANEL Table Specification

#### Purpose
Registers standardized vehicle body panels (e.g., Front Bumper, Hood, Front Left Fender, Rear Door).

#### Primary Key
- `call_id` (INTEGER, Auto-increment)

#### Field Dictionary

| Field Name | Data Type | Length | Nullable | Required | Unique | Default Value | Lookup Reference | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `call_id` | Integer | 10 | No | Yes | Yes | Auto-Seq | None | Primary Key | `40680` |
| `panel_id` | String | 30 | No | Yes | Yes | None | None | Business Panel ID | `PNL-001` |
| `panel_code` | String | 30 | No | Yes | Yes | None | None | Panel Code | `FRONT_BUMPER` |
| `panel_name` | String | 50 | No | Yes | No | None | None | Panel Display Name | `Front Bumper` |
| `created_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Record creation | `2026-07-28T08:00:00Z` |
| `created_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Creator identifier | `usr-admin` |
| `updated_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Last update time | `2026-07-28T08:00:00Z` |
| `updated_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Updater identifier | `usr-admin` |
| `is_active` | Boolean | 5 | No | Yes | No | `TRUE` | None | Active status flag | `TRUE` |
| `is_deleted` | Boolean | 5 | No | Yes | No | `FALSE` | None | Soft delete flag | `FALSE` |
| `deleted_at` | Datetime | 24 | Yes | No | No | `NULL` | None | Soft deletion time | `NULL` |
| `deleted_by` | String | 50 | Yes | No | No | `NULL` | None | Soft deleter ID | `NULL` |

---

### 4.9 MASTER_DAMAGE_TYPE Table Specification

#### Purpose
Defines body paint damage classifications (e.g., Scratch, Dent, Tear, Rust, Alignment Distortion).

#### Primary Key
- `call_id` (INTEGER, Auto-increment)

#### Field Dictionary

| Field Name | Data Type | Length | Nullable | Required | Unique | Default Value | Lookup Reference | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `call_id` | Integer | 10 | No | Yes | Yes | Auto-Seq | None | Primary Key | `40681` |
| `damage_type_id`| String | 30 | No | Yes | Yes | None | None | Business Damage Type ID | `DMG-002` |
| `damage_code` | String | 30 | No | Yes | Yes | None | None | Damage Code | `DENT_MEDIUM` |
| `damage_name` | String | 50 | No | Yes | No | None | None | Damage Display Name| `Medium Body Dent` |
| `created_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Record creation | `2026-07-28T08:00:00Z` |
| `created_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Creator identifier | `usr-admin` |
| `updated_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Last update time | `2026-07-28T08:00:00Z` |
| `updated_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Updater identifier | `usr-admin` |
| `is_active` | Boolean | 5 | No | Yes | No | `TRUE` | None | Active status flag | `TRUE` |
| `is_deleted` | Boolean | 5 | No | Yes | No | `FALSE` | None | Soft delete flag | `FALSE` |
| `deleted_at` | Datetime | 24 | Yes | No | No | `NULL` | None | Soft deletion time | `NULL` |
| `deleted_by` | String | 50 | Yes | No | No | `NULL` | None | Soft deleter ID | `NULL` |

---

## 5. Lookup Tables Specification

---

### 5.1 LOOKUP Architecture & Usage

The `LOOKUP` table maintains standardized system enums, status lists, drop-down options, and display configurations across the BPMS workspace.

#### Primary Key
- `call_id` (INTEGER, Auto-increment)

#### Relationships
- **Parent To:** Referenced by all transactional sheets (`JOB_HEADER`, `JOB_PROCESS`, `JOB_STOP`, `DELIVERY`).

#### Field Dictionary

| Field Name | Data Type | Length | Nullable | Required | Unique | Default Value | Lookup Reference | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `call_id` | Integer | 10 | No | Yes | Yes | Auto-Seq | None | Primary Key | `40682` |
| `lookup_id` | String | 30 | No | Yes | Yes | None | None | Business Lookup ID | `LKP-102` |
| `category` | String | 50 | No | Yes | No | None | None | Enum Category Group | `JOB_STATUS` |
| `code` | String | 50 | No | Yes | No | None | None | Standard Enum Code | `IN_PROGRESS` |
| `label` | String | 100 | No | Yes | No | None | None | Human UI Label | `In Progress` |
| `display_order` | Integer | 5 | No | Yes | No | `1` | None | UI Sequence Order | `3` |
| `color_hex` | String | 7 | Yes | No | No | `#3B82F6` | None | UI Color Badge | `#10B981` |
| `created_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Record creation | `2026-07-28T08:00:00Z` |
| `created_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Creator identifier | `usr-admin` |
| `updated_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Last update time | `2026-07-28T08:00:00Z` |
| `updated_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Updater identifier | `usr-admin` |
| `is_active` | Boolean | 5 | No | Yes | No | `TRUE` | None | Active status flag | `TRUE` |
| `is_deleted` | Boolean | 5 | No | Yes | No | `FALSE` | None | Soft delete flag | `FALSE` |
| `deleted_at` | Datetime | 24 | Yes | No | No | `NULL` | None | Soft deletion time | `NULL` |
| `deleted_by` | String | 50 | Yes | No | No | `NULL` | None | Soft deleter ID | `NULL` |

---

### 5.2 Core Enum Reference Categories

| Category | Enum Codes | Business Description |
| :--- | :--- | :--- |
| **`CLAIM_TYPE`** | `INSURANCE`, `CASH`, `WARRANTY`, `INTERNAL` | Defines financial payer stream for the work order |
| **`SERVICE_TYPE`** | `BODY_PAINT`, `EXPRESS_REPAIR`, `SUBLET_ONLY`, `INSPECTION` | Defines scope classification for service execution |
| **`REPAIR_LEVEL`** | `LIGHT` (1-2 Panels), `MEDIUM` (3-5 Panels), `HEAVY` (>5 Panels) | Sets standard lead times and SLA calculation multiplier |
| **`JOB_STATUS`** | `REGISTERED`, `READY_FOR_PROD`, `IN_PROGRESS`, `ON_HOLD`, `QC_PENDING`, `COMPLETED`, `DELIVERED` | Top-level work order lifecycle state |
| **`STOP_REASON`** | `WAITING_PARTS`, `WAITING_INSURANCE`, `WAITING_CUSTOMER`, `SUBLET_EXTERNAL` | Reason codes for triggering Job Stoppage & SLA pause |
| **`PART_STATUS`** | `REQUESTED`, `ORDERED`, `RECEIVED`, `INSTALLED` | Life cycle status of requisitioned spare parts |

---

## 6. Job & Transactional Tables Specification

---

### 6.1 JOB_HEADER Table Specification

#### Purpose
Master work order table storing vehicle intake, customer links, insurance claim details, cost estimates, repair intensity classification, and overall repair status.

#### Primary Key
- `call_id` (INTEGER, Auto-increment)

#### Updated Fields Included
- `claim_type`, `insurance_claim_no`, `estimation_amount`, `actual_amount`, `service_type`, `repair_level`, `vehicle_in_date`, `vehicle_out_date`, `remark`.

#### Field Dictionary

| Field Name | Data Type | Length | Nullable | Required | Unique | Default Value | Lookup Reference | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `call_id` | Integer | 10 | No | Yes | Yes | Auto-Seq | None | Primary Key | `40683` |
| `job_id` | String | 30 | No | Yes | Yes | None | None | Business Job ID | `JOB-2026-0042` |
| `job_no` | String | 30 | No | Yes | Yes | None | None | Work Order No | `WO-2026-07-0089` |
| `customer_id` | String | 30 | No | Yes | No | None | `MASTER_CUSTOMER.customer_id` | FK Customer | `CUST-9012` |
| `vehicle_id` | String | 30 | No | Yes | No | None | `MASTER_VEHICLE.vehicle_id` | FK Vehicle | `VEH-8812` |
| `plate_no` | String | 15 | No | Yes | No | None | None | License Plate No | `B 1234 CDG` |
| `vin_no` | String | 17 | No | Yes | No | None | None | 17-Char VIN | `MHMF1344078901234` |
| `claim_type` | String | 20 | No | Yes | No | `CASH` | `LOOKUP.CLAIM_TYPE` | Claim Type | `INSURANCE` |
| `insurance_id` | String | 30 | Yes | No | No | None | `MASTER_VENDOR.vendor_id` | FK Insurance Company | `VND-INS-002` |
| `insurance_claim_no`| String | 50 | Yes | No | No | None | None | Claim Reference No | `CLM-2026-8812` |
| `estimation_amount`| Decimal | 12,2| No | Yes | No | `0.00` | None | Initial Estimate Cost | `18500000.00` |
| `actual_amount` | Decimal | 12,2| No | Yes | No | `0.00` | None | Final Invoice Amount | `18000000.00` |
| `service_type` | String | 30 | No | Yes | No | `BODY_PAINT` | `LOOKUP.SERVICE_TYPE` | Service Type | `BODY_PAINT` |
| `repair_level` | String | 20 | No | Yes | No | `LIGHT` | `LOOKUP.REPAIR_LEVEL` | Repair Intensity | `MEDIUM` |
| `status_id` | String | 30 | No | Yes | No | `REGISTERED`| `LOOKUP.JOB_STATUS` | Work Order Status | `IN_PROGRESS` |
| `current_process_id`| String | 30 | Yes | No | No | None | `MASTER_PROCESS.process_id` | Current Active Stage | `PRC-004` |
| `advisor_id` | String | 30 | No | Yes | No | None | `MASTER_USER.user_id` | Service Advisor ID | `USR-102` |
| `vehicle_in_date` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Vehicle Intake Time | `2026-07-28T08:00:00Z` |
| `vehicle_out_date` | Datetime | 24 | Yes | No | No | `NULL` | None | Vehicle Handover Time | `2026-08-05T16:30:00Z` |
| `promised_delivery_date`| Datetime | 24 | No | Yes | No | None | None | Promised SLA Date | `2026-08-05T17:00:00Z` |
| `remark` | String | 255 | Yes | No | No | None | None | Operational Remarks | `Front bumper replacement` |
| `created_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Record creation | `2026-07-28T08:00:00Z` |
| `created_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Creator identifier | `usr-advisor` |
| `updated_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Last update time | `2026-07-28T08:00:00Z` |
| `updated_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Updater identifier | `usr-advisor` |
| `is_active` | Boolean | 5 | No | Yes | No | `TRUE` | None | Active status flag | `TRUE` |
| `is_deleted` | Boolean | 5 | No | Yes | No | `FALSE` | None | Soft delete flag | `FALSE` |
| `deleted_at` | Datetime | 24 | Yes | No | No | `NULL` | None | Soft deletion time | `NULL` |
| `deleted_by` | String | 50 | Yes | No | No | `NULL` | None | Soft deleter ID | `NULL` |

---

### 6.2 JOB_PROCESS Table Specification (Single Source of Truth)

#### Purpose
Tracks active process stage executions, bay occupancy, technician assignments, queue position, durations, and photo attachments.

#### Architectural Core: Single Source of Truth
`JOB_PROCESS` serves as the absolute **Single Source of Truth** for:
1. **Digital JPCB:** Directly renders active Kanban columns, queue ordering (`queue_position`), bay allocations (`stall_id`), and card statuses (`is_current`, `is_completed`).
2. **Dashboard:** Supplies real-time WIP metrics, bottleneck indicators, and active stall utilization.
3. **Production Status:** Identifies exact vehicle location and operational state across shop-floor tablets.
4. **Timeline & Gantt:** Provides start/finish timestamps (`start_at`, `finish_at`) for actual versus estimated duration comparison.
5. **KPI & Reporting:** Computes technician efficiency, stage cycle times, and rework rates (`rework_count`).

#### Primary Key
- `call_id` (INTEGER, Auto-increment)

#### Field Dictionary

| Field Name | Data Type | Length | Nullable | Required | Unique | Default Value | Lookup Reference | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `call_id` | Integer | 10 | No | Yes | Yes | Auto-Seq | None | Primary Key | `40684` |
| `process_id` | String | 30 | No | Yes | Yes | None | None | Business Stage ID | `PRC-JOB-8821` |
| `job_id` | String | 30 | No | Yes | No | None | `JOB_HEADER.job_id` | FK Work Order | `JOB-2026-0042` |
| `process_code` | String | 30 | No | Yes | No | None | `MASTER_PROCESS.process_code`| Stage Code | `SPRAY_BOOTH` |
| `queue_position` | Integer | 5 | No | Yes | No | `1` | None | JPCB Column Order | `2` |
| `stall_id` | String | 30 | Yes | No | No | None | `MASTER_STALL.stall_id` | Assigned Bay | `STL-BOOTH-01` |
| `vendor_id` | String | 30 | Yes | No | No | None | `MASTER_VENDOR.vendor_id` | FK Sublet Vendor | `VND-005` |
| `technician_id` | String | 30 | Yes | No | No | None | `MASTER_USER.user_id` | Assigned Technician | `USR-204` |
| `estimated_duration`| Decimal | 6,2| No | Yes | No | `1.0` | None | Target Hours | `3.0` |
| `actual_duration` | Decimal | 6,2| Yes | No | No | `0.0` | None | Actual Hours Elapsed | `2.8` |
| `start_at` | Datetime | 24 | Yes | No | No | `NULL` | None | Actual Start Time | `2026-07-28T09:00:00Z` |
| `finish_at` | Datetime | 24 | Yes | No | No | `NULL` | None | Actual Finish Time | `2026-07-28T11:48:00Z` |
| `start_by` | String | 50 | Yes | No | No | `NULL` | `MASTER_USER.user_id` | Started By User ID | `USR-204` |
| `finish_by` | String | 50 | Yes | No | No | `NULL` | `MASTER_USER.user_id` | Finished By User ID| `USR-204` |
| `rework_count` | Integer | 3 | No | Yes | No | `0` | None | Times Reworked | `1` |
| `is_current` | Boolean | 5 | No | Yes | No | `FALSE` | None | Currently Active Stage | `TRUE` |
| `is_completed` | Boolean | 5 | No | Yes | No | `FALSE` | None | Stage Completed Flag | `FALSE` |
| `status_id` | String | 30 | No | Yes | No | `PENDING` | `LOOKUP.STAGE_STATUS` | Stage Status | `IN_PROGRESS` |
| `waiting_reason` | String | 100 | Yes | No | No | None | `LOOKUP.STOP_REASON` | Reason if Stalled | `WAITING_PARTS` |
| `photo_before` | String | 255 | Yes | No | No | None | None | Cloud URL Before Stage | `https://cdn.bpms/p1.jpg` |
| `photo_after` | String | 255 | Yes | No | No | None | None | Cloud URL After Stage | `https://cdn.bpms/p2.jpg` |
| `remark` | String | 255 | Yes | No | No | None | None | Stage Notes | `Base coat applied` |
| `created_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Record creation | `2026-07-28T08:00:00Z` |
| `created_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Creator identifier | `usr-foreman` |
| `updated_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Last update time | `2026-07-28T08:00:00Z` |
| `updated_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Updater identifier | `usr-foreman` |
| `is_active` | Boolean | 5 | No | Yes | No | `TRUE` | None | Active status flag | `TRUE` |
| `is_deleted` | Boolean | 5 | No | Yes | No | `FALSE` | None | Soft delete flag | `FALSE` |
| `deleted_at` | Datetime | 24 | Yes | No | No | `NULL` | None | Soft deletion time | `NULL` |
| `deleted_by` | String | 50 | Yes | No | No | `NULL` | None | Soft deleter ID | `NULL` |

---

### 6.3 JOB_PROCESS_HISTORY Table Specification

#### Purpose
Stores an immutable historical log of every stage transition, technician re-assignment, duration variance, and queue movement.

#### Primary Key
- `call_id` (INTEGER, Auto-increment)

#### Field Dictionary

| Field Name | Data Type | Length | Nullable | Required | Unique | Default Value | Lookup Reference | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `call_id` | Integer | 10 | No | Yes | Yes | Auto-Seq | None | Primary Key | `40685` |
| `history_id` | String | 30 | No | Yes | Yes | None | None | Business History ID | `HIS-9901` |
| `process_id` | String | 30 | No | Yes | No | None | `JOB_PROCESS.process_id` | FK Job Process | `PRC-JOB-8821` |
| `job_id` | String | 30 | No | Yes | No | None | `JOB_HEADER.job_id` | FK Work Order | `JOB-2026-0042` |
| `process_code` | String | 30 | No | Yes | No | None | `MASTER_PROCESS.process_code`| Stage Code | `BODY_REPAIR` |
| `technician_id` | String | 30 | Yes | No | No | None | `MASTER_USER.user_id` | Technician ID | `USR-202` |
| `start_at` | Datetime | 24 | No | Yes | No | None | None | Start Timestamp | `2026-07-28T08:00:00Z` |
| `finish_at` | Datetime | 24 | No | Yes | No | None | None | Finish Timestamp | `2026-07-28T11:00:00Z` |
| `duration_hours` | Decimal | 6,2| No | Yes | No | `0.0` | None | Actual Duration Hours| `3.0` |
| `variance_hours` | Decimal | 6,2| No | Yes | No | `0.0` | None | Duration vs Standard | `0.5` |
| `transition_reason`| String| 100 | Yes | No | No | None | None | Reason for transition| `STAGE_ADVANCED` |
| `created_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Record creation | `2026-07-28T11:00:00Z` |
| `created_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Creator identifier | `USR-202` |

---

### 6.4 JOB_DAMAGE Table Specification

#### Purpose
Stores damaged body panel mappings, damage intensity types, repair methods (Repair/Replace), and estimated labor units per panel.

#### Primary Key
- `call_id` (INTEGER, Auto-increment)

#### Field Dictionary

| Field Name | Data Type | Length | Nullable | Required | Unique | Default Value | Lookup Reference | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `call_id` | Integer | 10 | No | Yes | Yes | Auto-Seq | None | Primary Key | `40686` |
| `damage_id` | String | 30 | No | Yes | Yes | None | None | Business Damage ID | `DMG-JOB-001` |
| `job_id` | String | 30 | No | Yes | No | None | `JOB_HEADER.job_id` | FK Work Order | `JOB-2026-0042` |
| `panel_id` | String | 30 | No | Yes | No | None | `MASTER_PANEL.panel_id` | FK Panel | `PNL-001` |
| `damage_type_id`| String | 30 | No | Yes | No | None | `MASTER_DAMAGE_TYPE.damage_type_id`| FK Damage Type | `DMG-002` |
| `repair_action` | String | 20 | No | Yes | No | `REPAIR` | `LOOKUP.REPAIR_ACTION`| Action (REPAIR, REPLACE)| `REPLACE` |
| `estimated_cost`| Decimal | 10,2| No | Yes | No | `0.00` | None | Panel Cost Estimate | `2450000.00` |
| `created_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Record creation | `2026-07-28T08:00:00Z` |
| `created_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Creator identifier | `usr-advisor` |

---

### 6.5 JOB_PHOTO Table Specification

#### Purpose
Stores cloud storage URLs for vehicle intake damage photos, in-progress stage photos, QC defect attachments, and handover photos.

#### Primary Key
- `call_id` (INTEGER, Auto-increment)

#### Field Dictionary

| Field Name | Data Type | Length | Nullable | Required | Unique | Default Value | Lookup Reference | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `call_id` | Integer | 10 | No | Yes | Yes | Auto-Seq | None | Primary Key | `40687` |
| `photo_id` | String | 30 | No | Yes | Yes | None | None | Business Photo ID | `PHT-8812` |
| `job_id` | String | 30 | No | Yes | No | None | `JOB_HEADER.job_id` | FK Work Order | `JOB-2026-0042` |
| `process_id` | String | 30 | Yes | No | No | None | `JOB_PROCESS.process_id` | FK Stage (if applicable)| `PRC-JOB-8821` |
| `photo_type` | String | 30 | No | Yes | No | `INTAKE` | `LOOKUP.PHOTO_TYPE` | Type (INTAKE, QC, HANDOVER)| `INTAKE` |
| `file_url` | String | 255 | No | Yes | No | None | None | Cloud Storage URL | `https://cdn.bpms/f.jpg`|
| `description` | String | 255 | Yes | No | No | None | None | Photo Notes | `Front bumper scratch` |
| `created_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Record creation | `2026-07-28T08:00:00Z` |
| `created_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Creator identifier | `usr-advisor` |

---

### 6.6 JOB_DOCUMENT Table Specification

#### Purpose
Stores digital files, insurance claim approvals, work order PDFs, gate passes, and customer digital signatures.

#### Primary Key
- `call_id` (INTEGER, Auto-increment)

#### Field Dictionary

| Field Name | Data Type | Length | Nullable | Required | Unique | Default Value | Lookup Reference | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `call_id` | Integer | 10 | No | Yes | Yes | Auto-Seq | None | Primary Key | `40688` |
| `document_id` | String | 30 | No | Yes | Yes | None | None | Business Document ID| `DOC-1002` |
| `job_id` | String | 30 | No | Yes | No | None | `JOB_HEADER.job_id` | FK Work Order | `JOB-2026-0042` |
| `doc_type` | String | 30 | No | Yes | No | `WORK_ORDER`| `LOOKUP.DOC_TYPE` | Type (CLAIM_LETTER, GATE_PASS)| `CLAIM_LETTER` |
| `file_name` | String | 100 | No | Yes | No | None | None | File Name | `claim_approval.pdf` |
| `file_url` | String | 255 | No | Yes | No | None | None | Cloud Storage URL | `https://cdn.bpms/d.pdf`|
| `created_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Record creation | `2026-07-28T08:00:00Z` |
| `created_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Creator identifier | `usr-advisor` |

---

### 6.7 JOB_QC Table Specification

#### Purpose
Records Quality Control gateway checklist evaluations, inspector signatures, defect logs, and rework loop approvals.

#### Primary Key
- `call_id` (INTEGER, Auto-increment)

#### Field Dictionary

| Field Name | Data Type | Length | Nullable | Required | Unique | Default Value | Lookup Reference | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `call_id` | Integer | 10 | No | Yes | Yes | Auto-Seq | None | Primary Key | `40689` |
| `qc_id` | String | 30 | No | Yes | Yes | None | None | Business QC ID | `QC-2026-089` |
| `job_id` | String | 30 | No | Yes | No | None | `JOB_HEADER.job_id` | FK Work Order | `JOB-2026-0042` |
| `process_id` | String | 30 | No | Yes | No | None | `JOB_PROCESS.process_id` | FK Stage | `PRC-JOB-8821` |
| `inspector_id` | String | 30 | No | Yes | No | None | `MASTER_USER.user_id` | Inspector User ID | `USR-301` |
| `checklist_code`| String | 50 | No | Yes | No | None | `LOOKUP.QC_CHECKLIST` | Checklist Item Code | `QC-PAINT-GLOSS` |
| `is_passed` | Boolean | 5 | No | Yes | No | `TRUE` | None | Pass/Fail Flag | `FALSE` |
| `defect_notes` | String | 255 | Yes | No | No | None | None | Defect Description | `Minor orange peel` |
| `defect_photo_url`| String| 255 | Yes | No | No | None | None | Defect Photo URL | `https://cdn.bpms/q.jpg`|
| `created_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Record creation | `2026-07-28T12:00:00Z` |
| `created_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Creator identifier | `USR-301` |

---

### 6.8 JOB_STOP Table Specification

#### Purpose
Captures work stoppage events, reason codes (Waiting Parts, Waiting Insurance, Waiting Customer), hold duration, and SLA clock pauses.

#### Primary Key
- `call_id` (INTEGER, Auto-increment)

#### Field Dictionary

| Field Name | Data Type | Length | Nullable | Required | Unique | Default Value | Lookup Reference | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `call_id` | Integer | 10 | No | Yes | Yes | Auto-Seq | None | Primary Key | `40690` |
| `stop_id` | String | 30 | No | Yes | Yes | None | None | Business Stop ID | `STP-2026-012` |
| `job_id` | String | 30 | No | Yes | No | None | `JOB_HEADER.job_id` | FK Work Order | `JOB-2026-0042` |
| `process_id` | String | 30 | No | Yes | No | None | `JOB_PROCESS.process_id` | FK Stage | `PRC-JOB-8821` |
| `stop_reason` | String | 50 | No | Yes | No | None | `LOOKUP.STOP_REASON` | Reason Code | `WAITING_PARTS` |
| `start_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Stoppage Start | `2026-07-28T10:00:00Z` |
| `resolved_at` | Datetime | 24 | Yes | No | No | `NULL` | None | Stoppage Resolution | `2026-07-29T14:30:00Z` |
| `stopped_hours` | Decimal | 6,2| Yes | No | No | `0.0` | None | Total Halted Hours | `28.5` |
| `created_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Record creation | `2026-07-28T10:00:00Z` |
| `created_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Creator identifier | `usr-advisor` |

---

### 6.9 DELIVERY Table Specification

#### Purpose
Records vehicle final handover details, digital gate pass issuance, invoice settlement status, and customer satisfaction ratings.

#### Primary Key
- `call_id` (INTEGER, Auto-increment)

#### Field Dictionary

| Field Name | Data Type | Length | Nullable | Required | Unique | Default Value | Lookup Reference | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `call_id` | Integer | 10 | No | Yes | Yes | Auto-Seq | None | Primary Key | `40691` |
| `delivery_id` | String | 30 | No | Yes | Yes | None | None | Business Delivery ID | `DEL-2026-044` |
| `job_id` | String | 30 | No | Yes | Yes | None | `JOB_HEADER.job_id` | FK Work Order | `JOB-2026-0042` |
| `gate_pass_no` | String | 30 | No | Yes | Yes | None | None | Gate Pass Reference | `GP-2026-07-0089` |
| `recipient_name`| String | 100 | No | Yes | No | None | None | Person Taking Delivery | `Ahmad Subagja` |
| `delivery_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Actual Delivery Time | `2026-08-05T16:30:00Z` |
| `invoice_no` | String | 50 | No | Yes | No | None | None | Invoice Reference No | `INV-2026-8812` |
| `paid_amount` | Decimal | 12,2| No | Yes | No | `0.00` | None | Total Amount Collected | `18000000.00` |
| `satisfaction_rating`| Integer| 1 | Yes | No | No | `5` | None | CSAT Rating (1-5) | `5` |
| `signature_url` | String | 255 | Yes | No | No | None | None | Digital Signature URL | `https://cdn.bpms/s.png`|
| `created_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Record creation | `2026-08-05T16:30:00Z` |
| `created_by` | String | 50 | No | Yes | No | `SYSTEM` | None | Creator identifier | `usr-advisor` |

---

### 6.10 LOG_ACTIVITY Table Specification

#### Purpose
Immutable append-only transaction log storing security events, user mutations, state transitions, and API activity.

#### Primary Key
- `call_id` (INTEGER, Auto-increment)

#### Field Dictionary

| Field Name | Data Type | Length | Nullable | Required | Unique | Default Value | Lookup Reference | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `call_id` | Integer | 10 | No | Yes | Yes | Auto-Seq | None | Primary Key | `40692` |
| `log_id` | String | 30 | No | Yes | Yes | None | None | Business Log ID | `LOG-99201` |
| `user_id` | String | 30 | No | Yes | No | None | `MASTER_USER.user_id` | Actor User ID | `USR-102` |
| `action_code` | String | 50 | No | Yes | No | None | None | Executed Action | `ADVANCE_STAGE` |
| `target_sheet` | String | 50 | No | Yes | No | None | None | Target Sheet | `JOB_PROCESS` |
| `target_call_id`| Integer | 10 | No | Yes | No | None | None | Target Record Key | `40684` |
| `payload_before`| String | 1000| Yes | No | No | None | None | JSON State Before | `{"status":"PENDING"}`|
| `payload_after` | String | 1000| Yes | No | No | None | None | JSON State After | `{"status":"IN_PROGRESS"}`|
| `created_at` | Datetime | 24 | No | Yes | No | `CURRENT` | None | Log Timestamp | `2026-07-28T09:00:00Z` |

---

## 7. Deprecation & Removal of Obsolete Source Tables

The following legacy source sheets have been **permanently deprecated and removed** from the BPMS database specification:
- `TIMELINE_SOURCE`
- `KPI_SOURCE`
- `DASHBOARD_SOURCE`

### Architectural Reason for Removal
Static pre-calculated source tables created sync latencies and data redundancy across Google Sheets. Under the refined BPMS v1.1 architecture, all JPCB Kanban views, executive dashboard metrics, production timelines, and KPI indicators are **calculated dynamically on-the-fly** directly from the transactional Single Source of Truth (`JOB_PROCESS`, `JOB_HEADER`, `JOB_PROCESS_HISTORY`). This guarantees 100% data consistency without background aggregation delay.

---

## 8. Logical Indexing Strategy

To achieve sub-100ms response times over Google Sheets Range operations, BPMS implements a **Logical Indexing Strategy** in Apps Script memory (`CacheService`):

| Index Key Field | Target Table | Primary Usage | Optimization Outcome |
| :--- | :--- | :--- | :--- |
| **`call_id`** | All Tables | Sequential Row Lookup by Primary Key | Direct row calculation: `row = call_id - offset` |
| **`job_no` / `job_id`** | `JOB_HEADER`, `JOB_PROCESS` | Work Order queries | O(1) hash table lookup |
| **`plate_no`** | `JOB_HEADER`, `MASTER_VEHICLE` | Intake vehicle lookup | Quick search without full sheet scan |
| **`status_id`** | `JOB_HEADER` | Active JPCB board filter | Instant filter for active WIP repair orders |
| **`process_id`** | `JOB_PROCESS` | Stage detail lookup | Fast join between process and history |
| **`vendor_id`** | `JOB_PROCESS` | Sublet active work filter | Quick vendor assignment overview |
| **`current_process_id`**| `JOB_HEADER` | Active stage tracking | Direct map to current active stage |
| **`vehicle_in_date`** | `JOB_HEADER` | Date-range analytics query | Fast chronological row slicer |

---

## 9. Google Apps Script Optimization & Performance Architecture

To scale Google Sheets as an enterprise backend database, BPMS applies five core performance optimization patterns in Google Apps Script (`SheetService.gs`):

### 9.1 Spreadsheet Structure & Sheet Naming
- Workbooks enforce explicit tab names matching the schema exactly (`MASTER_USER`, `JOB_HEADER`, `JOB_PROCESS`).
- Row 1 is frozen and reserved for standardized lowercase `snake_case` column headers.

### 9.2 Range & I/O Minimization (Batch Operations)
- **Batch Read (`getDisplayValues()` / `getValues()`):** Read the entire sheet or required column range into memory in a single API call. Never execute `getValue()` inside loops.
- **Batch Write (`setValues()` / `appendRow()`):** Prepare output arrays in memory and commit modifications in a single `setValues()` batch call.

### 9.3 In-Memory Caching (`CacheService`)
- Frequently accessed reference data (`LOOKUP`, `MASTER_PROCESS`, `MASTER_STALL`) is cached in `CacheService` (TTL = 21,600 seconds / 6 hours).
- Primary Key index maps (`job_id -> row_index`) are cached to eliminate full-sheet linear scans.

### 9.4 Concurrency Control (`LockService`)
- Critical transactional writes (e.g., stage advancement, gate pass generation, primary key generation) acquire a script lock via `LockService.getScriptLock().waitLock(10000)`.
- Prevents race conditions during simultaneous shop-floor tablet updates.

### 9.5 Search & Memory Hash Mapping
- Upon sheet read, Apps Script builds an in-memory Map object (`key -> row_array`).
- Subsequent queries filter against the in-memory array rather than issuing repetitive Google Spreadsheet API range requests.

---

## 10. Audit & Data Lifecycle Management

1. **Standardized Audit Column Signature:** Every table contains `created_at`, `created_by`, `updated_at`, `updated_by`, `is_active`, `is_deleted`, `deleted_at`, `deleted_by`.
2. **Soft-Deletion Enforcement:** Records are never physically purged via `deleteRow()`. Deletions update `is_deleted = TRUE` and set `deleted_at` / `deleted_by`.
3. **Data Retention Policy:** Active operational work orders remain in `JOB_HEADER` and `JOB_PROCESS` for 12 months.
4. **Automated Archiving:** Closed jobs older than 365 days are transferred to an `ARCHIVE_BPMS_WORKBOOK` via nightly Apps Script triggers (`CronArchive.gs`).

---

## 11. Revision History

| Version | Date | Description | Author |
| :--- | :--- | :--- | :--- |
| 1.0.0 | 2026-07-28 | Initial approved Database Specification release | Lead Solution Architect |
| 1.1.0 | 2026-07-29 | Standardized primary key to `call_id` (Integer), updated master/job tables to match `BPMS_V1.1_DATABASE.xlsx`, documented `JOB_PROCESS` as Single Source of Truth, deprecated legacy source sheets, added GAS optimizations and complete field dictionaries. | Lead Solution Architect & Database Architect |
