/**
 * Body & Paint Management System (BPMS) - JobEntity
 * 
 * Domain Entity encapsulating Work Order lifecycle, stage movement invariants,
 * stop/resume mechanics, and SLA computations.
 * 
 * @module JobEntity
 */

const JobEntity = (function () {
  'use strict';

  const ALLOWED_STAGES = [
    'INTAKE', 'ESTIMATION', 'APPROVAL', 'DISASSEMBLY', 'BODY_REPAIR',
    'PUTTY', 'PRIMER', 'PAINTING', 'POLISHING', 'ASSEMBLY',
    'FINAL_INSPECTION', 'WASHING', 'READY_FOR_DELIVERY', 'DELIVERED'
  ];

  const SLA_HOURS = {
    LIGHT: 48,
    MEDIUM: 120,
    HEAVY: 240
  };

  /**
   * Constructs a JobEntity instance.
   * 
   * @param {Object} props - Initial properties.
   */
  function create(props) {
    const data = Object.assign({}, props || {});

    let jobId = data.jobId || data.jobNo || '';
    let jobNo = data.jobNo || jobId;
    let policePlate = String(data.policePlate || data.plateNumber || '').trim().toUpperCase();
    let vin = String(data.vin || data.chassisNo || '').trim().toUpperCase();
    let vehicleModel = String(data.vehicleModel || '').trim();
    let customerName = String(data.customerName || '').trim();
    let customerPhone = String(data.customerPhone || '').trim();
    let saUserId = String(data.saUserId || '').trim();
    let insuranceId = data.insuranceId ? String(data.insuranceId).trim() : null;
    let vendorId = data.vendorId ? String(data.vendorId).trim() : null;
    let repairLevel = String(data.repairLevel || 'LIGHT').toUpperCase();
    let priority = String(data.priority || 'NORMAL').toUpperCase();
    let currentStage = String(data.currentStage || 'INTAKE').toUpperCase();
    let currentStatus = String(data.currentStatus || 'IN_PROGRESS').toUpperCase();
    let isStopped = Boolean(data.isStopped);
    let stopReason = data.stopReason ? String(data.stopReason) : null;
    let remarks = String(data.remarks || '').trim();

    const entryDate = data.entryDate
      ? new Date(data.entryDate).toISOString()
      : (typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString());

    let promisedDeliveryDate = data.promisedDeliveryDate ? new Date(data.promisedDeliveryDate).toISOString() : null;
    if (!promisedDeliveryDate && SLA_HOURS[repairLevel]) {
      const entryTime = new Date(entryDate).getTime();
      promisedDeliveryDate = new Date(entryTime + SLA_HOURS[repairLevel] * 3600 * 1000).toISOString();
    }

    let actualDeliveryDate = data.actualDeliveryDate ? new Date(data.actualDeliveryDate).toISOString() : null;

    /**
     * Calculates SLA status.
     */
    function isSlaBreached() {
      if (!promisedDeliveryDate || actualDeliveryDate) return false;
      const now = new Date().getTime();
      return now > new Date(promisedDeliveryDate).getTime();
    }

    /**
     * Validates if stage transition to targetStage is permissible.
     */
    function canMoveToStage(targetStage) {
      if (!targetStage || !ALLOWED_STAGES.includes(targetStage)) return false;
      if (isStopped) return false;
      if (currentStage === 'DELIVERED') return false;

      const currentIndex = ALLOWED_STAGES.indexOf(currentStage);
      const targetIndex = ALLOWED_STAGES.indexOf(targetStage);

      // Can move forward, stay, or regress to disassembly for rework
      return targetIndex >= currentIndex || targetStage === 'DISASSEMBLY';
    }

    /**
     * Transitions stage.
     */
    function moveToStage(targetStage, actorId, remarksText) {
      if (!canMoveToStage(targetStage)) {
        throw new Error(`[JobEntity] Cannot move job '${jobId}' from '${currentStage}' to '${targetStage}'. (IsStopped: ${isStopped})`);
      }
      const previousStage = currentStage;
      currentStage = targetStage;
      if (remarksText) remarks = remarksText;

      if (currentStage === 'DELIVERED') {
        currentStatus = 'COMPLETED';
        actualDeliveryDate = typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString();
      }

      return {
        jobId: jobId,
        fromStage: previousStage,
        toStage: currentStage,
        actorId: actorId || 'SYSTEM'
      };
    }

    /**
     * Stops/holds work on job.
     */
    function stopJob(reason, actorId) {
      if (isStopped) return;
      isStopped = true;
      currentStatus = 'ON_HOLD';
      stopReason = reason || 'Unspecified Hold Reason';
    }

    /**
     * Resumes work on job.
     */
    function resumeJob(actorId) {
      if (!isStopped) return;
      isStopped = false;
      currentStatus = 'IN_PROGRESS';
      stopReason = null;
    }

    /**
     * Converts Entity to plain DTO representation.
     */
    function toDTO() {
      return {
        jobId: jobId,
        jobNo: jobNo,
        policePlate: policePlate,
        vin: vin,
        vehicleModel: vehicleModel,
        customerName: customerName,
        customerPhone: customerPhone,
        saUserId: saUserId,
        insuranceId: insuranceId,
        vendorId: vendorId,
        repairLevel: repairLevel,
        priority: priority,
        currentStage: currentStage,
        currentStatus: currentStatus,
        isStopped: isStopped,
        stopReason: stopReason,
        entryDate: entryDate,
        promisedDeliveryDate: promisedDeliveryDate,
        actualDeliveryDate: actualDeliveryDate,
        isSlaBreached: isSlaBreached(),
        remarks: remarks
      };
    }

    return {
      getJobId: () => jobId,
      getCurrentStage: () => currentStage,
      getCurrentStatus: () => currentStatus,
      isStopped: () => isStopped,
      isSlaBreached: isSlaBreached,
      canMoveToStage: canMoveToStage,
      moveToStage: moveToStage,
      stopJob: stopJob,
      resumeJob: resumeJob,
      toDTO: toDTO
    };
  }

  return {
    create: create,
    ALLOWED_STAGES: ALLOWED_STAGES
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = JobEntity;
}
