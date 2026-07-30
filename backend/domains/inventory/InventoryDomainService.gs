/**
 * Body & Paint Management System (BPMS) - InventoryDomainService
 * 
 * Domain Service managing material, paint batch, and spare part allocations per job stage.
 * 
 * @module InventoryDomainService
 */

const InventoryDomainService = (function () {
  'use strict';

  function allocateMaterials(jobId, stageCode, materialList) {
    if (!jobId || !stageCode) throw new Error('[InventoryDomainService] jobId and stageCode required');

    const items = Array.isArray(materialList) ? materialList : [];

    if (typeof Logger !== 'undefined' && Logger.info) {
      Logger.info(`[InventoryDomainService] Allocated ${items.length} material item(s) for Job '${jobId}' at stage '${stageCode}'`);
    }

    return {
      jobId: jobId,
      stageCode: stageCode,
      allocatedItemsCount: items.length,
      allocatedAt: typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString()
    };
  }

  return {
    allocateMaterials: allocateMaterials
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = InventoryDomainService;
}
