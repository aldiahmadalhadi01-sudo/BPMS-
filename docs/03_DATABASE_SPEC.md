# 03 - Database Specification

- **Version:** 1.0.0
- **Author:** Lead Solution Architect & BPMS Architecture Team
- **Status:** Approved / Single Source of Truth
- **Created Date:** 2026-07-28
- **Last Updated:** 2026-07-28
- **Related Documents:** `docs/02_SYSTEM_ARCHITECTURE.md`, `docs/04_ERD.md`, `docs/05_BUSINESS_RULE.md`, `docs/07_API_SPEC.md`
- **Description:** Enterprise database specification, sheet structure mapping, data dictionaries, field constraints, primary/foreign keys, business validation rules, and audit fields for the Body & Paint Management System (BPMS).

---

## Table of Contents

1. [Executive Database Overview](#1-executive-database-overview)
2. [Database Design Conventions & Naming Standards](#2-database-design-conventions--naming-standards)
3. [Table Catalog Summary](#3-table-catalog-summary)
4. [Detailed Table Specifications](#4-detailed-table-specifications)
   - [4.1 CONFIG Table Specification](#41-config-table-specification)
   - [4.2 LOOKUP Table Specification](#42-lookup-table-specification)
   - [4.3 MASTER Table Specification](#43-master-table-specification)
   - [4.4 JOB_HEADER Table Specification](#44-job_header-table-specification)
   - [4.5 JOB_PROCESS Table Specification](#45-job_process-table-specification)
   - [4.6 JOB_PROCESS_HISTORY Table Specification](#46-job_process_history-table-specification)
   - [4.7 JOB_QC Table Specification](#47-job_qc-table-specification)
   - [4.8 JOB_PART Table Specification](#48-job_part-table-specification)
   - [4.9 JOB_STOP Table Specification](#49-job_stop-table-specification)
   - [4.10 DELIVERY Table Specification](#410-delivery-table-specification)
   - [4.11 TIMELINE_SOURCE Table Specification](#411-timeline_source-table-specification)
   - [4.12 KPI_SOURCE Table Specification](#412-kpi_source-table-specification)
   - [4.13 LOG_ACTIVITY Table Specification](#413-log_activity-table-specification)
5. [System Metadata & Range Indexing Strategy](#5-system-metadata--range-indexing-strategy)
6. [Audit & Data Lifecycle Management](#6-audit--data-lifecycle-management)
7. [Revision History](#7-revision-history)

---

## 1. Executive Database Overview

The **Body & Paint Management System (BPMS)** persistence layer is architected as a **Relational Spreadsheet Engine** on Google Sheets, managed serverlessly via Google Apps Script (GAS) using structured range abstraction. 

Although stored as tabular sheets within a master Google Workbook, the database enforces relational integrity, primary key uniqueness (UUID v4), explicit foreign key references, standard audit fields, and strict data type constraints. This specification serves as the definitive reference for backend developers, frontend state engineers, and database administrators.

---

## 2. Database Design Conventions & Naming Standards

To ensure software quality and consistency across all system modules, BPMS adheres to strict database conventions:

1. **Table/Sheet Naming:** UPPERCASE snake_case (e.g., `JOB_HEADER`, `JOB_PROCESS`, `LOG_ACTIVITY`).
2. **Column Naming:** lowercase snake_case (e.g., `job_id`, `vin_number`, `created_at`).
3. **Primary Keys:** Named `<table_singular>_id` or `id` formatted as stringified UUID v4 (e.g., `job_id`, `process_id`).
4. **Foreign Keys:** Named `<referenced_table_singular>_id` (e.g., `job_id` referencing `JOB_HEADER.job_id`).
5. **Timestamps:** ISO-8601 UTC string format (`YYYY-MM-DDTHH:mm:ss.sssZ`).
6. **Booleans:** Stored as uppercase strings (`TRUE` / `FALSE`) or boolean primitive values in JSON exchanges.
7. **Soft Deletion:** All operational entities incorporate `is_deleted` (BOOLEAN) and `deleted_at` (TIMESTAMP) audit fields.

---

## 3. Table Catalog Summary

| Table Name | Entity Scope | Primary Purpose | Row Growth Rate |
| :--- | :--- | :--- | :--- |
| **`CONFIG`** | System Config | Stores global key-value configuration parameters & operational flags | Low (Static / Admin Updates) |
| **`LOOKUP`** | Code Master | Maintains standard lookup codes, categories, and enum definitions | Low (Reference Data) |
| **`MASTER`** | Master Data | Stores core workshop entities (Users, Technicians, Bays, Insurers) | Medium (Periodic Master Updates) |
| **`JOB_HEADER`** | Core Work Orders | Central registry for vehicle repair jobs, intake data, and status | High (1 Row per Work Order) |
| **`JOB_PROCESS`** | Active Process | Tracks current active stage progress and technician assignments | High (1 Row per Stage Instance) |
| **`JOB_PROCESS_HISTORY`** | Audit History | Historical log of all stage transitions and duration metrics | Very High (Multiple Rows per Job) |
| **`JOB_QC`** | Quality Assurance | Detailed checklist results, defect logs, and inspection sign-offs | Very High (Multiple Rows per Job) |
| **`JOB_PART`** | Parts & Materials | Spare parts requisitions, paint mixing usage, and material ledger | Very High (Multiple Rows per Job) |
| **`JOB_STOP`** | Stalls & Holds | Tracks job stoppage incidents, reasons, and resolution times | Medium-High (Incident Based) |
| **`DELIVERY`** | Final Handover | Gate pass generation, customer sign-off, and invoice handoffs | High (1 Row per Completed Job) |
| **`TIMELINE_SOURCE`** | Analytics Source | Flattened time-series source data for Gantt & JPCB timeline charts | High (Pre-aggregated Data) |
| **`KPI_SOURCE`** | Analytics Source | Pre-calculated daily/weekly operational KPI performance indicators | Medium (Daily Summary Aggregates) |
| **`LOG_ACTIVITY`** | Audit Log | Immutable system transaction audit trail for security and auditing | Very High (Append-Only Log) |

---

## 4. Detailed Table Specifications

---

### 4.1 CONFIG Table Specification

#### Purpose
Stores global key-value configuration parameters, system operational flags, SLA thresholds, and environment settings.

#### Relationships
- **Parent To:** None (Global configuration provider).
- **Child To:** None.

#### Primary Key
- `config_key` (String)

#### Foreign Keys
- None

#### Business Rules
- `config_key` must be unique across the entire table.
- System critical keys (e.g., `MAX_BOOTH_CAPACITY`, `SLA_DEFAULT_HOURS`) cannot be deleted.

#### Validation Rules
- `is_active` must be `TRUE` for the parameter to be evaluated by the backend logic.

#### Audit Fields
- `created_at`, `created_by`, `updated_at`, `updated_by`, `is_deleted`

#### Field Data Dictionary Table

| Field Name | Data Type | Length | Nullable | Default Value | Description | Example |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `config_key` | String | 64 | No | None | Unique configuration key identifier | `SLA_SPRAY_BOOTH_HOURS` |
| `config_value` | String | 255 | No | None | Configuration value string | `4.5` |
| `data_type` | String | 20 | No | `STRING` | Data type parsing hint (STRING, NUMBER, BOOLEAN, JSON) | `NUMBER` |
| `category` | String | 50 | No | `GENERAL` | Operational grouping category | `SLA_CONFIG` |
| `description` | String | 255 | Yes | None | Human-readable description of configuration parameter | `Target max duration in spray booth` |
| `is_active` | Boolean | 5 | No | `TRUE` | Active configuration flag | `TRUE` |
| `created_at` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Record creation UTC timestamp | `2026-07-28T07:40:42.000Z` |
| `created_by` | String | 36 | No | `SYSTEM` | User ID who created the record | `usr-admin-01` |
| `updated_at` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Record last modification UTC timestamp | `2026-07-28T07:40:42.000Z` |
| `updated_by` | String | 36 | No | `SYSTEM` | User ID who last updated the record | `usr-admin-01` |
| `is_deleted` | Boolean | 5 | No | `FALSE` | Soft deletion flag | `FALSE` |

---

### 4.2 LOOKUP Table Specification

#### Purpose
Maintains standardized lookup codes, categories, status enums, and dropdown reference values used throughout the BPMS application.

#### Relationships
- **Parent To:** Referenced by `JOB_HEADER`, `JOB_PROCESS`, `JOB_QC`, `JOB_STOP` for enum validation.
- **Child To:** None.

#### Primary Key
- `lookup_id` (String UUID v4)

#### Foreign Keys
- None

#### Business Rules
- The combination of `category` and `code` must be unique.
- Sorting order is governed by `display_order`.

#### Validation Rules
- `code` must be uppercase alphanumeric with underscores.

#### Audit Fields
- `created_at`, `created_by`, `updated_at`, `updated_by`, `is_deleted`

#### Field Data Dictionary Table

| Field Name | Data Type | Length | Nullable | Default Value | Description | Example |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `lookup_id` | String | 36 | No | `UUID_V4()` | Primary Key | `lkp-8823-41a2-9901` |
| `category` | String | 50 | No | None | Lookup group category | `JOB_STATUS` |
| `code` | String | 50 | No | None | Standard code value | `IN_PROGRESS` |
| `label` | String | 100 | No | None | Human-readable label for UI | `In Progress` |
| `display_order` | Integer | 5 | No | `1` | Numerical sorting sequence | `2` |
| `color_hex` | String | 7 | Yes | `#3B82F6` | Optional Hex color for UI badges | `#10B981` |
| `is_active` | Boolean | 5 | No | `TRUE` | Active flag | `TRUE` |
| `created_at` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Record creation UTC timestamp | `2026-07-28T07:40:42.000Z` |
| `created_by` | String | 36 | No | `SYSTEM` | User ID who created the record | `usr-admin-01` |
| `updated_at` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Record last modification UTC timestamp | `2026-07-28T07:40:42.000Z` |
| `updated_by` | String | 36 | No | `SYSTEM` | User ID who last updated the record | `usr-admin-01` |
| `is_deleted` | Boolean | 5 | No | `FALSE` | Soft deletion flag | `FALSE` |

---

### 4.3 MASTER Table Specification

#### Purpose
Stores core workshop master entities including system users, technicians, repair bays, insurance providers, and suppliers.

#### Relationships
- **Parent To:** Referenced by `JOB_HEADER` (`advisor_id`, `insurance_id`), `JOB_PROCESS` (`technician_id`, `bay_id`), `JOB_QC` (`inspector_id`).
- **Child To:** None.

#### Primary Key
- `master_id` (String UUID v4)

#### Foreign Keys
- None

#### Business Rules
- `type` differentiates entity classes (`USER`, `TECHNICIAN`, `BAY`, `INSURANCE_COMPANY`, `SUPPLIER`).
- `email` must be unique when `type` is `USER` or `TECHNICIAN`.

#### Validation Rules
- `type` must match one of the predefined master type enums.

#### Audit Fields
- `created_at`, `created_by`, `updated_at`, `updated_by`, `is_deleted`

#### Field Data Dictionary Table

| Field Name | Data Type | Length | Nullable | Default Value | Description | Example |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `master_id` | String | 36 | No | `UUID_V4()` | Primary Key | `mst-1092-8821-3310` |
| `type` | String | 30 | No | None | Entity classification type | `TECHNICIAN` |
| `code` | String | 30 | No | None | Unique entity code | `TECH-004` |
| `name` | String | 100 | No | None | Entity full name or title | `Budi Santoso` |
| `email` | String | 100 | Yes | None | Contact email address | `budi.s@workshop.com` |
| `phone` | String | 20 | Yes | None | Contact phone number | `+6281234567890` |
| `role_code` | String | 30 | Yes | None | Role assigned if type is USER | `BODY_TECHNICIAN` |
| `specialization`| String | 50 | Yes | None | Technician skill specialization | `PAINT_REFINISHING` |
| `capacity` | Integer | 3 | Yes | `1` | Capacity limit if type is BAY | `2` |
| `is_active` | Boolean | 5 | No | `TRUE` | Active entity status | `TRUE` |
| `created_at` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Record creation UTC timestamp | `2026-07-28T07:40:42.000Z` |
| `created_by` | String | 36 | No | `SYSTEM` | User ID who created the record | `usr-admin-01` |
| `updated_at` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Record last modification UTC timestamp | `2026-07-28T07:40:42.000Z` |
| `updated_by` | String | 36 | No | `SYSTEM` | User ID who last updated the record | `usr-admin-01` |
| `is_deleted` | Boolean | 5 | No | `FALSE` | Soft deletion flag | `FALSE` |

---

### 4.4 JOB_HEADER Table Specification

#### Purpose
Functions as the master job order registry, recording vehicle intake, VIN, customer info, repair category, estimated costs, overall SLA status, and current active stage.

#### Relationships
- **Parent To:** `JOB_PROCESS`, `JOB_PROCESS_HISTORY`, `JOB_QC`, `JOB_PART`, `JOB_STOP`, `DELIVERY`.
- **Child To:** `MASTER` (`advisor_id`, `insurance_id`).

#### Primary Key
- `job_id` (String UUID v4)

#### Foreign Keys
- `advisor_id` -> `MASTER.master_id`
- `insurance_id` -> `MASTER.master_id`

#### Business Rules
- `work_order_number` must be unique across all jobs.
- `vin_number` must be 17 characters long.
- `job_status` must transition according to valid state machine rules.

#### Validation Rules
- `estimated_cost` and `approved_cost` must be non-negative numbers.

#### Audit Fields
- `created_at`, `created_by`, `updated_at`, `updated_by`, `is_deleted`

#### Field Data Dictionary Table

| Field Name | Data Type | Length | Nullable | Default Value | Description | Example |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `job_id` | String | 36 | No | `UUID_V4()` | Primary Key | `job-2026-8819-0012` |
| `work_order_number`| String | 30 | No | None | Human-readable work order number | `WO-2026-07-0089` |
| `vin_number` | String | 17 | No | None | Vehicle Identification Number | `MHF21A88200192831` |
| `license_plate` | String | 15 | No | None | Vehicle license plate number | `B 1234 CDG` |
| `vehicle_model` | String | 50 | No | None | Vehicle make and model | `Toyota Fortuner 2.8` |
| `color_code` | String | 30 | No | None | Vehicle paint color code | `070 - White Pearl` |
| `customer_name` | String | 100 | No | None | Customer full name | `Ahmad Alhadi` |
| `customer_phone` | String | 20 | No | None | Customer contact phone | `+628119876543` |
| `insurance_id` | String | 36 | Yes | None | FK referencing MASTER | `mst-ins-002` |
| `claim_number` | String | 50 | Yes | None | Insurance claim authorization number | `CLM-99201-AXA` |
| `advisor_id` | String | 36 | No | None | FK referencing MASTER advisor | `mst-adv-004` |
| `repair_category`| String | 20 | No | `LIGHT` | Repair intensity (LIGHT, MEDIUM, HEAVY) | `MEDIUM` |
| `job_status` | String | 30 | No | `REGISTERED` | Overall job status | `IN_PROGRESS` |
| `current_stage` | String | 30 | No | `RECEPTION` | Current operational stage code | `SPRAY_BOOTH` |
| `estimated_cost` | Decimal | 12,2 | No | `0.00` | Initial repair estimate | `12500000.00` |
| `approved_cost` | Decimal | 12,2 | No | `0.00` | Insurance approved cost | `12000000.00` |
| `target_delivery_date`| Timestamp | 24 | No | None | Promised customer delivery date | `2026-08-05T10:00:00.000Z` |
| `created_at` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Record creation UTC timestamp | `2026-07-28T07:40:42.000Z` |
| `created_by` | String | 36 | No | `SYSTEM` | User ID who created the record | `usr-advisor-01` |
| `updated_at` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Record last modification UTC timestamp | `2026-07-28T07:40:42.000Z` |
| `updated_by` | String | 36 | No | `SYSTEM` | User ID who last updated the record | `usr-advisor-01` |
| `is_deleted` | Boolean | 5 | No | `FALSE` | Soft deletion flag | `FALSE` |

---

### 4.5 JOB_PROCESS Table Specification

#### Purpose
Tracks active process stages, current technician assignments, assigned repair bays, start times, target SLA durations, and stage execution statuses.

#### Relationships
- **Parent To:** `JOB_PROCESS_HISTORY`.
- **Child To:** `JOB_HEADER` (`job_id`), `MASTER` (`technician_id`, `bay_id`).

#### Primary Key
- `process_id` (String UUID v4)

#### Foreign Keys
- `job_id` -> `JOB_HEADER.job_id`
- `technician_id` -> `MASTER.master_id`
- `bay_id` -> `MASTER.master_id`

#### Business Rules
- Only one process per `job_id` can have status `IN_PROGRESS` at any given time.
- `actual_end_time` must be null while the process is `IN_PROGRESS` or `PENDING`.

#### Validation Rules
- `stage_code` must match a valid stage code in `LOOKUP`.

#### Audit Fields
- `created_at`, `created_by`, `updated_at`, `updated_by`, `is_deleted`

#### Field Data Dictionary Table

| Field Name | Data Type | Length | Nullable | Default Value | Description | Example |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `process_id` | String | 36 | No | `UUID_V4()` | Primary Key | `prc-9910-4421-8801` |
| `job_id` | String | 36 | No | None | FK referencing JOB_HEADER | `job-2026-8819-0012` |
| `stage_code` | String | 30 | No | None | Operational stage code | `SPRAY_BOOTH` |
| `technician_id` | String | 36 | Yes | None | FK referencing MASTER technician | `mst-tech-008` |
| `bay_id` | String | 36 | Yes | None | FK referencing MASTER repair bay | `mst-bay-002` |
| `status` | String | 20 | No | `PENDING` | Stage status (PENDING, IN_PROGRESS, COMPLETED, PAUSED) | `IN_PROGRESS` |
| `sla_target_minutes`| Integer | 5 | No | `120` | SLA target duration in minutes | `240` |
| `start_time` | Timestamp | 24 | Yes | None | Stage actual start timestamp | `2026-07-28T08:15:00.000Z` |
| `actual_end_time`| Timestamp | 24 | Yes | None | Stage actual completion timestamp | `2026-07-28T11:45:00.000Z` |
| `duration_minutes`| Integer | 5 | Yes | `0` | Calculated actual duration in minutes | `210` |
| `created_at` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Record creation UTC timestamp | `2026-07-28T07:40:42.000Z` |
| `created_by` | String | 36 | No | `SYSTEM` | User ID who created the record | `usr-manager-01` |
| `updated_at` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Record last modification UTC timestamp | `2026-07-28T07:40:42.000Z` |
| `updated_by` | String | 36 | No | `SYSTEM` | User ID who last updated the record | `usr-manager-01` |
| `is_deleted` | Boolean | 5 | No | `FALSE` | Soft deletion flag | `FALSE` |

---

### 4.6 JOB_PROCESS_HISTORY Table Specification

#### Purpose
Stores an immutable, historical record of every process stage transition, technician re-assignment, duration metric, and stage variance for reporting and analysis.

#### Relationships
- **Parent To:** None (Audit & reporting log).
- **Child To:** `JOB_HEADER` (`job_id`), `JOB_PROCESS` (`process_id`).

#### Primary Key
- `history_id` (String UUID v4)

#### Foreign Keys
- `job_id` -> `JOB_HEADER.job_id`
- `process_id` -> `JOB_PROCESS.process_id`

#### Business Rules
- Append-only records; history rows must never be updated or edited once created.

#### Validation Rules
- `variance_minutes` = `actual_duration_minutes` - `sla_target_minutes`.

#### Audit Fields
- `created_at`, `created_by`, `updated_at`, `updated_by`, `is_deleted`

#### Field Data Dictionary Table

| Field Name | Data Type | Length | Nullable | Default Value | Description | Example |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `history_id` | String | 36 | No | `UUID_V4()` | Primary Key | `his-7712-3310-1102` |
| `job_id` | String | 36 | No | None | FK referencing JOB_HEADER | `job-2026-8819-0012` |
| `process_id` | String | 36 | No | None | FK referencing JOB_PROCESS | `prc-9910-4421-8801` |
| `stage_code` | String | 30 | No | None | Stage code executed | `BODY_REPAIR` |
| `technician_id` | String | 36 | No | None | Technician who performed stage | `mst-tech-004` |
| `bay_id` | String | 36 | No | None | Bay utilized | `mst-bay-001` |
| `start_time` | Timestamp | 24 | No | None | Stage execution start timestamp | `2026-07-27T09:00:00.000Z` |
| `end_time` | Timestamp | 24 | No | None | Stage execution end timestamp | `2026-07-27T13:30:00.000Z` |
| `sla_target_minutes`| Integer | 5 | No | `0` | Expected SLA duration | `240` |
| `actual_duration_minutes`| Integer | 5 | No | `0` | Actual elapsed duration | `270` |
| `variance_minutes`| Integer | 5 | No | `0` | Duration variance vs target | `30` |
| `transition_reason`| String | 100 | Yes | `STAGE_COMPLETED` | Reason for transition | `NORMAL_STAGE_ADVANCE` |
| `created_at` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Record creation UTC timestamp | `2026-07-28T07:40:42.000Z` |
| `created_by` | String | 36 | No | `SYSTEM` | User ID who created the record | `usr-tech-04` |
| `updated_at` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Record last modification UTC timestamp | `2026-07-28T07:40:42.000Z` |
| `updated_by` | String | 36 | No | `SYSTEM` | User ID who last updated the record | `usr-tech-04` |
| `is_deleted` | Boolean | 5 | No | `FALSE` | Soft deletion flag | `FALSE` |

---

### 4.7 JOB_QC Table Specification

#### Purpose
Records multi-stage Quality Control inspection item results, defect classifications, inspector IDs, photo attachments, and rework authorization triggers.

#### Relationships
- **Parent To:** None.
- **Child To:** `JOB_HEADER` (`job_id`), `MASTER` (`inspector_id`).

#### Primary Key
- `qc_id` (String UUID v4)

#### Foreign Keys
- `job_id` -> `JOB_HEADER.job_id`
- `inspector_id` -> `MASTER.master_id`

#### Business Rules
- If `result` is `FAIL`, `rework_required` must be `TRUE`, and `defect_description` is mandatory.
- A job cannot advance past a gateway stage until all corresponding QC items have result `PASS`.

#### Validation Rules
- `result` must be one of `PASS`, `FAIL`, or `NOT_APPLICABLE`.

#### Audit Fields
- `created_at`, `created_by`, `updated_at`, `updated_by`, `is_deleted`

#### Field Data Dictionary Table

| Field Name | Data Type | Length | Nullable | Default Value | Description | Example |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `qc_id` | String | 36 | No | `UUID_V4()` | Primary Key | `qc-5510-2219-9940` |
| `job_id` | String | 36 | No | None | FK referencing JOB_HEADER | `job-2026-8819-0012` |
| `stage_code` | String | 30 | No | None | Stage inspected | `PAINT_FINISHING` |
| `checklist_item_code`| String | 50 | No | None | Checklist item identifier code | `CHK_PAINT_ORANGE_PEEL` |
| `inspector_id` | String | 36 | No | None | FK referencing MASTER inspector | `mst-qc-002` |
| `result` | String | 20 | No | `PASS` | Inspection result (PASS, FAIL, N/A) | `FAIL` |
| `defect_description`| String | 255 | Yes | None | Details if inspection failed | `Minor orange peel on rear left panel` |
| `defect_photo_url` | String | 255 | Yes | None | Cloud URL of defect image | `https://storage.workspace/qc/img_9921.jpg` |
| `rework_required` | Boolean | 5 | No | `FALSE` | Flag indicating rework loop needed | `TRUE` |
| `rework_stage_target`| String | 30 | Yes | None | Stage to route job back to | `SURFACE_PREPARATION` |
| `created_at` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Record creation UTC timestamp | `2026-07-28T07:40:42.000Z` |
| `created_by` | String | 36 | No | `SYSTEM` | User ID who created the record | `usr-qc-02` |
| `updated_at` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Record last modification UTC timestamp | `2026-07-28T07:40:42.000Z` |
| `updated_by` | String | 36 | No | `SYSTEM` | User ID who last updated the record | `usr-qc-02` |
| `is_deleted` | Boolean | 5 | No | `FALSE` | Soft deletion flag | `FALSE` |

---

### 4.8 JOB_PART Table Specification

#### Purpose
Manages replacement spare parts requisitions, paint material consumption formulas, unit costs, fulfillment statuses, and supplier delivery tracking.

#### Relationships
- **Parent To:** None.
- **Child To:** `JOB_HEADER` (`job_id`), `MASTER` (`supplier_id`).

#### Primary Key
- `part_item_id` (String UUID v4)

#### Foreign Keys
- `job_id` -> `JOB_HEADER.job_id`
- `supplier_id` -> `MASTER.master_id`

#### Business Rules
- `total_cost` = `quantity` * `unit_cost`.
- Status must transition: `REQUESTED` -> `ORDERED` -> `RECEIVED` -> `INSTALLED`.

#### Validation Rules
- `quantity` must be greater than zero.

#### Audit Fields
- `created_at`, `created_by`, `updated_at`, `updated_by`, `is_deleted`

#### Field Data Dictionary Table

| Field Name | Data Type | Length | Nullable | Default Value | Description | Example |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `part_item_id` | String | 36 | No | `UUID_V4()` | Primary Key | `prt-4412-1102-8821` |
| `job_id` | String | 36 | No | None | FK referencing JOB_HEADER | `job-2026-8819-0012` |
| `part_number` | String | 50 | No | None | OEM part number | `52119-0K980` |
| `part_name` | String | 100 | No | None | Part description | `Front Bumper Cover` |
| `quantity` | Integer | 4 | No | `1` | Requisition quantity | `1` |
| `unit_cost` | Decimal | 10,2 | No | `0.00` | Unit price | `1850000.00` |
| `total_cost` | Decimal | 12,2 | No | `0.00` | Extended cost | `1850000.00` |
| `status` | String | 20 | No | `REQUESTED` | Fulfillment status | `RECEIVED` |
| `supplier_id` | String | 36 | Yes | None | FK referencing MASTER supplier | `mst-sup-001` |
| `eta_delivery_date`| Timestamp | 24 | Yes | None | Estimated part arrival date | `2026-07-30T14:00:00.000Z` |
| `actual_arrival_date`| Timestamp| 24 | Yes | None | Actual part receipt timestamp | `2026-07-30T11:20:00.000Z` |
| `created_at` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Record creation UTC timestamp | `2026-07-28T07:40:42.000Z` |
| `created_by` | String | 36 | No | `SYSTEM` | User ID who created the record | `usr-parts-01` |
| `updated_at` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Record last modification UTC timestamp | `2026-07-28T07:40:42.000Z` |
| `updated_by` | String | 36 | No | `SYSTEM` | User ID who last updated the record | `usr-parts-01` |
| `is_deleted` | Boolean | 5 | No | `FALSE` | Soft deletion flag | `FALSE` |

---

### 4.9 JOB_STOP Table Specification

#### Purpose
Captures work stoppage incidents, reason codes (e.g., waiting for parts, insurance approval hold, customer authorization hold), stall start/end times, and duration impact.

#### Relationships
- **Parent To:** None.
- **Child To:** `JOB_HEADER` (`job_id`), `LOOKUP` (`stop_reason_code`).

#### Primary Key
- `stop_id` (String UUID v4)

#### Foreign Keys
- `job_id` -> `JOB_HEADER.job_id`

#### Business Rules
- While an active `JOB_STOP` record has a null `end_time`, the associated job's SLA clock is paused.
- Upon resolution (`end_time` logged), `stopped_hours` is automatically computed.

#### Validation Rules
- `stop_reason_code` must match a valid code in `LOOKUP`.

#### Audit Fields
- `created_at`, `created_by`, `updated_at`, `updated_by`, `is_deleted`

#### Field Data Dictionary Table

| Field Name | Data Type | Length | Nullable | Default Value | Description | Example |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `stop_id` | String | 36 | No | `UUID_V4()` | Primary Key | `stp-3301-8821-4410` |
| `job_id` | String | 36 | No | None | FK referencing JOB_HEADER | `job-2026-8819-0012` |
| `stage_code` | String | 30 | No | None | Stage where stoppage occurred | `REASSEMBLY` |
| `stop_reason_code` | String | 30 | No | None | Stoppage reason code | `WAITING_FOR_PARTS` |
| `start_time` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Stoppage start timestamp | `2026-07-28T10:00:00.000Z` |
| `end_time` | Timestamp | 24 | Yes | None | Stoppage resolution timestamp | `2026-07-29T14:30:00.000Z` |
| `stopped_hours` | Decimal | 6,2 | Yes | `0.00` | Total hours halted | `28.50` |
| `notes` | String | 255 | Yes | None | Stoppage notes / details | `Waiting for right headlight bracket` |
| `resolved_by` | String | 36 | Yes | None | User ID who resolved stoppage | `usr-parts-01` |
| `created_at` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Record creation UTC timestamp | `2026-07-28T07:40:42.000Z` |
| `created_by` | String | 36 | No | `SYSTEM` | User ID who created the record | `usr-advisor-01` |
| `updated_at` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Record last modification UTC timestamp | `2026-07-28T07:40:42.000Z` |
| `updated_by` | String | 36 | No | `SYSTEM` | User ID who last updated the record | `usr-advisor-01` |
| `is_deleted` | Boolean | 5 | No | `FALSE` | Soft deletion flag | `FALSE` |

---

### 4.10 DELIVERY Table Specification

#### Purpose
Stores final vehicle delivery handovers, customer sign-off details, gate pass numbers, billing status handoffs, and final satisfaction survey ratings.

#### Relationships
- **Parent To:** None.
- **Child To:** `JOB_HEADER` (`job_id`).

#### Primary Key
- `delivery_id` (String UUID v4)

#### Foreign Keys
- `job_id` -> `JOB_HEADER.job_id`

#### Business Rules
- A delivery record can only be created when `job_status` in `JOB_HEADER` is `READY_FOR_DELIVERY`.
- Upon creating a delivery record, `job_status` transitions to `CLOSED`.

#### Validation Rules
- `satisfaction_score` must be an integer between 1 and 5.

#### Audit Fields
- `created_at`, `created_by`, `updated_at`, `updated_by`, `is_deleted`

#### Field Data Dictionary Table

| Field Name | Data Type | Length | Nullable | Default Value | Description | Example |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `delivery_id` | String | 36 | No | `UUID_V4()` | Primary Key | `del-9910-3320-1188` |
| `job_id` | String | 36 | No | None | FK referencing JOB_HEADER | `job-2026-8819-0012` |
| `gate_pass_number` | String | 30 | No | None | Generated security gate pass number | `GP-2026-07-0044` |
| `delivered_to_name`| String | 100 | No | None | Name of person taking delivery | `Ahmad Alhadi` |
| `delivery_time` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Actual delivery timestamp | `2026-08-01T15:30:00.000Z` |
| `invoice_number` | String | 50 | No | None | Final accounting invoice number | `INV-2026-8819` |
| `final_amount_paid`| Decimal | 12,2 | No | `0.00` | Total collected revenue | `12000000.00` |
| `satisfaction_score`| Integer | 1 | Yes | None | Customer survey rating (1 to 5) | `5` |
| `customer_signature_url`| String| 255 | Yes | None | Cloud URL of digital sign-off | `https://storage.workspace/sig/sig_8819.png` |
| `created_at` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Record creation UTC timestamp | `2026-07-28T07:40:42.000Z` |
| `created_by` | String | 36 | No | `SYSTEM` | User ID who created the record | `usr-advisor-01` |
| `updated_at` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Record last modification UTC timestamp | `2026-07-28T07:40:42.000Z` |
| `updated_by` | String | 36 | No | `SYSTEM` | User ID who last updated the record | `usr-advisor-01` |
| `is_deleted` | Boolean | 5 | No | `FALSE` | Soft deletion flag | `FALSE` |

---

### 4.11 TIMELINE_SOURCE Table Specification

#### Purpose
Serves as a pre-flattened, time-series source sheet for rendering Gantt charts, Digital JPCB historical timelines, and workshop floor velocity visualizations.

#### Relationships
- **Parent To:** None (Analytics read-optimized table).
- **Child To:** `JOB_HEADER` (`job_id`).

#### Primary Key
- `timeline_id` (String UUID v4)

#### Foreign Keys
- `job_id` -> `JOB_HEADER.job_id`

#### Business Rules
- Population is automatically triggered upon stage completion via background Apps Script routines.

#### Validation Rules
- `time_start` must precede `time_end`.

#### Audit Fields
- `created_at`, `created_by`, `updated_at`, `updated_by`, `is_deleted`

#### Field Data Dictionary Table

| Field Name | Data Type | Length | Nullable | Default Value | Description | Example |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `timeline_id` | String | 36 | No | `UUID_V4()` | Primary Key | `tml-1102-4410-8823` |
| `job_id` | String | 36 | No | None | FK referencing JOB_HEADER | `job-2026-8819-0012` |
| `work_order_number`| String | 30 | No | None | Work order reference | `WO-2026-07-0089` |
| `stage_code` | String | 30 | No | None | Stage name | `SURFACE_PREPARATION` |
| `time_start` | Timestamp | 24 | No | None | Stage entry timestamp | `2026-07-27T10:00:00.000Z` |
| `time_end` | Timestamp | 24 | No | None | Stage exit timestamp | `2026-07-27T14:00:00.000Z` |
| `duration_hours` | Decimal | 6,2 | No | `0.00` | Duration in hours | `4.00` |
| `is_delay_flag` | Boolean | 5 | No | `FALSE` | Flagged if stage exceeded SLA | `TRUE` |
| `created_at` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Record creation UTC timestamp | `2026-07-28T07:40:42.000Z` |
| `created_by` | String | 36 | No | `SYSTEM` | User ID who created the record | `SYSTEM` |
| `updated_at` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Record last modification UTC timestamp | `2026-07-28T07:40:42.000Z` |
| `updated_by` | String | 36 | No | `SYSTEM` | User ID who last updated the record | `SYSTEM` |
| `is_deleted` | Boolean | 5 | No | `FALSE` | Soft deletion flag | `FALSE` |

---

### 4.12 KPI_SOURCE Table Specification

#### Purpose
Stores daily and weekly pre-aggregated key performance metrics for fast rendering on Executive Dashboards without expensive full-table scans.

#### Relationships
- **Parent To:** None (Dashboard read-optimized source table).
- **Child To:** None.

#### Primary Key
- `kpi_id` (String UUID v4)

#### Foreign Keys
- None

#### Business Rules
- Aggregated nightly via scheduled Apps Script triggers (`CronScript.gs`).

#### Validation Rules
- `first_time_pass_rate` must be a percentage between 0.00 and 100.00.

#### Audit Fields
- `created_at`, `created_by`, `updated_at`, `updated_by`, `is_deleted`

#### Field Data Dictionary Table

| Field Name | Data Type | Length | Nullable | Default Value | Description | Example |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `kpi_id` | String | 36 | No | `UUID_V4()` | Primary Key | `kpi-8810-3320-1102` |
| `metric_date` | Date | 10 | No | None | Aggregation target date (YYYY-MM-DD) | `2026-07-27` |
| `total_jobs_in_progress`| Integer | 5 | No | `0` | Active job count | `42` |
| `jobs_completed_count` | Integer | 5 | No | `0` | Jobs closed on date | `8` |
| `avg_lead_time_days` | Decimal | 5,2 | No | `0.00` | Average cycle time in days | `7.40` |
| `booth_utilization_pct` | Decimal | 5,2 | No | `0.00` | Spray booth capacity used % | `84.50` |
| `first_time_pass_rate` | Decimal | 5,2 | No | `0.00` | Final QC pass rate % | `92.00` |
| `total_revenue_generated`| Decimal | 12,2| No | `0.00` | Total closed revenue | `96000000.00` |
| `created_at` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Record creation UTC timestamp | `2026-07-28T07:40:42.000Z` |
| `created_by` | String | 36 | No | `SYSTEM` | User ID who created the record | `SYSTEM` |
| `updated_at` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Record last modification UTC timestamp | `2026-07-28T07:40:42.000Z` |
| `updated_by` | String | 36 | No | `SYSTEM` | User ID who last updated the record | `SYSTEM` |
| `is_deleted` | Boolean | 5 | No | `FALSE` | Soft deletion flag | `FALSE` |

---

### 4.13 LOG_ACTIVITY Table Specification

#### Purpose
Stores an immutable, append-only log of all system transactions, user authentication events, state mutations, and administrative overrides for security auditing.

#### Relationships
- **Parent To:** None.
- **Child To:** `MASTER` (`actor_id`).

#### Primary Key
- `log_id` (String UUID v4)

#### Foreign Keys
- `actor_id` -> `MASTER.master_id`

#### Business Rules
- Append-only table; rows can never be edited or deleted by any user or API action.

#### Validation Rules
- `action_code` must match a recognized system activity code.

#### Audit Fields
- `created_at` (Logged timestamp).

#### Field Data Dictionary Table

| Field Name | Data Type | Length | Nullable | Default Value | Description | Example |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `log_id` | String | 36 | No | `UUID_V4()` | Primary Key | `log-9920-1102-4410` |
| `timestamp` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Log execution timestamp | `2026-07-28T07:40:42.000Z` |
| `actor_id` | String | 36 | No | None | User who performed action | `usr-advisor-01` |
| `actor_role` | String | 30 | No | None | User role during action | `SERVICE_ADVISOR` |
| `action_code` | String | 50 | No | None | System action code executed | `UPDATE_JOB_STAGE` |
| `target_entity` | String | 30 | No | None | Target database table | `JOB_HEADER` |
| `target_id` | String | 36 | No | None | Target record primary key | `job-2026-8819-0012` |
| `previous_state_json`| String | 1000| Yes | None | Snapshot before modification | `{"stage":"PREPARATION"}` |
| `new_state_json` | String | 1000| Yes | None | Snapshot after modification | `{"stage":"SPRAY_BOOTH"}` |
| `ip_address` | String | 45 | Yes | None | Client IP address | `180.252.12.94` |
| `created_at` | Timestamp | 24 | No | `CURRENT_TIMESTAMP` | Record creation UTC timestamp | `2026-07-28T07:40:42.000Z` |

---

## 5. System Metadata & Range Indexing Strategy

To achieve high-performance query speeds over Google Sheets without scanning thousands of unneeded rows, BPMS uses a **Named Range Indexing Strategy**:

1. **Range Cache Mapping:** The Google Apps Script layer maintains in-memory row index offsets in `CacheService`.
2. **Metadata Header Registration:** Row 1 of every sheet contains exact column keys matching the data dictionaries above.
3. **Primary Key Hash Lookup:** When a single job is requested, `SheetService.gs` queries the primary key index map rather than iterating row-by-row.

---

## 6. Audit & Data Lifecycle Management

1. **Retention Period:** Active operational jobs (`JOB_HEADER`, `JOB_PROCESS`) remain in the main sheet for 12 months.
2. **Archival Trigger:** Closed jobs older than 365 days are automatically transferred to an `ARCHIVE_MASTER_DB` workbook via an automated nightly Google Apps Script trigger.
3. **Backup Frequency:** Google Sheets Version History is complemented by automated nightly workbook snapshots backed up to Google Drive.

---

## 7. Revision History

| Version | Date | Description | Author |
| :--- | :--- | :--- | :--- |
| 1.0.0 | 2026-07-28 | Complete 13-table database specification release | Lead Solution Architect |
