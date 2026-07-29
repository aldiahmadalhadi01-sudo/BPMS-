# 06 - Operational Workflows Specification

- **Version:** 1.0.0
- **Author:** Lead Solution Architect & BPMS Operations Team
- **Status:** Approved / Single Source of Truth
- **Created Date:** 2026-07-28
- **Last Updated:** 2026-07-28
- **Related Documents:** `docs/01_PROJECT_OVERVIEW.md`, `docs/02_SYSTEM_ARCHITECTURE.md`, `docs/04_BUSINESS_RULE.md`, `docs/09_DIGITAL_JPCB.md`
- **Description:** Complete specification of end-to-end collision repair operational workflows, state transition mechanics, exception handling loops, and actor-responsibility matrices for the Body & Paint Management System (BPMS).

---

## Table of Contents

1. [Executive Overview](#1-executive-overview)
2. [End-to-End Repair Order Lifecycle](#2-end-to-end-repair-order-lifecycle)
3. [1. Vehicle Intake & Reception Flow](#1-vehicle-intake--reception-flow)
4. [2. Estimation & Insurance Approval Flow](#2-estimation--insurance-approval-flow)
5. [3. Body & Paint Production Line Flow](#3-body--paint-production-line-flow)
6. [4. Quality Assurance & Delivery Flow](#4-quality-assurance--delivery-flow)
7. [5. Exception & Rework Handling Sequences](#5-exception--rework-handling-sequences)
8. [6. State Machine Matrix](#6-state-machine-matrix)
9. [Revision History](#7-revision-history)

---

## 1. Executive Overview

In a high-throughput automotive Body & Paint (BP) workshop, process bottlenecks directly impair key performance indicators such as **Cycle Time (Days per Car)**, **Touch Time Ratio**, and **Spray Booth Utilization**. 

BPMS strictly orchestrates the flow of vehicles through deterministic workflow states. Each state transition enforces specific business prerequisites, actor authorizations, digital artifact captures (e.g., damage photos, QC signatures), and automatic SLA clock controls.

---

## 2. End-to-End Repair Order Lifecycle

```
+---------------------------------------------------------------------------------------------------+
|                              BPMS END-TO-END REPAIR ORDER LIFECYCLE                               |
+---------------------------------------------------------------------------------------------------+
|                                                                                                   |
|  [ Customer Arrival ] ➔ [ Intake & Photo Walkaround ] ➔ [ Estimate & Insurance Claim Approval ]  |
|                                                                                                   |
|                                          │                                                        |
|                                          ▼                                                        |
|  [ Reassembly & Detailing ] ◄── [ Spray Booth Refinishing ] ◄── [ Body Repair & Prep Phase ]      |
|                                                                                                   |
|            │                                                                                      |
|            ▼                                                                                      |
|  [ Final Multi-Point QC ] ➔ [ Settlement & Gate Pass ] ➔ [ Vehicle Handover & Exit ]             |
|                                                                                                   |
+---------------------------------------------------------------------------------------------------+
```

---

## 1. Vehicle Intake & Reception Flow

The Reception phase establishes the physical asset condition, customer identity, and initial repair estimate.

```mermaid
sequenceDiagram
    autonumber
    actor Customer
    actor SA as Service Advisor
    participant BPMS as BPMS React App
    participant GAS as GAS Backend Engine
    participant DB as Google Sheets DB

    Customer->>SA: Arrives at Workshop Reception
    SA->>BPMS: Open Intake Module (Tablet/Desktop)
    SA->>BPMS: Input License Plate / Search Existing Customer
    BPMS->>GAS: Dispatch `searchCustomer` / `checkActiveVehicle`
    GAS->>DB: Query `JOB_HEADER` and `MASTER`
    DB-->>GAS: Return Active Status & Profile Data
    
    alt Active Job Exists
        GAS-->>BPMS: Error: Vehicle already has Active Job WO-2026-XX
        BPMS-->>SA: Display Active Job Alert Modal
    else Vehicle Clear for Registration
        SA->>BPMS: Complete Walkaround & Capture 4 Exterior Photos
        SA->>BPMS: Select Repair Type (INSURANCE / CASH)
        SA->>BPMS: Submit Intake Order
        BPMS->>GAS: Dispatch `createJobHeader`
        GAS->>DB: Append Row to `JOB_HEADER` & Write Audit Log
        GAS-->>BPMS: Return `work_order_number` (WO-2026-07-0042)
        BPMS-->>SA: Display Success Toast & Print Vehicle Tag
    end
```

---

## 2. Estimation & Insurance Approval Flow

```mermaid
flowchart TD
    WOIssued[Work Order Issued] --> PrepEstimate[SA Prepares Detailed Line Item Estimate]
    PrepEstimate --> CheckType{Repair Type?}
    
    CheckType -- CASH --> CustomerReview[Present Estimate to Customer]
    CustomerReview --> CustApproved{Customer Signs Estimate?}
    CustApproved -- YES --> ScheduleJob[Set Job Status = READY_FOR_PRODUCTION]
    CustApproved -- NO --> CancelJob[Set Job Status = CANCELLED]
    
    CheckType -- INSURANCE --> SubmitInsurer[Submit Appraisal to Insurance Surveyor]
    SubmitInsurer --> InsurerReview{Insurance Approval Received?}
    InsurerReview -- REJECTED --> ReviseEstimate[Adjust Estimate Scope & Re-submit]
    ReviseEstimate --> SubmitInsurer
    InsurerReview -- APPROVED --> UploadSPK[Upload Insurance Authorization / SPK]
    UploadSPK --> ScheduleJob
    
    ScheduleJob --> TriggerJPCB[Card Appears on Digital JPCB Buffer Lane]
```

---

## 3. Body & Paint Production Line Flow

The physical repair process follows a non-skippable 6-stage sequence:

```mermaid
stateDiagram-v2
    [*] --> Disassembly: Group Head Assigns Technician & Bay
    Disassembly --> Body_Repair: Parts Verified & Teardown Passed
    Body_Repair --> Surface_Prep: Frame Alignment & Metal Work Passed
    Surface_Prep --> Spray_Booth: Surface Prep QC = PASS & Paint Mixed
    Spray_Booth --> Reassembly: Paint Cured & Gloss Check Passed
    Reassembly --> Final_QC: Trim, Panel Alignment & Detailing Done
    Final_QC --> [*]: Final QC Sign-off Completed
```

### Stage Execution & SLA Clock Interaction Matrix

| Production Stage | Primary Qualified Role | Required Physical Location | SLA Target Duration | Mandatory Exit Artifact |
| :--- | :--- | :--- | :---: | :--- |
| **1. Disassembly** | Panel Technician | `BODY_REPAIR_BAY` | 2.0 - 4.0 Hours | Teardown Damage Photo |
| **2. Body Repair** | Frame Specialist | `BODY_REPAIR_BAY` | 4.0 - 28.0 Hours | Metal Straightness Check |
| **3. Surface Prep** | Painter Assistant | `PREPARATION_BAY` | 4.0 - 16.0 Hours | Primer Sanding QC Pass |
| **4. Spray Booth** | Senior Painter | `SPRAY_BOOTH` | 3.0 - 6.0 Hours | Paint Code Formula Log |
| **5. Reassembly** | Assembly Technician | `DETAILING_BAY` | 3.0 - 12.0 Hours | Panel Gap & Torque Check |
| **6. Final QC** | QC Inspector | `INSPECTION_BAY` | 1.0 - 2.0 Hours | Digital Multi-Point Checklist |

---

## 4. Quality Assurance & Delivery Flow

```mermaid
flowchart TD
    FinishReassembly[Reassembly Stage Complete] --> QCNotice[Notify QC Inspector via System]
    QCNotice --> PerformQC[QC Inspector Runs 24-Point Inspection]
    PerformQC --> InspectResult{All Checklist Items PASS?}
    
    InspectResult -- NO --> FailQC[Record Defect Photos & Description]
    FailQC --> RouteRework[Route Job Back to Originating Stage]
    
    InspectResult -- YES --> SignQC[Sign Final QC Digital Certificate]
    SignQC --> VerifyPayment{Invoice Paid or Insurance Guarantee Received?}
    
    VerifyPayment -- NO --> HoldDelivery[Hold Vehicle in Buffer Zone & Alert SA]
    VerifyPayment -- YES --> IssueGatePass[Generate Digital Gate Pass # GP-2026-XXXX]
    IssueGatePass --> Handover[Customer Signs Tablet & Receives Vehicle]
    Handover --> MarkDelivered[Update Job Status = DELIVERED]
```

---

## 5. Exception & Rework Handling Sequences

### Rework Loop Control Protocol

1. **Rework Trigger:** When a QC inspector marks an inspection item as `FAIL`, `JobService.gs` automatically locks the stage and sets `rework_flag = TRUE`.
2. **Attribution & Routing:** The system calculates the origin stage responsible for the defect (e.g., orange peel paint defect -> `SPRAY_BOOTH`) and routes the job card back to the assigned technician's queue.
3. **Audit Tracking:** Each rework loop increments `JOB_HEADER.rework_count`. If `rework_count > 2`, an automated escalation alert is dispatched to the Workshop Manager.

---

## 6. State Machine Matrix

| Current State | Allowed Next States | Triggering Event / Action | Required Role |
| :--- | :--- | :--- | :--- |
| `REGISTERED` | `READY_FOR_PRODUCTION`, `CANCELLED` | Insurance SPK / Customer Approval | Service Advisor |
| `READY_FOR_PRODUCTION` | `IN_PROGRESS` | Group Head assigns Bay & Technician | Group Head |
| `IN_PROGRESS` | `ON_HOLD`, `QC_PENDING` | Tech requests parts / completes stage | Technician |
| `ON_HOLD` | `IN_PROGRESS` | Parts delivered / hold reason resolved | Service Advisor / Tech |
| `QC_PENDING` | `IN_PROGRESS` (Rework), `STAGE_COMPLETED` | QC Inspector submits inspection result | QC Inspector |
| `STAGE_COMPLETED` | `IN_PROGRESS` (Next Stage), `COMPLETED` | System auto-advances or completes final stage | System Engine |
| `COMPLETED` | `DELIVERED` | Settlement verified & Customer sign-off | Service Advisor |

---

## 7. Revision History

| Version | Date | Description | Author |
| :--- | :--- | :--- | :--- |
| 1.0.0 | 2026-07-28 | Initial approved release of Operational Workflows spec | Lead Solution Architect |
