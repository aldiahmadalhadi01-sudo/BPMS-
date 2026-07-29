# 04 - Entity Relationship Diagram (ERD) Specification

- **Version:** 1.0.0
- **Author:** Lead Solution Architect & BPMS Architecture Team
- **Status:** Approved / Single Source of Truth
- **Created Date:** 2026-07-28
- **Last Updated:** 2026-07-28
- **Related Documents:** `docs/01_PROJECT_OVERVIEW.md`, `docs/02_SYSTEM_ARCHITECTURE.md`, `docs/03_DATABASE_SPEC.md`, `docs/04_BUSINESS_RULE.md`
- **Description:** Complete Entity Relationship Diagram (ERD), entity definitions, relationship cardinality matrix, foreign key dependencies, and application-level referential integrity framework for the Body & Paint Management System (BPMS).

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Domain Entity Catalog](#2-domain-entity-catalog)
3. [Full Entity Relationship Diagram (Mermaid)](#3-full-entity-relationship-diagram-mermaid)
4. [Relationship Cardinality & Foreign Key Mapping Table](#4-relationship-cardinality--foreign-key-mapping-table)
5. [Application-Level Referential Integrity Framework](#5-application-level-referential-integrity-framework)
6. [Data Denormalization & Read Performance Optimization](#6-data-denormalization--read-performance-optimization)
7. [Revision History](#7-revision-history)

---

## 1. Executive Summary

The **Body & Paint Management System (BPMS)** persistence tier models complex, multi-stage repair workflows, customer relationships, parts requisitions, quality control gates, and technician allocations. While the underlying persistence storage utilizes **Google Sheets** via **Google Apps Script (GAS)**, the logical domain model strictly adheres to **Third Normal Form (3NF)** relational database standards.

This specification documents the complete Entity Relationship Diagram (ERD), defining all 13 system entities, primary/foreign key linkages, exact cardinality rules (1:1, 1:N, N:M), and the software middleware constraints that enforce referential integrity across Google Sheets tabs.

---

## 2. Domain Entity Catalog

```
+-----------------------------------------------------------------------------------+
|                            BPMS SYSTEM ENTITY CATALOG                             |
+-------------------+---------------------------------------------------------------+
| Entity Name       | Business Domain Scope & Responsibilities                      |
+-------------------+---------------------------------------------------------------+
| CONFIG            | Global system configuration parameters, SLAs, and flags.      |
| LOOKUP            | Standard code reference values, status enums, and labels.    |
| MASTER            | Master registry of Users, Technicians, Bays, Insurers, Sups.  |
| JOB_HEADER        | Central repair order record, VIN, vehicle & customer details. |
| JOB_PROCESS       | Active operational stage execution and technician assignment.  |
| JOB_PROCESS_HISTORY| Historical immutable log of all stage progression events.    |
| JOB_QC            | Detailed quality control inspection items and defect logs.    |
| JOB_PART          | Spare parts requisitions, paint formulas, and material ledger.|
| JOB_STOP          | Stoppage incidents, reason codes, and SLA pause tracking.     |
| DELIVERY          | Vehicle handover, gate pass generation, and survey score.     |
| TIMELINE_SOURCE   | Pre-aggregated time-series source data for Gantt / JPCB.      |
| KPI_SOURCE        | Pre-calculated daily/weekly operational performance metrics.  |
| LOG_ACTIVITY      | Immutable transaction audit log for all system actions.       |
+-------------------+---------------------------------------------------------------+
```

---

## 3. Full Entity Relationship Diagram (Mermaid)

```mermaid
erDiagram
    CONFIG {
        string config_key PK
        string config_value
        string data_type
        string category
    }

    LOOKUP {
        string lookup_id PK
        string category
        string code
        string label
        int display_order
    }

    MASTER {
        string master_id PK
        string type
        string code
        string name
        string email
        string phone
        string role_code
    }

    JOB_HEADER {
        string job_id PK
        string work_order_number UK
        string vin_number
        string license_plate
        string customer_name
        string insurance_id FK
        string advisor_id FK
        string job_status
        string current_stage
        decimal estimated_cost
        timestamp target_delivery_date
    }

    JOB_PROCESS {
        string process_id PK
        string job_id FK
        string stage_code
        string technician_id FK
        string bay_id FK
        string status
        int sla_target_minutes
        timestamp start_time
        timestamp actual_end_time
    }

    JOB_PROCESS_HISTORY {
        string history_id PK
        string job_id FK
        string process_id FK
        string stage_code
        string technician_id FK
        timestamp start_time
        timestamp end_time
        int actual_duration_minutes
    }

    JOB_QC {
        string qc_id PK
        string job_id FK
        string stage_code
        string checklist_item_code
        string inspector_id FK
        string result
        boolean rework_required
    }

    JOB_PART {
        string part_item_id PK
        string job_id FK
        string part_number
        string part_name
        int quantity
        decimal unit_cost
        string status
        string supplier_id FK
    }

    JOB_STOP {
        string stop_id PK
        string job_id FK
        string stage_code
        string stop_reason_code
        timestamp start_time
        timestamp end_time
        decimal stopped_hours
    }

    DELIVERY {
        string delivery_id PK
        string job_id FK
        string gate_pass_number UK
        string delivered_to_name
        timestamp delivery_time
        string invoice_number
        decimal final_amount_paid
        int satisfaction_score
    }

    TIMELINE_SOURCE {
        string timeline_id PK
        string job_id FK
        string stage_code
        timestamp time_start
        timestamp time_end
        decimal duration_hours
    }

    KPI_SOURCE {
        string kpi_id PK
        date metric_date UK
        int total_jobs_in_progress
        int jobs_completed_count
        decimal avg_lead_time_days
        decimal booth_utilization_pct
    }

    LOG_ACTIVITY {
        string log_id PK
        timestamp timestamp
        string actor_id FK
        string action_code
        string target_entity
        string target_id
    }

    %% Entity Relationships
    MASTER ||--o{ JOB_HEADER : "acts as Service Advisor"
    MASTER ||--o{ JOB_HEADER : "acts as Insurance Company"
    MASTER ||--o{ JOB_PROCESS : "assigned as Technician"
    MASTER ||--o{ JOB_PROCESS : "assigned as Repair Bay"
    MASTER ||--o{ JOB_QC : "acts as QC Inspector"
    MASTER ||--o{ JOB_PART : "acts as Parts Supplier"
    MASTER ||--o{ LOG_ACTIVITY : "executes system activity"

    JOB_HEADER ||--o{ JOB_PROCESS : "has active/pending stages"
    JOB_HEADER ||--o{ JOB_PROCESS_HISTORY : "tracks completed stages"
    JOB_HEADER ||--o{ JOB_QC : "contains inspection items"
    JOB_HEADER ||--o{ JOB_PART : "requires parts & materials"
    JOB_HEADER ||--o{ JOB_STOP : "experiences stoppage holds"
    JOB_HEADER ||--|| DELIVERY : "finalized by delivery record"
    JOB_HEADER ||--o{ TIMELINE_SOURCE : "generates timeline entries"

    JOB_PROCESS ||--o{ JOB_PROCESS_HISTORY : "archives execution"
```

---

## 4. Relationship Cardinality & Foreign Key Mapping Table

| Parent Entity | Parent PK | Child Entity | Foreign Key Field | Cardinality | Delete Cascade Rule | Business Meaning |
| :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| `MASTER` | `master_id` | `JOB_HEADER` | `advisor_id` | 1 : N | RESTRICT | Service Advisor responsible for work order. |
| `MASTER` | `master_id` | `JOB_HEADER` | `insurance_id` | 1 : N | RESTRICT | Insurance provider covering claim. |
| `MASTER` | `master_id` | `JOB_PROCESS` | `technician_id` | 1 : N | RESTRICT | Technician assigned to execute stage. |
| `MASTER` | `master_id` | `JOB_PROCESS` | `bay_id` | 1 : N | RESTRICT | Repair Bay / Stall allocated for stage. |
| `MASTER` | `master_id` | `JOB_QC` | `inspector_id` | 1 : N | RESTRICT | QC Inspector conducting gateway check. |
| `MASTER` | `master_id` | `JOB_PART` | `supplier_id` | 1 : N | RESTRICT | External vendor supplying spare part. |
| `JOB_HEADER` | `job_id` | `JOB_PROCESS` | `job_id` | 1 : N | CASCADE (Soft) | Active stages belonging to repair job. |
| `JOB_HEADER` | `job_id` | `JOB_PROCESS_HISTORY`| `job_id` | 1 : N | CASCADE (Soft) | Stage completion audit trail for job. |
| `JOB_HEADER` | `job_id` | `JOB_QC` | `job_id` | 1 : N | CASCADE (Soft) | Inspection checklist results for job. |
| `JOB_HEADER` | `job_id` | `JOB_PART` | `job_id` | 1 : N | CASCADE (Soft) | Requisitioned parts and paint materials. |
| `JOB_HEADER` | `job_id` | `JOB_STOP` | `job_id` | 1 : N | CASCADE (Soft) | Stoppage hold events recorded for job. |
| `JOB_HEADER` | `job_id` | `DELIVERY` | `job_id` | 1 : 1 | CASCADE (Soft) | Final handover and gate pass release. |
| `JOB_HEADER` | `job_id` | `TIMELINE_SOURCE` | `job_id` | 1 : N | CASCADE (Soft) | Time-series data points for Gantt charts. |

---

## 5. Application-Level Referential Integrity Framework

Because Google Sheets does not possess native database engines with automatic foreign key enforcement or `ON DELETE CASCADE` triggers, the **Google Apps Script Data Access Layer (`SheetService.gs`)** strictly enforces referential integrity:

1. **Foreign Key Existence Validation:** Before creating a record in `JOB_HEADER` or `JOB_PROCESS`, `SheetService.gs` verifies that referenced foreign key UUIDs exist in `MASTER` and `JOB_HEADER`.
2. **Soft Deletion Cascade Guard:** When a `JOB_HEADER` record is soft-deleted (`is_deleted` = `TRUE`), `SheetService.gs` executes a bulk update setting `is_deleted` = `TRUE` across all child rows in `JOB_PROCESS`, `JOB_QC`, `JOB_PART`, and `JOB_STOP`.
3. **Unique Constraint Enforcement:** `SheetService.gs` maintains an in-memory hash index of unique fields (`work_order_number`, `gate_pass_number`, `vin_number`) to prevent duplicate row insertions.

---

## 6. Data Denormalization & Read Performance Optimization

To guarantee sub-second initial load times on the frontend React 19 application, specific read-heavy views utilize intentional, controlled denormalization:

```
+-----------------------------------------------------------------------------------+
|                        CONTROLLED DENORMALIZATION PATTERNS                         |
+-------------------+-----------------------------+---------------------------------+
| Target View       | Denormalized Fields Included| Optimization Rationale          |
+-------------------+-----------------------------+---------------------------------+
| Digital JPCB      | `customer_name`,            | Allows rendering JPCB cards in  |
| Kanban Cards      | `license_plate`,            | a single API request without    |
|                   | `vehicle_model`,            | making secondary joins to       |
|                   | `advisor_name`              | Customer or Master sheets.      |
|                   |                             |                                 |
| Executive KPI     | `total_jobs_in_progress`,   | Pre-calculated nightly by       |
| Analytics         | `avg_lead_time_days`,       | `CronScript.gs` to avoid scanning|
|                   | `booth_utilization_pct`     | 50,000+ historical rows on load.|
+-------------------+-----------------------------+---------------------------------+
```

---

## 7. Revision History

| Version | Date | Description | Author |
| :--- | :--- | :--- | :--- |
| 1.0.0 | 2026-07-28 | Initial approved release of Entity Relationship Diagram spec | Lead Solution Architect |
