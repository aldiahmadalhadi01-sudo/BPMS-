/**
 * Body & Paint Management System (BPMS) - QCDomainService
 * 
 * Domain Service managing Quality Control inspection recording and event dispatches.
 * 
 * @module QCDomainService
 */

const QCDomainService = (function () {
  'use strict';

  function getRepository() {
    if (typeof BaseRepository !== 'undefined') {
      const sheetName = typeof Config !== 'undefined' && Config.SHEETS ? Config.SHEETS.QC_LOGS || 'QC_LOGS' : 'QC_LOGS';
      return BaseRepository.create(sheetName, 'qcId');
    }
    throw new Error('[QCDomainService] BaseRepository required');
  }

  function submitQCInspection(raw) {
    if (typeof QCSubmitRequest === 'undefined') throw new Error('QCSubmitRequest required');
    const req = QCSubmitRequest.create(raw);

    const repo = getRepository();
    const timestamp = typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString();
    const generatedId = 'QC-' + timestamp.substring(0, 10).replace(/-/g, '') + '-' + Math.floor(1000 + Math.random() * 9000);

    const entity = QCEntity.create({
      qcId: generatedId,
      jobId: req.jobId,
      stageCode: req.stageCode,
      inspectorId: req.inspectorId,
      isPassed: req.isPassed,
      defectCount: req.defectCount,
      defectDetails: req.defectDetails,
      remarks: req.remarks,
      inspectedAt: timestamp
    });

    const row = QCMapper.entityToRow(entity);
    repo.save(row);

    const responseDTO = QCMapper.entityToResponse(entity);

    if (typeof QCEvents !== 'undefined' && typeof EventDispatcher !== 'undefined') {
      const evt = req.isPassed
        ? QCEvents.createQCApprovedEvent(responseDTO, req.inspectorId)
        : QCEvents.createQCRejectedEvent(responseDTO, req.inspectorId);
      EventDispatcher.dispatchEvent(evt);
    }

    return responseDTO;
  }

  return {
    submitQCInspection: submitQCInspection
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = QCDomainService;
}
