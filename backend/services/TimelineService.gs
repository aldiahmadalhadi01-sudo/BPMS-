/**
 * Body & Paint Management System (BPMS) - Timeline Service
 * 
 * Computes Service Level Agreement (SLA) calculations, Gantt timeline views,
 * stage duration variances, and automated overdue escalation alerts (BR-OD-001..003).
 * 
 * @module TimelineService
 */

const TimelineService = (function () {
  'use strict';

  const headerRepo = BaseRepository.create(Config.SHEETS.JOB_HEADER, 'jobId');
  const stopRepo = BaseRepository.create(Config.SHEETS.JOB_STOP, 'stopId');

  /**
   * Calculates comprehensive SLA metrics for a Work Order per BR-SLA-001..003.
   * 
   * @param {Object|string} jobHeaderOrId - Job Header record or Job ID.
   * @returns {Object} { targetHours, elapsedHours, remainingHours, slaPercentage, alertLevel, isOverdue }
   */
  function calculateJobSLA(jobHeaderOrId) {
    let job = typeof jobHeaderOrId === 'string' ? headerRepo.findById(jobHeaderOrId) : jobHeaderOrId;
    if (!job) {
      return { targetHours: 16, elapsedHours: 0, remainingHours: 16, slaPercentage: 0, alertLevel: 'NORMAL', isOverdue: false };
    }

    const category = String(job.repairLevel || 'LIGHT').toUpperCase();
    const catConfig = JPCBStatus.REPAIR_CATEGORY_HOURS[category] || JPCBStatus.REPAIR_CATEGORY_HOURS.LIGHT;
    const targetHours = Number(catConfig.total || 16.0);

    const intakeTime = new Date(job.vehicleInDate || job.createdAt || new Date());
    const endTime = job.vehicleOutDate ? new Date(job.vehicleOutDate) : new Date();

    let rawElapsedHours = Utils.calculateDurationHours(intakeTime, endTime);

    // Subtract paused Job Stop hours
    const stops = stopRepo.readAll().filter(s => s.jobId == job.jobId);
    let totalPausedHours = 0;

    stops.forEach(st => {
      if (st.stoppedHours) {
        totalPausedHours += Number(st.stoppedHours);
      } else if (st.startAt && st.resolvedAt) {
        totalPausedHours += Utils.calculateDurationHours(st.startAt, st.resolvedAt);
      } else if (st.startAt && !st.resolvedAt) {
        // Active pause currently running
        totalPausedHours += Utils.calculateDurationHours(st.startAt, new Date());
      }
    });

    const activeElapsedHours = Math.max(0, rawElapsedHours - totalPausedHours);
    const slaPercentage = Math.round((activeElapsedHours / targetHours) * 100);
    const remainingHours = Math.max(0, targetHours - activeElapsedHours);
    const isOverdue = activeElapsedHours > targetHours;

    let alertLevel = 'NORMAL';
    if (slaPercentage > 150) {
      alertLevel = 'OVERDUE_FLASH'; // BR-OD-003: >150% Flashing Red Border
    } else if (slaPercentage > 100) {
      alertLevel = 'CRITICAL';      // BR-OD-002: >100% Red Pulsing Badge
    } else if (slaPercentage >= 80) {
      alertLevel = 'WARNING';       // BR-OD-001: >=80% Yellow Stage Timer
    }

    return {
      targetHours: targetHours,
      elapsedHours: Number(activeElapsedHours.toFixed(2)),
      remainingHours: Number(remainingHours.toFixed(2)),
      slaPercentage: slaPercentage,
      alertLevel: alertLevel,
      isOverdue: isOverdue
    };
  }

  /**
   * Generates complete Gantt Timeline payload grouped by stage lanes and technician tracks.
   * 
   * @param {Object} [filters] - { startDate, endDate, technicianId, stageCode }
   * @returns {Object} Gantt payload { timelineItems: Array, totalJobs: number, generatedAt: string }
   */
  function getGanttView(filters) {
    const rawTimeline = TimelineRepository.getTimelineData(filters);

    const formattedItems = rawTimeline.map(item => {
      const jobSla = calculateJobSLA(item.jobId);
      return {
        jobId: item.jobId,
        jobNo: item.jobNo,
        plateNo: item.plateNo,
        vehicleModel: item.vehicleModel,
        processId: item.processId,
        stageCode: item.stageCode,
        technicianId: item.technicianId,
        stallId: item.stallId,
        startAt: item.startAt,
        finishAt: item.finishAt,
        estimatedDuration: item.estimatedDuration,
        actualDuration: item.actualDuration,
        varianceHours: item.varianceHours,
        status: item.status,
        slaPercentage: jobSla.slaPercentage,
        alertLevel: jobSla.alertLevel
      };
    });

    return {
      timelineItems: formattedItems,
      totalJobs: formattedItems.length,
      generatedAt: Utils.formatIsoDate()
    };
  }

  /**
   * Calculates net stage execution duration in hours subtracting paused job stop periods.
   * 
   * @param {string|Date} startAt 
   * @param {string|Date} finishAt 
   * @param {Array<Object>} [pauseLogs=[]] 
   * @returns {number} Net active hours elapsed.
   */
  function calculateStageDuration(startAt, finishAt, pauseLogs) {
    if (!startAt) return 0;
    const start = new Date(startAt);
    const finish = finishAt ? new Date(finishAt) : new Date();

    let grossHours = Utils.calculateDurationHours(start, finish);

    if (pauseLogs && Array.isArray(pauseLogs)) {
      pauseLogs.forEach(p => {
        if (p.stoppedHours) {
          grossHours -= Number(p.stoppedHours);
        } else if (p.startAt && p.resolvedAt) {
          grossHours -= Utils.calculateDurationHours(p.startAt, p.resolvedAt);
        }
      });
    }

    return Math.max(0, Number(grossHours.toFixed(2)));
  }

  /**
   * Scans all active jobs in pipeline and returns items breaching SLA thresholds (BR-OD-001..003).
   * 
   * @returns {Array<Object>} List of overdue/warning SLA alert records.
   */
  function getSLABreachAlerts() {
    const activeHeaders = headerRepo.readAll().filter(j => j.isDeleted !== true && j.statusId !== 'DELIVERED' && j.statusId !== 'CANCELLED');
    const alerts = [];

    activeHeaders.forEach(job => {
      const sla = calculateJobSLA(job);
      if (sla.alertLevel !== 'NORMAL') {
        alerts.push({
          jobId: job.jobId,
          jobNo: job.jobNo,
          plateNo: job.plateNo,
          currentStage: job.currentStage,
          advisorId: job.advisorId,
          slaPercentage: sla.slaPercentage,
          alertLevel: sla.alertLevel,
          elapsedHours: sla.elapsedHours,
          targetHours: sla.targetHours
        });
      }
    });

    alerts.sort((a, b) => b.slaPercentage - a.slaPercentage);
    return alerts;
  }

  return {
    calculateJobSLA: calculateJobSLA,
    getGanttView: getGanttView,
    calculateStageDuration: calculateStageDuration,
    getSLABreachAlerts: getSLABreachAlerts
  };
})();
