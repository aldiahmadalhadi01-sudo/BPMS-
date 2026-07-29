/**
 * Body & Paint Management System (BPMS) - Reminder Service
 * 
 * Periodically evaluates active job statuses, SLA elapsed times, sparepart waiting holds,
 * QC gateway readiness, and pending deliveries to automatically trigger notifications.
 * 
 * @module ReminderService
 */

const ReminderService = (function () {
  'use strict';

  // Default SLA targets by stage (in hours) if not explicitly set in Config
  const DEFAULT_SLA_TARGETS = {
    INTAKE: 4,
    DISASSEMBLY: 8,
    PANEL_REPAIR: 24,
    PUTTY_SANDING: 16,
    SURFACER: 8,
    PAINTING: 24,
    POLISHING: 8,
    REASSEMBLY: 12,
    FINAL_QC: 4,
    WASHING: 2,
    DELIVERY_READY: 24
  };

  /**
   * Scans active jobs for SLA target warnings or breaches.
   * 
   * @returns {Object} Summary of evaluated jobs and warnings sent.
   */
  function checkSlaWarnings() {
    Logger.info('[ReminderService] Starting SLA warning scan across active jobs...');
    let evaluated = 0;
    let warningsSent = 0;
    const errors = [];

    try {
      const activeJobs = JobRepository.findActiveJobs();
      evaluated = activeJobs.length;

      activeJobs.forEach(job => {
        try {
          const currentStage = (job.currentStage || 'INTAKE').toUpperCase();
          const targetHours = (Config.SLA && Config.SLA[currentStage]) || DEFAULT_SLA_TARGETS[currentStage] || 24;

          // Calculate elapsed hours in current stage or total intake
          const startTime = job.updatedAt || job.intakeDate || job.createdAt;
          const elapsedHours = Math.round(Utils.calculateDurationHours(startTime, new Date()) * 10) / 10;

          // Trigger warning if elapsed time >= 80% of SLA target
          if (elapsedHours >= (targetHours * 0.8)) {
            const warningRes = NotificationService.sendSlaWarning({
              jobId: job.jobId,
              jobNo: job.jobNo,
              plateNo: job.plateNo || job.licensePlate,
              customerName: job.customerName,
              saName: job.saName,
              saEmail: job.saEmail || job.saUserEmail,
              currentStage: currentStage,
              targetHours: targetHours,
              elapsedHours: elapsedHours
            });

            if (warningRes.success && !warningRes.suppressed) {
              warningsSent++;
            }
          }
        } catch (err) {
          errors.push(`Job ${job.jobNo || job.jobId}: ${err.message}`);
        }
      });

    } catch (e) {
      Logger.error(`[ReminderService] Error scanning SLA warnings: ${e.message}`);
      errors.push(`General scan error: ${e.message}`);
    }

    return {
      evaluated: evaluated,
      warningsSent: warningsSent,
      errors: errors
    };
  }

  /**
   * Scans jobs currently on hold waiting for spare parts delivery.
   * 
   * @returns {Object}
   */
  function checkWaitingPartReminders() {
    Logger.info('[ReminderService] Starting Waiting Part reminder scan...');
    let evaluated = 0;
    let remindersSent = 0;
    const errors = [];

    try {
      const activeJobs = JobRepository.findActiveJobs();

      activeJobs.forEach(job => {
        try {
          const status = String(job.currentStatus || job.status || '').toUpperCase();
          if (status === 'ON_HOLD' || status === 'JOB_STOP' || status === 'WAITING_PARTS') {
            evaluated++;

            const pausedTime = job.updatedAt || job.createdAt;
            const waitingDays = Math.max(1, Math.floor(Utils.calculateDurationHours(pausedTime, new Date()) / 24));

            const remRes = NotificationService.sendWaitingPartReminder({
              jobId: job.jobId,
              jobNo: job.jobNo,
              plateNo: job.plateNo || job.licensePlate,
              customerName: job.customerName,
              saName: job.saName,
              saEmail: job.saEmail || job.saUserEmail,
              partNames: job.pendingParts || 'Assorted Repair Parts',
              vendorName: job.vendorName || 'Parts Supply',
              waitingDays: waitingDays
            });

            if (remRes.success && !remRes.suppressed) {
              remindersSent++;
            }
          }
        } catch (err) {
          errors.push(`Job ${job.jobNo || job.jobId}: ${err.message}`);
        }
      });

    } catch (e) {
      Logger.error(`[ReminderService] Error scanning waiting parts: ${e.message}`);
      errors.push(`General scan error: ${e.message}`);
    }

    return {
      evaluated: evaluated,
      remindersSent: remindersSent,
      errors: errors
    };
  }

  /**
   * Scans jobs that are pending Quality Control inspection.
   * 
   * @returns {Object}
   */
  function checkQcReadyReminders() {
    Logger.info('[ReminderService] Starting QC Ready reminder scan...');
    let evaluated = 0;
    let notificationsSent = 0;
    const errors = [];

    try {
      const qcJobs = JobRepository.findJobsByStage('FINAL_QC')
        .concat(JobRepository.findJobsByStage('QC_INSPECTION'));

      evaluated = qcJobs.length;

      qcJobs.forEach(job => {
        try {
          const qcRes = NotificationService.sendQcReadyNotification({
            jobId: job.jobId,
            jobNo: job.jobNo,
            plateNo: job.plateNo || job.licensePlate,
            customerName: job.customerName,
            saName: job.saName,
            saEmail: job.saEmail,
            qcEmail: job.inspectorEmail || 'qc@bpms.local',
            stageCode: job.currentStage || 'FINAL_QC'
          });

          if (qcRes.success && !qcRes.suppressed) {
            notificationsSent++;
          }
        } catch (err) {
          errors.push(`Job ${job.jobNo || job.jobId}: ${err.message}`);
        }
      });

    } catch (e) {
      Logger.error(`[ReminderService] Error scanning QC ready jobs: ${e.message}`);
      errors.push(`General scan error: ${e.message}`);
    }

    return {
      evaluated: evaluated,
      notificationsSent: notificationsSent,
      errors: errors
    };
  }

  /**
   * Scans jobs ready for customer vehicle delivery/pickup.
   * 
   * @returns {Object}
   */
  function checkDeliveryReadyReminders() {
    Logger.info('[ReminderService] Starting Delivery Ready reminder scan...');
    let evaluated = 0;
    let notificationsSent = 0;
    const errors = [];

    try {
      const deliveryJobs = JobRepository.findJobsByStage('DELIVERY_READY')
        .concat(JobRepository.findJobsByStage('WASHING'));

      evaluated = deliveryJobs.length;

      deliveryJobs.forEach(job => {
        try {
          const delRes = NotificationService.sendDeliveryReadyNotification({
            jobId: job.jobId,
            jobNo: job.jobNo,
            plateNo: job.plateNo || job.licensePlate,
            customerName: job.customerName,
            customerEmail: job.customerEmail,
            saName: job.saName,
            saEmail: job.saEmail,
            promisedDate: job.promisedDeliveryDate,
            totalAmount: job.totalAmount
          });

          if (delRes.success && !delRes.suppressed) {
            notificationsSent++;
          }
        } catch (err) {
          errors.push(`Job ${job.jobNo || job.jobId}: ${err.message}`);
        }
      });

    } catch (e) {
      Logger.error(`[ReminderService] Error scanning delivery ready jobs: ${e.message}`);
      errors.push(`General scan error: ${e.message}`);
    }

    return {
      evaluated: evaluated,
      notificationsSent: notificationsSent,
      errors: errors
    };
  }

  /**
   * Master function executing all automated checks in sequence.
   * 
   * @returns {Object} Comprehensive summary report.
   */
  function runAllReminders() {
    Logger.info('[ReminderService] Executing Master Automated Reminder Sweep...');

    const slaSummary = checkSlaWarnings();
    const partsSummary = checkWaitingPartReminders();
    const qcSummary = checkQcReadyReminders();
    const deliverySummary = checkDeliveryReadyReminders();

    const report = {
      timestamp: Utils.formatIsoDate(),
      sla: slaSummary,
      parts: partsSummary,
      qc: qcSummary,
      delivery: deliverySummary,
      totalNotificationsSent: (slaSummary.warningsSent || 0) +
                              (partsSummary.remindersSent || 0) +
                              (qcSummary.notificationsSent || 0) +
                              (deliverySummary.notificationsSent || 0)
    };

    Logger.info(`[ReminderService] Master sweep finished. Total sent: ${report.totalNotificationsSent}`);
    return report;
  }

  return {
    checkSlaWarnings: checkSlaWarnings,
    checkWaitingPartReminders: checkWaitingPartReminders,
    checkQcReadyReminders: checkQcReadyReminders,
    checkDeliveryReadyReminders: checkDeliveryReadyReminders,
    runAllReminders: runAllReminders
  };
})();
