/**
 * Body & Paint Management System (BPMS) - Digital JPCB Constants
 * 
 * Defines standardized status codes, stage sequences, priority levels, stop reasons,
 * QC statuses, board view modes, SLA thresholds, and repair lead times for the JPCB module.
 * 
 * @module JPCBStatus
 */

const JPCBStatus = (function () {
  'use strict';

  /**
   * Standard 6 repair stages plus Buffer and Delivery lanes.
   */
  const STAGES = Object.freeze({
    BUFFER: 'BUFFER',
    DISASSEMBLY: 'DISASSEMBLY',
    BODY_REPAIR: 'BODY_REPAIR',
    SURFACE_PREP: 'SURFACE_PREP',
    SPRAY_BOOTH: 'SPRAY_BOOTH',
    REASSEMBLY: 'REASSEMBLY',
    FINAL_QC: 'FINAL_QC',
    DELIVERY: 'DELIVERY'
  });

  /**
   * Ordered sequence array of production stage codes for workflow validation.
   */
  const STAGE_SEQUENCE = Object.freeze([
    'BUFFER',
    'DISASSEMBLY',
    'BODY_REPAIR',
    'SURFACE_PREP',
    'SPRAY_BOOTH',
    'REASSEMBLY',
    'FINAL_QC',
    'DELIVERY'
  ]);

  /**
   * Top-level Work Order lifecycle statuses.
   */
  const JOB_STATUS = Object.freeze({
    REGISTERED: 'REGISTERED',
    READY_FOR_PRODUCTION: 'READY_FOR_PRODUCTION',
    IN_PROGRESS: 'IN_PROGRESS',
    ON_HOLD: 'ON_HOLD',
    QC_PENDING: 'QC_PENDING',
    STAGE_COMPLETED: 'STAGE_COMPLETED',
    COMPLETED: 'COMPLETED',
    DELIVERED: 'DELIVERED',
    CANCELLED: 'CANCELLED'
  });

  /**
   * Individual stage execution statuses in JOB_PROCESS.
   */
  const STAGE_STATUS = Object.freeze({
    PENDING: 'PENDING',
    IN_PROGRESS: 'IN_PROGRESS',
    COMPLETED: 'COMPLETED',
    ON_HOLD: 'ON_HOLD',
    QC_PENDING: 'QC_PENDING',
    QC_FAILED: 'QC_FAILED',
    SKIPPED: 'SKIPPED'
  });

  /**
   * Job Priority levels and preemption rules.
   */
  const PRIORITY = Object.freeze({
    EMERGENCY: 'EMERGENCY',     // Level 1 - Jump to head of queue
    REWORK: 'REWORK',           // Level 2 - Higher priority than new regular jobs
    INSURANCE_SLA: 'INSURANCE_SLA', // Level 3 - Prioritized in booth batching
    NORMAL: 'NORMAL'            // Level 4 - FIFO order
  });

  /**
   * Numeric rank mapping for priority sorting (lower number = higher priority).
   */
  const PRIORITY_WEIGHT = Object.freeze({
    EMERGENCY: 1,
    REWORK: 2,
    INSURANCE_SLA: 3,
    NORMAL: 4
  });

  /**
   * Job Stop / Hold reason codes.
   */
  const STOP_REASON = Object.freeze({
    WAITING_PARTS: 'WAITING_PARTS',
    WAITING_INSURANCE: 'WAITING_INSURANCE',
    WAITING_CUSTOMER: 'WAITING_CUSTOMER',
    SUBLET_EXTERNAL: 'SUBLET_EXTERNAL',
    MANPOWER_ABSENT: 'MANPOWER_ABSENT'
  });

  /**
   * Quality Control Inspection statuses.
   */
  const QC_STATUS = Object.freeze({
    PENDING: 'PENDING',
    PASSED: 'PASSED',
    FAILED: 'FAILED',
    REWORK_REQUIRED: 'REWORK_REQUIRED'
  });

  /**
   * SLA Elapsed Percentage Alert Thresholds.
   */
  const SLA_THRESHOLDS = Object.freeze({
    NORMAL_MAX: 0.8,     // Up to 80% SLA elapsed -> Normal
    WARNING_MAX: 1.0,    // 80% to 100% SLA elapsed -> Yellow Warning
    CRITICAL_MAX: 1.5,   // 100% to 150% SLA elapsed -> Red Alert
    OVERDUE_FLASH: 1.5   // >150% SLA elapsed -> Flashing Red Border
  });

  /**
   * Digital JPCB View Modes.
   */
  const VIEW_MODE = Object.freeze({
    KANBAN: 'KANBAN',
    GANTT: 'GANTT',
    GRID: 'GRID',
    LIST: 'LIST'
  });

  /**
   * Standard repair lead times in working hours by category.
   */
  const REPAIR_CATEGORY_HOURS = Object.freeze({
    LIGHT: Object.freeze({
      total: 16.0,
      DISASSEMBLY: 2.0,
      BODY_REPAIR: 3.0,
      SURFACE_PREP: 4.0,
      SPRAY_BOOTH: 3.0,
      REASSEMBLY: 3.0,
      FINAL_QC: 1.0
    }),
    MEDIUM: Object.freeze({
      total: 36.0,
      DISASSEMBLY: 4.0,
      BODY_REPAIR: 12.0,
      SURFACE_PREP: 8.0,
      SPRAY_BOOTH: 4.0,
      REASSEMBLY: 6.0,
      FINAL_QC: 2.0
    }),
    HEAVY: Object.freeze({
      total: 72.0,
      DISASSEMBLY: 8.0,
      BODY_REPAIR: 28.0,
      SURFACE_PREP: 16.0,
      SPRAY_BOOTH: 6.0,
      REASSEMBLY: 12.0,
      FINAL_QC: 2.0
    })
  });

  return {
    STAGES: STAGES,
    STAGE_SEQUENCE: STAGE_SEQUENCE,
    JOB_STATUS: JOB_STATUS,
    STAGE_STATUS: STAGE_STATUS,
    PRIORITY: PRIORITY,
    PRIORITY_WEIGHT: PRIORITY_WEIGHT,
    STOP_REASON: STOP_REASON,
    QC_STATUS: QC_STATUS,
    SLA_THRESHOLDS: SLA_THRESHOLDS,
    VIEW_MODE: VIEW_MODE,
    REPAIR_CATEGORY_HOURS: REPAIR_CATEGORY_HOURS
  };
})();
