# 10 - Executive Dashboard Specification

- **Version:** 1.0.0
- **Author:** Lead Analytics Architect & BPMS BI Team
- **Status:** Approved / Single Source of Truth
- **Created Date:** 2026-07-28
- **Last Updated:** 2026-07-28
- **Related Documents:** `docs/01_PROJECT_OVERVIEW.md`, `docs/03_DATABASE_SPEC.md`, `docs/09_DIGITAL_JPCB.md`
- **Description:** Complete functional specification, KPI metric definitions, chart widget architecture, and aggregation data flows for the Executive Analytics Dashboard.

---

## Table of Contents

1. [Executive Overview](#1-executive-overview)
2. [Primary Management KPIs](#2-primary-management-kpis)
3. [Hero Metric Cards Architecture](#3-hero-metric-cards-architecture)
4. [Analytical Chart Specifications (Recharts / D3)](#4-analytical-chart-specifications-recharts--d3)
5. [Operational Bottleneck & Bay Utilization Widgets](#5-operational-bottleneck--bay-utilization-widgets)
6. [Data Aggregation & Performance Strategy](#6-data-aggregation--performance-strategy)
7. [Revision History](#7-revision-history)

---

## 1. Executive Overview

The **Executive Analytics Dashboard** translates operational shop-floor data into actionable business intelligence for Workshop Managers, Regional Directors, and Service Operations Executives.

It tracks real-time workshop throughput, financial estimates, stage lead times, Spray Booth utilization, and Quality Control First-Time Pass Rates (FTPR).

---

## 2. Primary Management KPIs

```
+-----------------------------------------------------------------------------------+
|                            CORE WORKSHOP MANAGEMENT KPIS                          |
+-------------------+-------------------+-------------------+-----------------------+
| Metric Name       | Target Threshold  | Calculation Formula| Business Purpose      |
+-------------------+-------------------+-------------------+-----------------------+
| Cycle Time        | <= 4.5 Days       | Avg(Delivery -    | Overall workshop speed|
| (Lead Time)       | (Medium Repair)   | Intake Date)      | and customer satisfaction|
|                   |                   |                   |                       |
| Spray Booth       | >= 85%            | (Active Paint Hrs | Maximizes bottleneck  |
| Utilization       |                   | / Operating Hrs)  | equipment return      |
|                   |                   |                   |                       |
| First-Time Pass   | >= 92%            | (Jobs Passed QC   | Controls rework cost  |
| Rate (FTPR)       |                   | / Total QC Checks)| & paint waste         |
|                   |                   |                   |                       |
| Touch Time Ratio  | >= 65%            | (Actual Work Hrs  | Minimizes idle cars   |
|                   |                   | / Total Cycle Hrs)| sitting in bays       |
+-------------------+-------------------+-------------------+-----------------------+
```

---

## 3. Hero Metric Cards Architecture

```
+-----------------------------------------------------------------------+
|  📊 ACTIVE WIP JOBS           🚗 COMPLETED THIS MONTH                 |
|  38 Vehicles In Progress      142 Vehicles Delivered                  |
|  ▲ +8.2% vs last week         ▲ +14.5% vs target                      |
|  ---------------------------  --------------------------------------  |
|  ⏱️ AVG CYCLE TIME            🛡️ FIRST-TIME PASS RATE                 |
|  4.2 Days / Car               94.8% QC Success                        |
|  ▼ -0.5 days (Improved!)      ▲ +2.1% quality boost                   |
+-----------------------------------------------------------------------+
```

---

## 4. Analytical Chart Specifications (Recharts / D3)

```
+-----------------------------------------------------------------------------------+
|                             DASHBOARD WIDGET MATRIX                               |
+------------------------+-------------------+--------------------------------------+
| Chart Title            | Component Type    | Data Metrics Plotted                 |
+------------------------+-------------------+--------------------------------------+
| Stage Duration         | Stacked Bar Chart | Average hours spent per stage across |
| Breakdown              |                   | Light, Medium, and Heavy repairs.    |
|                        |                   |                                      |
| Monthly Work Order     | Area Line Chart   | Incoming vs Completed jobs daily     |
| Throughput             |                   | with SLA breach overlay line.        |
|                        |                   |                                      |
| Technician Efficiency  | Grouped Bar Chart | Completed standard hours vs actual   |
| Leaderboard            |                   | clock hours logged per technician.   |
|                        |                   |                                      |
| Stoppage Reason        | Donut / Pie Chart | Breakdown of holds: Waiting Parts    |
| Distribution           |                   | (55%), Insurance (30%), Cust (15%).  |
+------------------------+-------------------+--------------------------------------+
```

---

## 5. Operational Bottleneck & Bay Utilization Widgets

1. **Spray Booth Heatmap:** Displays hourly occupancy and temperature baking cycles across 3 spray booths over a 7-day rolling window.
2. **Stalled Jobs Alert Queue:** Highlights any vehicle stationary in a single stage for > 24 hours, alerting the Workshop Supervisor for intervention.

---

## 6. Data Aggregation & Performance Strategy

To ensure instant loading (< 300ms), dashboard charts query pre-aggregated data from the `KPI_SOURCE` tab in Google Sheets. Nightly trigger scripts (`CronScript.gs`) process raw `JOB_PROCESS_HISTORY` rows and populate daily summary metrics.

---

## 7. Revision History

| Version | Date | Description | Author |
| :--- | :--- | :--- | :--- |
| 1.0.0 | 2026-07-28 | Initial approved release of Executive Dashboard Spec | Lead Analytics Architect |
