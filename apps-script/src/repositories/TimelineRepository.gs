/**
 * Body & Paint Management System (BPMS) - Timeline Repository
 * 
 * Manages operational timeline data, stage duration logs, transition history (JOB_PROCESS_HISTORY),
 * variance calculations, and technician workload metrics for Gantt view rendering.
 * 
 * @module TimelineRepository
 */

const TimelineRepository = (function () {
  'use strict';

  const historyRepo = BaseRepository.create(Config.SHEETS.JOB_PROCESS_HISTORY, 'historyId');
  const processRepo = BaseRepository.create(Config.SHEETS.JOB_PROCESS, 'processId');
  const headerRepo = BaseRepository.create(Config.SHEETS.JOB_HEADER, 'jobId');

  /**
   * Retrieves timeline execution items for Gantt view across all active jobs.
   * 
   * @param {Object} [filters] - { startDate, endDate, technicianId, stageCode }
   * @returns {Array<Object>} Timeline items formatted for Gantt chart rendering.
   */
  function getTimelineData(filters) {
    const f = filters || {};
    const activeHeaders = headerRepo.readAll().filter(j => j.isDeleted !== true && j.statusId !== 'DELIVERED' && j.statusId !== 'CANCELLED');
    const activeJobIds = activeHeaders.map(j => j.jobId);

    const processes = processRepo.readAll().filter(p => activeJobIds.indexOf(p.jobId) !== -1);
    const histories = historyRepo.readAll().filter(h => activeJobIds.indexOf(h.jobId) !== -1);

    const headerMap = {};
    activeHeaders.forEach(h => { headerMap[h.jobId] = h; });

    const timelineItems = [];

    processes.forEach(p => {
      if (f.stageCode && String(p.processCode).toUpperCase() !== String(f.stageCode).toUpperCase()) return;
      if (f.technicianId && p.technicianId != f.technicianId) return;

      const job = headerMap[p.jobId] || {};
      const category = job.repairLevel || 'LIGHT';
      const catConfig = JPCBStatus.REPAIR_CATEGORY_HOURS[category] || JPCBStatus.REPAIR_CATEGORY_HOURS.LIGHT;
      const standardHours = catConfig[p.processCode] || Number(p.estimatedDuration || 2.0);

      const start = p.startAt || p.createdAt;
      const finish = p.finishAt || (p.isCompleted ? p.updatedAt : null);
      const actualHours = finish ? Utils.calculateDurationHours(start, finish) : Utils.calculateDurationHours(start, new Date());
      const varianceHours = actualHours - standardHours;

      timelineItems.push({
        jobId: p.jobId,
        jobNo: job.jobNo || p.jobId,
        plateNo: job.plateNo || '',
        vehicleModel: job.vehicleModel || `${job.make || ''} ${job.model || ''}`.trim(),
        processId: p.processId,
        processCode: p.processCode,
        stageName: p.processCode,
        technicianId: p.technicianId || null,
        stallId: p.stallId || null,
        startAt: start,
        finishAt: finish,
        estimatedDuration: standardHours,
        actualDuration: actualHours,
        varianceHours: Number(varianceHours.toFixed(2)),
        status: p.statusId || (p.isCompleted ? 'COMPLETED' : 'IN_PROGRESS'),
        isCurrent: !!p.isCurrent
      });
    });

    return timelineItems;
  }

  /**
   * Retrieves full chronological timeline history for a single Work Order.
   * 
   * @param {string} jobId 
   * @returns {Object} { header: Object, timeline: Array<Object> }
   */
  function getJobTimeline(jobId) {
    if (!jobId) return { header: null, timeline: [] };
    const header = headerRepo.findById(jobId);
    if (!header) return { header: null, timeline: [] };

    const histories = historyRepo.readAll()
      .filter(h => h.jobId == jobId)
      .sort((a, b) => new Date(a.createdAt || a.changedAt) - new Date(b.createdAt || b.changedAt));

    const processes = processRepo.readAll().filter(p => p.jobId == jobId);

    return {
      header: header,
      processes: processes,
      history: histories
    };
  }

  /**
   * Logs a stage transition event into JOB_PROCESS_HISTORY.
   * 
   * @param {Object} historyData 
   * @returns {Object} Saved history record.
   */
  function recordTimelineTransition(historyData) {
    if (!historyData || !historyData.jobId) return null;

    const data = Utils.deepClone(historyData);
    data.createdAt = data.createdAt || Utils.formatIsoDate();
    data.changedAt = data.changedAt || data.createdAt;

    if (data.startAt && data.finishAt) {
      data.durationHours = Utils.calculateDurationHours(data.startAt, data.finishAt);
    }

    return historyRepo.save(data);
  }

  /**
   * Calculates total active jobs and allocated hours per technician per BR-GH-002.
   * 
   * @param {string} technicianId 
   * @returns {Object} { activeJobCount: number, allocatedHours: number, activeJobIds: Array<string> }
   */
  function getTechnicianWorkload(technicianId) {
    if (!technicianId) return { activeJobCount: 0, allocatedHours: 0, activeJobIds: [] };

    const activeProcesses = processRepo.readAll().filter(p => {
      return p.isDeleted !== true &&
        p.technicianId == technicianId &&
        p.isCurrent === true &&
        p.statusId !== 'COMPLETED';
    });

    const jobIds = activeProcesses.map(p => p.jobId);
    let totalHours = 0;

    activeProcesses.forEach(p => {
      totalHours += Number(p.estimatedDuration || 2.0);
    });

    return {
      activeJobCount: activeProcesses.length,
      allocatedHours: totalHours,
      activeJobIds: jobIds
    };
  }

  return {
    getTimelineData: getTimelineData,
    getJobTimeline: getJobTimeline,
    recordTimelineTransition: recordTimelineTransition,
    getTechnicianWorkload: getTechnicianWorkload
  };
})();
