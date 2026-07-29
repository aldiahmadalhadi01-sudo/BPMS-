# 05 - Business Rules Specification

- **Version:** 1.0.0
- **Author:** Lead Solution Architect & BPMS Architecture Team
- **Status:** Approved / Single Source of Truth
- **Created Date:** 2026-07-28
- **Last Updated:** 2026-07-28
- **Related Documents:** `docs/01_PROJECT_OVERVIEW.md`, `docs/02_SYSTEM_ARCHITECTURE.md`, `docs/03_DATABASE_SPEC.md`, `docs/06_WORKFLOW.md`, `docs/09_DIGITAL_JPCB.md`, `docs/11_AUTHENTICATION.md`
- **Description:** Complete specification of enterprise business rules, validation logic, decision tables, state transition controls, approval workflows, and operational guardrails for the Body & Paint Management System (BPMS).

---

## Table of Contents

1. [Executive Overview](#1-executive-overview)
2. [Rule Architecture & Enforcement Framework](#2-rule-architecture--enforcement-framework)
3. [1. Customer Registration Rules](#1-customer-registration-rules)
4. [2. Vehicle Registration Rules](#2-vehicle-registration-rules)
5. [3. Service Advisor Rules](#3-service-advisor-rules)
6. [4. Vendor Assignment Rules](#4-vendor-assignment-rules)
7. [5. Group Head Assignment Rules](#5-group-head-assignment-rules)
8. [6. Stall Assignment Rules](#6-stall-assignment-rules)
9. [7. Production Rules](#7-production-rules)
10. [8. Quality Control (QC) Rules](#8-quality-control-qc-rules)
11. [9. Delivery Rules](#9-delivery-rules)
12. [10. Job Stop Rules](#10-job-stop-rules)
13. [11. Waiting Part Rules](#11-waiting-part-rules)
14. [12. Overdue Rules](#12-overdue-rules)
15. [13. SLA Rules](#13-sla-rules)
16. [14. Priority Rules](#14-priority-rules)
17. [15. Audit Rules](#15-audit-rules)
18. [16. Security Rules](#16-security-rules)
19. [Rule Enforcement & Validation Summary](#rule-enforcement--validation-summary)
20. [Revision History](#revision-history)

---

## 1. Executive Overview

The **Body & Paint Management System (BPMS)** operates on a deterministic, policy-driven business logic engine. In an automotive collision repair facility, operational failures—such as improper stage advancement, unapproved rework, unallocated stalls, or unvalidated parts requisitions—directly lead to extended repair cycle times, profit margin erosion, and customer dissatisfaction.

This document formally defines every business rule governing BPMS. Each rule is assigned a unique tracking identifier (`BR-<MODULE>-<NUMBER>`), a clear policy statement, validation criteria, exception handling procedures, and execution placement (Frontend Immediate UX Validation vs. Serverless Backend Constraint Enforcement).

---

## 2. Rule Architecture & Enforcement Framework

To maintain system integrity without sacrificing user interface responsiveness, BPMS applies a **Dual-Gate Rule Validation Framework**:

```
+-----------------------------------------------------------------------------------+
|                        DUAL-GATE RULE VALIDATION FRAMEWORK                        |
+-----------------------------------------------------------------------------------+
|                                                                                   |
|   [ User Action ]                                                                 |
|         │                                                                         |
|         ▼                                                                         |
|  ┌──────────────┐       FAIL      ┌─────────────────────────┐                     |
|  │ Client-Side  ├────────────────►│ Toast Alert / UI Block  │                     |
|  │ Gate (React) │                 │ (Immediate Feedback)    │                     |
|  └──────┬───────┘                 └─────────────────────────┘                     |
|         │ PASS                                                                    |
|         ▼                                                                         |
|  ┌──────────────┐       FAIL      ┌─────────────────────────┐                     |
|  │ Server-Side  ├────────────────►│ HTTP 422 Unprocessable  │                     |
|  │ Gate (GAS)   │                 │ Transaction Rollback    │                     |
|  └──────┬───────┘                 └─────────────────────────┘                     |
|         │ PASS                                                                    |
|         ▼                                                                         |
|  ┌──────────────┐                                                                 |
|  │ Commit State │                                                                 |
|  │ & Audit Log  │                                                                 |
|  └──────────────┘                                                                 |
|                                                                                   |
+-----------------------------------------------------------------------------------+
```

---

## 1. Customer Registration Rules

Customer registration establishes the primary financial and legal contract holder for a vehicle repair order.

### Rule Catalog: Customer Registration

| Rule ID | Rule Name | Description & Constraint | Enforcement Layer | Error / Action |
| :--- | :--- | :--- | :--- | :--- |
| **`BR-CR-001`** | Mandatory Customer Identity | A customer record must contain a non-empty `customer_name`, primary `customer_phone`, and `customer_type` (`INDIVIDUAL` or `CORPORATE`). | Client & Server | Block record creation; return "Customer identity fields are required". |
| **`BR-CR-002`** | Phone Number Formatting | Phone numbers must conform to international or standardized national format (E.164 or `+62` prefix, min 10 digits). | Client (Regex) | Display inline field error "Invalid phone number format". |
| **`BR-CR-003`** | Duplicate Customer Check | The system must query existing records by phone number and national ID/tax ID before creating a new customer profile. | Server (Lookup) | Prompt Service Advisor: "Matching customer profile exists. Link existing profile?" |
| **`BR-CR-004`** | Corporate Account Authorization| Corporate/fleet customers must provide a valid `tax_id` (NPWP) and an authorized fleet manager contact name. | Server | Reject registration if corporate tax ID is missing. |
| **`BR-CR-005`** | Customer Consent Logging | Digital consent for SMS/Email notifications regarding repair status updates must be explicitly captured as `TRUE` or `FALSE`. | Client & Server | Default to `TRUE` with opt-out checkbox during reception intake. |

### Decision Flowchart: Customer Registration

```mermaid
flowchart TD
    Start([Service Advisor Registers Customer]) --> InputData[Input Name, Phone, Email, Type]
    InputData --> ValidateFormat{Valid Phone & Name?}
    ValidateFormat -- No --> AlertFormat[Display UI Validation Error] --> InputData
    ValidateFormat -- Yes --> QueryDup{Duplicate Phone or Tax ID?}
    QueryDup -- Yes --> PromptMerge[Prompt: Link Existing Customer?]
    PromptMerge -- Merge --> LinkCustomer[Attach Job to Existing Customer ID] --> End([Complete])
    PromptMerge -- Create New --> SaveNew
    QueryDup -- No --> SaveNew[Save Customer Record to Master DB] --> End
```

---

## 2. Vehicle Registration Rules

Vehicle registration links physical asset specifications, VIN verification, license plate tracking, and insurance claim coverage.

### Rule Catalog: Vehicle Registration

| Rule ID | Rule Name | Description & Constraint | Enforcement Layer | Error / Action |
| :--- | :--- | :--- | :--- | :--- |
| **`BR-VR-001`** | VIN Length & Format | Vehicle Identification Number (`vin_number`) must be exactly 17 alphanumeric characters (excluding I, O, Q). | Client & Server | Reject save if VIN length != 17 characters. |
| **`BR-VR-002`** | License Plate Standardization | License plate strings must be automatically converted to uppercase without special characters except spaces (e.g., `B 1234 CDG`). | Client Auto-Format| Transform input string on blur event. |
| **`BR-VR-003`** | Active Repair Job Uniqueness | A vehicle (matched by VIN or License Plate) cannot have more than one active repair order in status `IN_PROGRESS` or `REGISTERED`. | Server (Query) | Block intake creation: "Vehicle has an active Work Order WO-2026-XX-XXXX". |
| **`BR-VR-004`** | Mandatory Intake Photos | New vehicle registration requires a minimum of four (4) directional exterior damage photos (Front, Rear, Left, Right). | Client & Server | Prevent stage advancement to `DISASSEMBLY` without 4 photos attached. |
| **`BR-VR-005`** | Insurance Claim Validation | If `repair_type` == `INSURANCE`, the record must require `insurance_id`, `claim_number`, and `approved_cost`. | Server | Block approval transition if insurance authorization data is missing. |

### Vehicle Intake State Machine

```mermaid
stateDiagram-v2
    [*] --> Intake_Draft: Advisor Initiates Intake
    Intake_Draft --> Photos_Uploaded: Attach 4 Visual Photos
    Photos_Uploaded --> Estimate_Prepared: Input Damage Appraisal
    Estimate_Prepared --> Pending_Insurance: If Repair Type = Insurance
    Estimate_Prepared --> Customer_Approved: If Repair Type = Cash
    Pending_Insurance --> Claim_Approved: Insurance Claim Authorized
    Claim_Approved --> Job_Registered: Issue Work Order Number
    Customer_Approved --> Job_Registered: Issue Work Order Number
    Job_Registered --> [*]
```

---

## 3. Service Advisor Rules

Service Advisors act as the primary operational owners for customer communication, job creation, estimate approvals, and target delivery commitments.

### Decision Table: Service Advisor Authority Matrix

| Action / Condition | Work Order Creation | Adjust Estimated Cost | Approve Rework Routing | Authorize Extra Parts | Sign Gate Pass |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Junior Service Advisor** | YES | Up to Rp 5,000,000 | NO | Up to Rp 1,000,000 | NO |
| **Senior Service Advisor** | YES | Up to Rp 25,000,000| NO | Up to Rp 5,000,000 | YES |
| **Workshop Supervisor** | YES | UNLIMITED | YES | UNLIMITED | YES |

### Rule Catalog: Service Advisor

| Rule ID | Rule Name | Description & Constraint | Enforcement Layer |
| :--- | :--- | :--- | :--- |
| **`BR-SA-001`** | Target Delivery Date Setting | Target delivery date (`target_delivery_date`) must be set >= `current_time` + `standard_lead_time_days` for the assigned repair category (`LIGHT`: 3d, `MEDIUM`: 7d, `HEAVY`: 14d). | Client & Server |
| **`BR-SA-002`** | Customer Communication Frequency | Service Advisors must record a customer contact log entry at least once every 48 hours while the job is in `IN_PROGRESS`. | Server Trigger |
| **`BR-SA-003`** | Estimate Cost Delta Lock | Any cost revision exceeding 15% of initial approved cost requires re-authorization from the customer/insurer before work resumes. | Server |

---

## 4. Vendor Assignment Rules

Vendor assignment governs outsourcing specialized subprocesses (e.g., custom wheel machining, windshield replacement, specialized sublet towing).

### Rule Catalog: Vendor Assignment

| Rule ID | Rule Name | Description & Constraint | Enforcement Layer | Error / Action |
| :--- | :--- | :--- | :--- | :--- |
| **`BR-VA-001`** | Active Vendor Status | Sublet work can only be assigned to vendors registered in `MASTER` with `type` == `SUPPLIER` and `is_active` == `TRUE`. | Server | Prevent assignment to inactive vendor accounts. |
| **`BR-VA-002`** | Sublet Work Order Generation | Assigning a job stage to an external vendor must generate a corresponding Sublet Purchase Order (PO) with an agreed completion date. | Server | Auto-generate Sublet PO record upon vendor assignment. |
| **`BR-VA-003`** | Vendor SLA Tracking | If vendor completion exceeds `agreed_delivery_date`, the job status automatically raises a `VENDOR_OVERDUE` alert flag on JPCB. | Server Trigger | Highlight job card on JPCB with orange warning border. |

---

## 5. Group Head Assignment Rules

Group Heads (Production Foremen) oversee technical specialist groups (Body Team, Paint Team, Assembly Team) and enforce labor allocation rules.

### Rule Catalog: Group Head Assignment

| Rule ID | Rule Name | Description & Constraint | Enforcement Layer |
| :--- | :--- | :--- | :--- |
| **`BR-GH-001`** | Specialized Team Matching | Group Heads can only assign technicians whose `specialization` in `MASTER` matches the active stage category (e.g., `PAINT_REFINISHING` tech for Spray Booth). | Client & Server |
| **`BR-GH-002`** | Technician Workload Cap | A single technician cannot be assigned to more than two (2) simultaneous active jobs in status `IN_PROGRESS`. | Client & Server |
| **`BR-GH-003`** | Reassignment Logging | Reassigning a stage to a different technician during active execution requires selecting a valid `reassignment_reason_code` in the system. | Server |

---

## 6. Stall Assignment Rules

Stall assignment optimizes floor space utilization across Body Lifts, Preparation Bays, Spray Booths, and Polishing Bays.

### Decision Table: Stall Capacity & Qualification Matrix

| Repair Stage | Qualified Bay Type | Max Simultaneous Cars per Bay | Required Equipment Verification |
| :--- | :--- | :---: | :--- |
| **Disassembly / Body Repair** | `BODY_REPAIR_BAY` | 1 | Frame Alignment Hydraulic Lift |
| **Surface Preparation** | `PREPARATION_BAY` | 2 | Down-Draft Dust Extraction System |
| **Paint Spraying** | `SPRAY_BOOTH` | 1 | Oven Heating & Temperature Controller |
| **Reassembly & Polishing** | `DETAILING_BAY` | 1 | High-Intensity Inspection Lighting |

```mermaid
flowchart TD
    AssignReq[Group Head Assigns Bay to Job] --> CheckType{Bay Type Matches Stage?}
    CheckType -- No --> RejectType[Reject: Incompatible Bay Type]
    CheckType -- Yes --> CheckCap{Bay Current Occupancy < Max Capacity?}
    CheckCap -- No --> RejectCap[Reject: Bay Capacity Full]
    CheckCap -- Yes --> CheckMaint{Bay Status = ACTIVE?}
    CheckMaint -- No --> RejectMaint[Reject: Bay Under Maintenance]
    CheckMaint -- Yes --> CommitBay[Assign Bay & Update JPCB Status]
```

---

## 7. Production Rules

Production rules govern the sequential flow of repair work through physical workshop stages.

### Standard Stage Sequence Rule Matrix

```
[ RECEPTION ] ➔ [ DISASSEMBLY ] ➔ [ BODY_REPAIR ] ➔ [ SURFACE_PREPARATION ] ➔ [ SPRAY_BOOTH ] ➔ [ REASSEMBLY ] ➔ [ FINAL_QC ] ➔ [ DELIVERY ]
```

### Rule Catalog: Production

| Rule ID | Rule Name | Description & Constraint | Enforcement Layer |
| :--- | :--- | :--- | :--- |
| **`BR-PR-001`** | Sequential Progression | A job cannot jump stages out of order (e.g., `DISASSEMBLY` directly to `SPRAY_BOOTH`) unless an administrative override is authorized. | Server |
| **`BR-PR-002`** | Mandatory Stage Check-In | Technicians must explicitly tap "START STAGE" on the tablet interface to mark actual stage start time and log bay occupancy. | Client & Server |
| **`BR-PR-003`** | Spray Booth Scheduling | Vehicles entering `SPRAY_BOOTH` must have all surface prep QC items set to `PASS` and paint formula mixing logged in `JOB_PART`. | Server Gate |

---

## 8. Quality Control (QC) Rules

Quality Control gateways act as non-negotiable inspection barriers between major repair phases.

### Decision Flowchart: Quality Control Gateway & Rework Loop

```mermaid
flowchart TD
    TechFinish[Technician Marks Stage Complete] --> QCTrigger[System Triggers QC Inspection Task]
    QCTrigger --> InspectorCheck[QC Inspector Evaluates Checklist Items]
    InspectorCheck --> Evaluate{All Items Passed?}
    
    Evaluate -- YES --> PassQC[Set QC Status = PASS]
    PassQC --> AdvanceJob[Advance Job to Next Stage]
    
    Evaluate -- NO --> FailQC[Set QC Status = FAIL]
    FailQC --> LogDefect[Log Defect Photo & Description]
    LogDefect --> SetRework[Flag Rework Required = TRUE]
    SetRework --> RouteBack[Route Job Back to Originating Stage]
    RouteBack --> LogReworkCount[Increment Rework Counter on Job]
```

### Rule Catalog: QC

| Rule ID | Rule Name | Description & Constraint | Enforcement Layer |
| :--- | :--- | :--- | :--- |
| **`BR-QC-001`** | Zero-Defect Gateway | A job cannot transition from `SPRAY_BOOTH` to `REASSEMBLY` or from `REASSEMBLY` to `FINAL_QC` with any failed checklist items. | Server |
| **`BR-QC-002`** | Defect Photo Requirement | Every failed checklist item requires at least one (1) defect photo attachment and a textual description explaining the flaw. | Client & Server |
| **`BR-QC-003`** | Rework Attribution | Rework tasks must be automatically assigned back to the technician who originally completed the failed stage. | Server |

---

## 9. Delivery Rules

Delivery rules ensure financial reconciliation, customer satisfaction capture, and formal gate pass authorization before a vehicle exits the premises.

### Rule Catalog: Delivery

| Rule ID | Rule Name | Description & Constraint | Enforcement Layer |
| :--- | :--- | :--- | :--- |
| **`BR-DL-001`** | Invoice Payment Verification | A vehicle gate pass (`gate_pass_number`) cannot be generated unless `invoice_status` == `PAID` or `INSURANCE_GUARANTEE_RECEIVED`. | Server |
| **`BR-DL-002`** | Final Wash & QC Sign-off | Delivery protocol requires `FINAL_QC` pass verification within 4 hours prior to scheduled delivery time. | Server |
| **`BR-DL-003`** | Digital Signature Capture | Customer handover requires a captured digital signature string saved to cloud storage and linked in `DELIVERY.customer_signature_url`. | Client & Server |

---

## 10. Job Stop Rules

Job Stop rules define the conditions under which a repair process SLA clock is paused, preventing inaccurate technician performance scoring.

### Decision Table: Job Stop Reason Codes & SLA Clock Rules

| Stop Reason Code | Description | SLA Clock Action | Max Allowed Hold Duration | Approval Required |
| :--- | :--- | :---: | :---: | :--- |
| `WAITING_PARTS` | Awaiting replacement spare parts delivery | **PAUSED** | 72 Hours | Service Advisor |
| `WAITING_INSURANCE` | Awaiting additional damage claim approval | **PAUSED** | 48 Hours | Service Advisor |
| `WAITING_CUSTOMER` | Awaiting customer decision on extra scope | **PAUSED** | 24 Hours | Service Advisor |
| `SUBLET_EXTERNAL` | Vehicle dispatched for sublet repair | **RUNNING** | As per Sublet PO | Workshop Supervisor |
| `MANPOWER_ABSENT` | Technician absent or unassigned | **RUNNING** | 4 Hours | Workshop Supervisor |

---

## 11. Waiting Part Rules

Waiting Part rules manage parts supply chain dependencies and their direct impact on job status.

```mermaid
flowchart TD
    PartReq[Technician Requisitions Spare Part] --> CheckInv{Part Available in Stock?}
    CheckInv -- YES --> IssuePart[Issue Part & Deduct Inventory] --> InstallPart[Technician Installs Part]
    CheckInv -- NO --> CreatePO[Create Parts Purchase Order]
    CreatePO --> TriggerStop[Trigger JOB_STOP: WAITING_PARTS]
    TriggerStop --> PauseSLA[Pause Job SLA Timer]
    CreatePO --> PartArrive[Part Received at Workshop Warehouse]
    PartArrive --> ResolveStop[Clear JOB_STOP Status]
    ResolveStop --> ResumeSLA[Resume Job SLA Timer & Notify Technician]
```

---

## 12. Overdue Rules

Overdue rules govern automated alert escalation when stage durations or job lead times breach target SLAs.

### Rule Catalog: Overdue Escalation

| Rule ID | Severity Threshold | Visual JPCB Alert Indicator | Automated Action / Notification |
| :--- | :---: | :--- | :--- |
| **`BR-OD-001`** | SLA Elapsed > 80% | Yellow Stage Timer Text | Notify Group Head via system banner. |
| **`BR-OD-002`** | SLA Elapsed > 100% | Red Pulsing Stage Badge | Raise `STAGE_OVERDUE` alert on Workshop Dashboard. |
| **`BR-OD-003`** | SLA Elapsed > 150% | Flashing Red Card Border | Auto-escalate email alert to Workshop Manager. |

---

## 13. SLA Rules

SLA rules set standard repair durations based on repair intensity classification.

### Standard SLA Target Time Table

| Repair Category | Disassembly | Body Repair | Prep & Masking | Spray Booth | Reassembly | Final QC | Total Target Lead Time |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Light Repair** | 2.0 hrs | 3.0 hrs | 4.0 hrs | 3.0 hrs | 3.0 hrs | 1.0 hr | **16.0 Working Hours (2 Days)** |
| **Medium Repair**| 4.0 hrs | 12.0 hrs | 8.0 hrs | 4.0 hrs | 6.0 hrs | 2.0 hrs | **36.0 Working Hours (4.5 Days)**|
| **Heavy Repair** | 8.0 hrs | 28.0 hrs | 16.0 hrs | 6.0 hrs | 12.0 hrs | 2.0 hrs | **72.0 Working Hours (9 Days)** |

---

## 14. Priority Rules

Priority rules determine job scheduling order within workshop bay queues and spray booth batching.

### Rule Catalog: Priority

| Rule ID | Priority Code | Priority Level | Eligible Criteria | Queue Preemption Rights |
| :--- | :--- | :---: | :--- | :--- |
| **`BR-PRI-001`** | `EMERGENCY` | Level 1 (Highest) | Fleet vehicle / VIP express job approved by Manager | Jump to head of next bay queue. |
| **`BR-PRI-002`** | `REWORK` | Level 2 | Job failed QC inspection and requires re-spraying | Higher priority than new regular jobs. |
| **`BR-PRI-003`** | `INSURANCE_SLA` | Level 3 | Job within 24 hours of contractual insurer deadline | Prioritized in Spray Booth batching. |
| **`BR-PRI-004`** | `NORMAL` | Level 4 | Standard repair job | First-In, First-Out (FIFO) queue order. |

---

## 15. Audit Rules

Audit rules guarantee system accountability, security logging, and data non-repudiation.

### Rule Catalog: Audit

| Rule ID | Rule Name | Description & Constraint | Enforcement Layer |
| :--- | :--- | :--- | :--- |
| **`BR-AUD-001`** | Immutable Audit Trail | Every `INSERT`, `UPDATE`, or `DELETE` action on operational tables must append a record to `LOG_ACTIVITY`. | Server (Middleware) |
| **`BR-AUD-002`** | Soft-Deletion Enforcement | Operational records (`JOB_HEADER`, `JOB_PROCESS`, `MASTER`) must never be physically deleted; `is_deleted` must be set to `TRUE`. | Server Data Layer |
| **`BR-AUD-003`** | State Change Snapshot | Stage transition logs must capture JSON snapshots of both `previous_state` and `new_state`. | Server |

---

## 16. Security Rules

Security rules safeguard system API endpoints, prevent unauthorized data access, and enforce session timeouts.

### Rule Catalog: Security

| Rule ID | Rule Name | Description & Constraint | Enforcement Layer |
| :--- | :--- | :--- | :--- |
| **`BR-SEC-001`** | Bearer Token Requirement | Every API POST request to the Google Apps Script backend must carry a valid Bearer auth token in headers. | Server Middleware |
| **`BR-SEC-002`** | Role-Based Action Guard | API actions are restricted by user role (e.g., `executeQC` restricted to `QC_INSPECTOR` or `SYSTEM_ADMIN`). | Server Middleware |
| **`BR-SEC-003`** | Session Inactivity Timeout | Inactive user web client sessions must automatically log out after 60 minutes of zero user interaction. | Client (Timer) |

---

## Rule Enforcement & Validation Summary

```
+-----------------------------------------------------------------------------------+
|                        RULE ENFORCEMENT SUMMARY BY MODULE                         |
+-----------------------------------------------------------------------------------+
| Module                 | Total Rules | Primary Enforcement Layer                 |
+------------------------+-------------+-------------------------------------------+
| Customer Registration  | 5 Rules     | Client Regex + Server DB Uniqueness       |
| Vehicle Registration   | 5 Rules     | Client Format + Server VIN State Check    |
| Service Advisor        | 3 Rules     | Server Approval Thresholds                |
| Vendor Assignment      | 3 Rules     | Server PO Generator & Active Checks       |
| Group Head Assignment  | 3 Rules     | Client Dropdown Filter + Server Cap       |
| Stall Assignment       | 5 Rules     | Server Lock & Bay Capacity Calculator     |
| Production             | 3 Rules     | Server Stage Sequence Validator           |
| Quality Control        | 3 Rules     | Server Zero-Defect Gateway                |
| Delivery               | 3 Rules     | Server Payment & Gate Pass Guard          |
| Job Stop               | 5 Rules     | Server SLA Clock Interceptor              |
| Waiting Parts          | 5 Rules     | Server Inventory & PO Trigger             |
| Overdue Alerts         | 3 Rules     | Server Background Cron Trigger            |
| SLA Targets            | 6 Rules     | Server Duration Matrix Calculator         |
| Priority Engine        | 4 Rules     | Client JPCB Queue Sorting Algorithm       |
| System Audit           | 4 Rules     | Server Append-Only Logger                 |
| Security & RBAC        | 3 Rules     | Server Token & Role Middleware            |
+------------------------+-------------+-------------------------------------------+
| TOTAL BUSINESS RULES   | 61 RULES    | DUAL-GATE ENTERPRISE PROTECTED            |
+-----------------------------------------------------------------------------------+
```

---

## Revision History

| Version | Date | Description | Author |
| :--- | :--- | :--- | :--- |
| 1.0.0 | 2026-07-28 | Initial release of comprehensive Business Rules specification | Lead Solution Architect |
