/**
 * Body & Paint Management System (BPMS) - Digital JPCB Validator
 * 
 * Provides declarative validation schemas and helper functions for Digital JPCB operations:
 * Move Job, Start Process, Finish Process, Stop Process, Resume Process, Waiting Parts,
 * Quality Control (QC) Submission, and Delivery Readiness.
 * 
 * @module JPCBValidator
 */

const JPCBValidator = (function () {
  'use strict';

  /**
   * Allowed stage codes.
   */
  const VALID_STAGES = [
    'BUFFER',
    'DISASSEMBLY',
    'BODY_REPAIR',
    'SURFACE_PREP',
    'SPRAY_BOOTH',
    'REASSEMBLY',
    'FINAL_QC',
    'DELIVERY'
  ];

  /**
   * Allowed stop reason codes per BR-10 / BR-11.
   */
  const VALID_STOP_REASONS = [
    'WAITING_PARTS',
    'WAITING_INSURANCE',
    'WAITING_CUSTOMER',
    'SUBLET_EXTERNAL',
    'MANPOWER_ABSENT'
  ];

  /**
   * Validates Move Job / Drag-and-Drop Card payload.
   * 
   * @param {Object} payload 
   * @returns {Array<Object>} List of field error objects [{field, message}].
   */
  function validateMoveJob(payload) {
    const schema = {
      jobId: { required: true, type: 'string', minLength: 3 },
      targetStage: { required: true, type: 'string', enum: VALID_STAGES },
      targetPosition: { required: false, type: 'integer', min: 1 },
      technicianId: { required: false, type: 'string' },
      bayId: { required: false, type: 'string' },
      notes: { required: false, type: 'string', maxLength: 255 }
    };
    return Validator.validate(payload, schema);
  }

  /**
   * Validates Start Stage Process payload.
   * 
   * @param {Object} payload 
   * @returns {Array<Object>} List of field error objects.
   */
  function validateStartProcess(payload) {
    const schema = {
      jobId: { required: true, type: 'string', minLength: 3 },
      processCode: { required: true, type: 'string', enum: VALID_STAGES },
      technicianId: { required: true, type: 'string', minLength: 3 },
      stallId: { required: true, type: 'string', minLength: 3 },
      photoBeforeUrl: { required: false, type: 'string' }
    };
    return Validator.validate(payload, schema);
  }

  /**
   * Validates Finish Stage Process payload.
   * 
   * @param {Object} payload 
   * @returns {Array<Object>} List of field error objects.
   */
  function validateFinishProcess(payload) {
    const schema = {
      jobId: { required: true, type: 'string', minLength: 3 },
      processCode: { required: true, type: 'string', enum: VALID_STAGES },
      finishBy: { required: true, type: 'string', minLength: 3 },
      photoAfterUrl: { required: false, type: 'string' },
      remark: { required: false, type: 'string', maxLength: 255 }
    };
    return Validator.validate(payload, schema);
  }

  /**
   * Validates Job Stop / Hold payload.
   * 
   * @param {Object} payload 
   * @returns {Array<Object>} List of field error objects.
   */
  function validateStopProcess(payload) {
    const schema = {
      jobId: { required: true, type: 'string', minLength: 3 },
      processCode: { required: false, type: 'string' },
      stopReasonCode: { required: true, type: 'string', enum: VALID_STOP_REASONS },
      description: { required: true, type: 'string', minLength: 5, maxLength: 500 }
    };
    return Validator.validate(payload, schema);
  }

  /**
   * Validates Resume Job Process payload.
   * 
   * @param {Object} payload 
   * @returns {Array<Object>} List of field error objects.
   */
  function validateResumeProcess(payload) {
    const schema = {
      jobId: { required: true, type: 'string', minLength: 3 },
      resumedBy: { required: true, type: 'string', minLength: 3 }
    };
    return Validator.validate(payload, schema);
  }

  /**
   * Validates Waiting Part Requisition payload.
   * 
   * @param {Object} payload 
   * @returns {Array<Object>} List of field error objects.
   */
  function validateWaitingPart(payload) {
    const schema = {
      jobId: { required: true, type: 'string', minLength: 3 },
      partNumber: { required: true, type: 'string', minLength: 2 },
      partName: { required: true, type: 'string', minLength: 2 },
      quantity: { required: true, type: 'integer', min: 1 },
      supplierId: { required: false, type: 'string' }
    };
    return Validator.validate(payload, schema);
  }

  /**
   * Validates QC Submission payload per BR-QC-001 & BR-QC-002.
   * 
   * @param {Object} payload 
   * @returns {Array<Object>} List of field error objects.
   */
  function validateQCSubmit(payload) {
    const schema = {
      jobId: { required: true, type: 'string', minLength: 3 },
      stageCode: { required: true, type: 'string', enum: VALID_STAGES },
      inspectorId: { required: true, type: 'string', minLength: 3 },
      checklistItems: { required: true, type: 'array', minItems: 1 }
    };

    const errors = Validator.validate(payload, schema);

    // Validate individual checklist items
    if (payload && Array.isArray(payload.checklistItems)) {
      payload.checklistItems.forEach((item, idx) => {
        if (!item.itemCode) {
          errors.push({ field: `checklistItems[${idx}].itemCode`, message: `Checklist item ${idx + 1} code is required` });
        }
        if (item.passed === undefined || typeof item.passed !== 'boolean') {
          errors.push({ field: `checklistItems[${idx}].passed`, message: `Checklist item ${idx + 1} passed flag must be boolean` });
        }
        // If passed == false, BR-QC-002 requires defect photo or detailed notes
        if (item.passed === false) {
          if (!item.photoUrl && !item.defectNotes && !item.notes) {
            errors.push({
              field: `checklistItems[${idx}].photoUrl`,
              message: `Failed QC item '${item.itemCode || idx + 1}' requires a defect photo or defect description (BR-QC-002)`
            });
          }
        }
      });
    }

    return errors;
  }

  /**
   * Validates Delivery Readiness / Handover payload per BR-DL-001..003.
   * 
   * @param {Object} payload 
   * @returns {Array<Object>} List of field error objects.
   */
  function validateDeliveryReady(payload) {
    const schema = {
      jobId: { required: true, type: 'string', minLength: 3 },
      recipientName: { required: true, type: 'string', minLength: 3 },
      invoiceNo: { required: false, type: 'string' },
      paidAmount: { required: false, type: 'number', min: 0 },
      signatureUrl: { required: false, type: 'string' }
    };
    return Validator.validate(payload, schema);
  }

  return {
    validateMoveJob: validateMoveJob,
    validateStartProcess: validateStartProcess,
    validateFinishProcess: validateFinishProcess,
    validateStopProcess: validateStopProcess,
    validateResumeProcess: validateResumeProcess,
    validateWaitingPart: validateWaitingPart,
    validateQCSubmit: validateQCSubmit,
    validateDeliveryReady: validateDeliveryReady
  };
})();
