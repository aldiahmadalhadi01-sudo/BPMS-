/**
 * Body & Paint Management System (BPMS) - MasterDomainService
 * 
 * Domain Service managing Master Code references (stalls, stages, service types, insurance companies).
 * 
 * @module MasterDomainService
 */

const MasterDomainService = (function () {
  'use strict';

  function getMasterStages() {
    return [
      { code: 'INTAKE', name: 'Reception & Intake', seq: 10 },
      { code: 'ESTIMATION', name: 'Damage Estimation', seq: 20 },
      { code: 'APPROVAL', name: 'Insurance/Customer Approval', seq: 30 },
      { code: 'DISASSEMBLY', name: 'Disassembly & Panel Prep', seq: 40 },
      { code: 'BODY_REPAIR', name: 'Body Repair & Pulling', seq: 50 },
      { code: 'PUTTY', name: 'Putty & Surface Smoothing', seq: 60 },
      { code: 'PRIMER', name: 'Surfacer Primer Application', seq: 70 },
      { code: 'PAINTING', name: 'Spray Booth Painting & Clearcoat', seq: 80 },
      { code: 'POLISHING', name: 'Polishing & Defect Removal', seq: 90 },
      { code: 'ASSEMBLY', name: 'Reassembly & Trim Fitting', seq: 100 },
      { code: 'FINAL_INSPECTION', name: 'Final Quality Inspection', seq: 110 },
      { code: 'WASHING', name: 'Washing & Detailing', seq: 120 },
      { code: 'READY_FOR_DELIVERY', name: 'Ready for Customer Handover', seq: 130 },
      { code: 'DELIVERED', name: 'Vehicle Delivered', seq: 140 }
    ];
  }

  function getRepairLevels() {
    return [
      { code: 'LIGHT', name: 'Light Repair (1-2 panels)', standardHours: 48 },
      { code: 'MEDIUM', name: 'Medium Repair (3-5 panels)', standardHours: 120 },
      { code: 'HEAVY', name: 'Heavy Structural Repair (6+ panels)', standardHours: 240 }
    ];
  }

  return {
    getMasterStages: getMasterStages,
    getRepairLevels: getRepairLevels
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = MasterDomainService;
}
