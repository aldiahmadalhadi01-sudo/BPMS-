/**
 * Body & Paint Management System (BPMS) - Notification Service
 * 
 * Orchestrates sending, queuing, and querying notifications across the BPMS application.
 * Integrates with NotificationRepository for persistent history and EmailService for delivery.
 * 
 * @module NotificationService
 */

const NotificationService = (function () {
  'use strict';

  /**
   * Sends a generic system notification and logs it in NotificationRepository.
   * 
   * @param {Object} payload - { jobId, type, recipient, recipientRole, subject, message, channel }
   * @returns {Object} Delivery result with notification details.
   */
  function sendNotification(payload) {
    if (!payload) throw new Error('Notification payload is required');

    const data = Utils.deepClone(payload);
    data.type = (data.type || 'GENERAL').toUpperCase();
    data.channel = (data.channel || 'EMAIL').toUpperCase();

    // Create record in DB
    const record = NotificationRepository.create(data);

    // Dispatch email if channel is EMAIL or BOTH
    let emailResult = null;
    if ((data.channel === 'EMAIL' || data.channel === 'BOTH') && data.recipient && data.recipient.includes('@')) {
      emailResult = EmailService.sendEmail({
        to: data.recipient,
        subject: data.subject || 'BPMS System Alert',
        body: data.message,
        jobId: data.jobId,
        notificationType: data.type
      });

      if (emailResult.success) {
        NotificationRepository.updateStatus(record.notificationId, 'SENT');
      } else {
        NotificationRepository.updateStatus(record.notificationId, 'FAILED', emailResult.error);
      }
    }

    return {
      success: emailResult ? emailResult.success : true,
      notificationId: record.notificationId,
      status: record.status,
      recipient: data.recipient,
      type: data.type
    };
  }

  /**
   * Triggers an SLA Warning notification for a job card.
   * 
   * @param {Object} payload - { jobId, jobNo, plateNo, customerName, saName, saEmail, currentStage, targetHours, elapsedHours }
   * @returns {Object}
   */
  function sendSlaWarning(payload) {
    if (!payload || !payload.jobId) throw new Error('SLA Warning requires jobId');

    // Prevent spam if warning was sent recently
    if (NotificationRepository.hasRecentSlaWarning(payload.jobId, 12)) {
      Logger.info(`[NotificationService] SLA warning suppressed for job '${payload.jobId}' - sent within last 12h`);
      return { success: true, suppressed: true, message: 'SLA warning recently sent' };
    }

    const recipient = payload.saEmail || payload.recipient || (Config.SYSTEM && Config.SYSTEM.DEFAULT_ALERT_EMAIL) || 'workshop@bpms.local';
    const subject = `[SLA ALERT] Work Order ${payload.jobNo || payload.jobId} Exceeding Stage SLA`;
    const htmlContent = EmailService.renderSlaWarningHtml(payload);

    const emailRes = EmailService.sendEmail({
      to: recipient,
      subject: subject,
      body: `Work Order ${payload.jobNo || payload.jobId} at stage ${payload.currentStage} has elapsed ${payload.elapsedHours} hours (Target SLA: ${payload.targetHours} hours).`,
      htmlBody: htmlContent,
      jobId: payload.jobId,
      notificationType: 'SLA_WARNING'
    });

    return {
      success: emailRes.success,
      jobId: payload.jobId,
      recipient: recipient,
      type: 'SLA_WARNING'
    };
  }

  /**
   * Triggers a Waiting Part Reminder notification.
   * 
   * @param {Object} payload - { jobId, jobNo, plateNo, customerName, saName, saEmail, partNames, vendorName, waitingDays }
   * @returns {Object}
   */
  function sendWaitingPartReminder(payload) {
    if (!payload || !payload.jobId) throw new Error('Waiting Part reminder requires jobId');

    if (NotificationRepository.hasRecentWaitingPartReminder(payload.jobId, 24)) {
      Logger.info(`[NotificationService] Waiting part reminder suppressed for job '${payload.jobId}'`);
      return { success: true, suppressed: true, message: 'Waiting part reminder recently sent' };
    }

    const recipient = payload.saEmail || payload.recipient || 'parts@bpms.local';
    const subject = `[PARTS REMINDER] Work Order ${payload.jobNo || payload.jobId} - Pending Spareparts`;
    const htmlContent = EmailService.renderWaitingPartHtml(payload);

    const emailRes = EmailService.sendEmail({
      to: recipient,
      subject: subject,
      body: `Work Order ${payload.jobNo || payload.jobId} paused waiting for parts: ${payload.partNames || 'Assorted Parts'}. Duration: ${payload.waitingDays || 1} day(s).`,
      htmlBody: htmlContent,
      jobId: payload.jobId,
      notificationType: 'WAITING_PART'
    });

    return {
      success: emailRes.success,
      jobId: payload.jobId,
      recipient: recipient,
      type: 'WAITING_PART'
    };
  }

  /**
   * Triggers a QC Ready notification when vehicle completes repair stage.
   * 
   * @param {Object} payload - { jobId, jobNo, plateNo, customerName, saName, qcEmail, stageCode, inspectorName }
   * @returns {Object}
   */
  function sendQcReadyNotification(payload) {
    if (!payload || !payload.jobId) throw new Error('QC Ready notification requires jobId');

    const recipient = payload.qcEmail || payload.saEmail || payload.recipient || 'qc@bpms.local';
    const subject = `[QC READY] Work Order ${payload.jobNo || payload.jobId} Ready for Quality Inspection`;
    const htmlContent = EmailService.renderQcReadyHtml(payload);

    const emailRes = EmailService.sendEmail({
      to: recipient,
      subject: subject,
      body: `Work Order ${payload.jobNo || payload.jobId} stage ${payload.stageCode || ''} is complete and ready for Quality Control.`,
      htmlBody: htmlContent,
      jobId: payload.jobId,
      notificationType: 'QC_READY'
    });

    return {
      success: emailRes.success,
      jobId: payload.jobId,
      recipient: recipient,
      type: 'QC_READY'
    };
  }

  /**
   * Triggers a Delivery Ready notification when vehicle passes QC.
   * 
   * @param {Object} payload - { jobId, jobNo, plateNo, customerName, customerEmail, saName, saEmail, totalAmount, promisedDate }
   * @returns {Object}
   */
  function sendDeliveryReadyNotification(payload) {
    if (!payload || !payload.jobId) throw new Error('Delivery Ready notification requires jobId');

    const recipient = payload.customerEmail || payload.saEmail || payload.recipient;
    if (!recipient) {
      Logger.warn(`[NotificationService] Delivery Ready notification skipped: No email provided for Job '${payload.jobId}'`);
      return { success: false, message: 'No recipient email available' };
    }

    const subject = `[DELIVERY READY] Your Vehicle (${payload.plateNo || payload.jobNo}) is Ready for Pickup`;
    const htmlContent = EmailService.renderDeliveryReadyHtml(payload);

    const emailRes = EmailService.sendEmail({
      to: recipient,
      cc: payload.saEmail || null,
      subject: subject,
      body: `Work Order ${payload.jobNo || payload.jobId} has passed QC and is ready for pickup.`,
      htmlBody: htmlContent,
      jobId: payload.jobId,
      notificationType: 'DELIVERY_READY'
    });

    return {
      success: emailRes.success,
      jobId: payload.jobId,
      recipient: recipient,
      type: 'DELIVERY_READY'
    };
  }

  /**
   * Triggers an Audit Notification for sensitive operations.
   * 
   * @param {Object} payload - { actionName, performedBy, jobId, details, recipient }
   * @returns {Object}
   */
  function sendAuditNotification(payload) {
    if (!payload || !payload.actionName) throw new Error('Audit Notification requires actionName');

    const recipient = payload.recipient || (Config.SYSTEM && Config.SYSTEM.AUDIT_ALERT_EMAIL) || 'audit@bpms.local';
    const subject = `[AUDIT ALERT] ${payload.actionName} performed by ${payload.performedBy || 'System'}`;
    const htmlContent = EmailService.renderAuditNotificationHtml(payload);

    const emailRes = EmailService.sendEmail({
      to: recipient,
      subject: subject,
      body: `Audit Event '${payload.actionName}' recorded by ${payload.performedBy}. Details: ${payload.details || 'N/A'}`,
      htmlBody: htmlContent,
      jobId: payload.jobId || '',
      notificationType: 'AUDIT'
    });

    return {
      success: emailRes.success,
      actionName: payload.actionName,
      type: 'AUDIT'
    };
  }

  /**
   * Queries notifications list with optional filters.
   * 
   * @param {Object} [filters] - { jobId, recipient, type, status, limit }
   * @returns {Array<Object>}
   */
  function getNotifications(filters) {
    const f = filters || {};
    let list = NotificationRepository.getAll();

    if (f.jobId) list = list.filter(n => n.jobId == f.jobId);
    if (f.recipient) {
      const rec = String(f.recipient).toLowerCase();
      list = list.filter(n => String(n.recipient).toLowerCase().includes(rec));
    }
    if (f.type) {
      const t = String(f.type).toUpperCase();
      list = list.filter(n => String(n.type).toUpperCase() === t);
    }
    if (f.status) {
      const s = String(f.status).toUpperCase();
      list = list.filter(n => String(n.status).toUpperCase() === s);
    }

    // Sort descending by createdAt
    list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    if (f.limit && Number(f.limit) > 0) {
      list = list.slice(0, Number(f.limit));
    }

    return list;
  }

  /**
   * Marks a notification as read.
   * 
   * @param {string} notificationId 
   * @returns {Object|null}
   */
  function markAsRead(notificationId) {
    return NotificationRepository.markAsRead(notificationId);
  }

  /**
   * Deletes a notification record.
   * 
   * @param {string} notificationId 
   * @returns {boolean}
   */
  function deleteNotification(notificationId) {
    return NotificationRepository.delete(notificationId);
  }

  return {
    sendNotification: sendNotification,
    sendSlaWarning: sendSlaWarning,
    sendWaitingPartReminder: sendWaitingPartReminder,
    sendQcReadyNotification: sendQcReadyNotification,
    sendDeliveryReadyNotification: sendDeliveryReadyNotification,
    sendAuditNotification: sendAuditNotification,
    getNotifications: getNotifications,
    markAsRead: markAsRead,
    deleteNotification: deleteNotification
  };
})();
