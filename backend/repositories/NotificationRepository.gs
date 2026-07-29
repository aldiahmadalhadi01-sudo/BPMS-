/**
 * Body & Paint Management System (BPMS) - Notification Repository
 * 
 * Manages database persistence for system notifications, email logs, SLA warnings,
 * waiting part alerts, QC/Delivery notifications, and automated reminder records.
 * 
 * @module NotificationRepository
 */

const NotificationRepository = (function () {
  'use strict';

  // Sheet name constant fallback if NOTIFICATION is not in Config.SHEETS
  const SHEET_NAME = (Config.SHEETS && Config.SHEETS.NOTIFICATION) || 'LOG_NOTIFICATION';
  const repo = BaseRepository.create(SHEET_NAME, 'notificationId');

  /**
   * Creates a new notification record.
   * 
   * @param {Object} data 
   * @returns {Object} Saved entity
   */
  function create(data) {
    const payload = Utils.deepClone(data || {});
    const now = Utils.formatIsoDate();

    if (!payload.notificationId) {
      payload.notificationId = 'NOTIF-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
    }

    const entity = {
      notificationId: payload.notificationId,
      jobId: payload.jobId || '',
      type: (payload.type || 'GENERAL').toUpperCase(), // EMAIL, REMINDER, SLA_WARNING, WAITING_PART, QC_READY, DELIVERY_READY, AUDIT
      recipient: payload.recipient || '',
      recipientRole: payload.recipientRole || '',
      subject: payload.subject || 'BPMS System Notification',
      message: payload.message || '',
      channel: (payload.channel || 'EMAIL').toUpperCase(), // EMAIL, IN_APP, SYSTEM
      status: (payload.status || 'PENDING').toUpperCase(), // PENDING, SENT, FAILED
      errorMessage: payload.errorMessage || '',
      sentAt: payload.sentAt || (payload.status === 'SENT' ? now : ''),
      createdAt: payload.createdAt || now,
      updatedAt: now,
      isRead: false,
      isDeleted: false
    };

    return repo.create(entity);
  }

  /**
   * Finds a notification by ID.
   * 
   * @param {string} notificationId 
   * @returns {Object|null}
   */
  function findById(notificationId) {
    if (!notificationId) return null;
    const record = repo.findById(notificationId);
    if (!record || record.isDeleted === true || record.isDeleted === 'true') {
      return null;
    }
    return record;
  }

  /**
   * Retrieves all active notifications for a given Job ID.
   * 
   * @param {string} jobId 
   * @returns {Array<Object>}
   */
  function findByJobId(jobId) {
    if (!jobId) return [];
    return repo.readAll().filter(n => n.jobId == jobId && n.isDeleted !== true && n.isDeleted !== 'true');
  }

  /**
   * Retrieves notifications by recipient (email address or user ID).
   * 
   * @param {string} recipient 
   * @returns {Array<Object>}
   */
  function findByRecipient(recipient) {
    if (!recipient) return [];
    const target = String(recipient).trim().toLowerCase();
    return repo.readAll().filter(n => {
      return n.isDeleted !== true && n.isDeleted !== 'true' && String(n.recipient).trim().toLowerCase() === target;
    });
  }

  /**
   * Retrieves notifications filtered by notification type.
   * 
   * @param {string} type - SLA_WARNING, WAITING_PART, QC_READY, etc.
   * @returns {Array<Object>}
   */
  function findByType(type) {
    if (!type) return [];
    const t = String(type).trim().toUpperCase();
    return repo.readAll().filter(n => n.isDeleted !== true && n.isDeleted !== 'true' && String(n.type).toUpperCase() === t);
  }

  /**
   * Retrieves unsent / pending notifications queued for delivery.
   * 
   * @returns {Array<Object>}
   */
  function findUnsent() {
    return repo.readAll().filter(n => {
      return n.isDeleted !== true && n.isDeleted !== 'true' && String(n.status).toUpperCase() === 'PENDING';
    });
  }

  /**
   * Checks if an SLA warning was sent for a job recently (within threshold hours).
   * Used to prevent duplicate notification spam.
   * 
   * @param {string} jobId 
   * @param {number} [hoursThreshold=24] 
   * @returns {boolean}
   */
  function hasRecentSlaWarning(jobId, hoursThreshold) {
    if (!jobId) return false;
    const limitHours = hoursThreshold || 24;
    const now = new Date().getTime();
    const thresholdMs = limitHours * 60 * 60 * 1000;

    const warnings = repo.readAll().filter(n => {
      if (n.jobId != jobId || n.isDeleted === true || n.isDeleted === 'true') return false;
      if (String(n.type).toUpperCase() !== 'SLA_WARNING') return false;
      const createdMs = new Date(n.createdAt || n.sentAt).getTime();
      return (now - createdMs) < thresholdMs;
    });

    return warnings.length > 0;
  }

  /**
   * Checks if a waiting part reminder was sent for a job recently.
   * 
   * @param {string} jobId 
   * @param {number} [hoursThreshold=24] 
   * @returns {boolean}
   */
  function hasRecentWaitingPartReminder(jobId, hoursThreshold) {
    if (!jobId) return false;
    const limitHours = hoursThreshold || 24;
    const now = new Date().getTime();
    const thresholdMs = limitHours * 60 * 60 * 1000;

    const reminders = repo.readAll().filter(n => {
      if (n.jobId != jobId || n.isDeleted === true || n.isDeleted === 'true') return false;
      if (String(n.type).toUpperCase() !== 'WAITING_PART') return false;
      const createdMs = new Date(n.createdAt || n.sentAt).getTime();
      return (now - createdMs) < thresholdMs;
    });

    return reminders.length > 0;
  }

  /**
   * Updates status of a notification record.
   * 
   * @param {string} notificationId 
   * @param {string} status - SENT, FAILED, PENDING
   * @param {string} [errorMessage=""] 
   * @returns {Object|null}
   */
  function updateStatus(notificationId, status, errorMessage) {
    const existing = findById(notificationId);
    if (!existing) return null;

    const now = Utils.formatIsoDate();
    const updates = {
      status: String(status).toUpperCase(),
      errorMessage: errorMessage || '',
      updatedAt: now
    };

    if (String(status).toUpperCase() === 'SENT') {
      updates.sentAt = now;
    }

    return repo.update('notificationId', notificationId, updates);
  }

  /**
   * Marks a notification as read.
   * 
   * @param {string} notificationId 
   * @returns {Object|null}
   */
  function markAsRead(notificationId) {
    const existing = findById(notificationId);
    if (!existing) return null;

    return repo.update('notificationId', notificationId, {
      isRead: true,
      updatedAt: Utils.formatIsoDate()
    });
  }

  /**
   * Performs soft delete on notification record.
   * 
   * @param {string} notificationId 
   * @returns {boolean}
   */
  function deleteNotification(notificationId) {
    const existing = findById(notificationId);
    if (!existing) return false;

    repo.update('notificationId', notificationId, {
      isDeleted: true,
      updatedAt: Utils.formatIsoDate()
    });
    return true;
  }

  /**
   * Reads all active notifications.
   * 
   * @returns {Array<Object>}
   */
  function getAll() {
    return repo.readAll().filter(n => n.isDeleted !== true && n.isDeleted !== 'true');
  }

  return {
    create: create,
    findById: findById,
    findByJobId: findByJobId,
    findByRecipient: findByRecipient,
    findByType: findByType,
    findUnsent: findUnsent,
    hasRecentSlaWarning: hasRecentSlaWarning,
    hasRecentWaitingPartReminder: hasRecentWaitingPartReminder,
    updateStatus: updateStatus,
    markAsRead: markAsRead,
    delete: deleteNotification,
    getAll: getAll
  };
})();
