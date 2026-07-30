/**
 * Body & Paint Management System (BPMS) - QueueEngine
 * 
 * Enterprise Asynchronous Queue Engine with priority routing, retry strategies,
 * worker dispatching, and Dead-Letter Queue (DLQ) support.
 * 
 * @module QueueEngine
 */

const QueueEngine = (function () {
  'use strict';

  const QUEUES = {
    NOTIFICATION: 'NOTIFICATION_QUEUE',
    EMAIL: 'EMAIL_QUEUE',
    SMS: 'SMS_QUEUE',
    WHATSAPP: 'WHATSAPP_QUEUE',
    EXPORT: 'EXPORT_QUEUE',
    DRIVE_UPLOAD: 'DRIVE_UPLOAD_QUEUE',
    AI: 'AI_QUEUE',
    PDF: 'PDF_QUEUE'
  };

  const queueStore = {
    [QUEUES.NOTIFICATION]: [],
    [QUEUES.EMAIL]: [],
    [QUEUES.SMS]: [],
    [QUEUES.WHATSAPP]: [],
    [QUEUES.EXPORT]: [],
    [QUEUES.DRIVE_UPLOAD]: [],
    [QUEUES.AI]: [],
    [QUEUES.PDF]: []
  };

  const deadLetterQueue = [];
  const workers = {};

  /**
   * Registers a worker callback handler for a specific queue.
   */
  function registerWorker(queueName, workerFn) {
    if (!queueName || typeof workerFn !== 'function') {
      throw new Error('[QueueEngine] Valid queueName and worker function required');
    }
    workers[queueName] = workerFn;
  }

  /**
   * Enqueues a item.
   */
  function enqueue(queueName, payload, options) {
    const opts = options || {};
    const targetQueue = queueStore[queueName];
    if (!targetQueue) {
      throw new Error(`[QueueEngine] Unknown queue '${queueName}'`);
    }

    const timestamp = typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString();
    const item = {
      id: 'QITEM-' + Date.now() + '-' + Math.floor(1000 + Math.random() * 9000),
      queueName: queueName,
      payload: payload || {},
      priority: Number(opts.priority || 5), // 1 (Highest) to 10 (Lowest)
      retryCount: 0,
      maxRetries: Number(opts.maxRetries || 3),
      status: 'PENDING',
      createdTime: timestamp,
      executionTime: null,
      worker: opts.worker || 'DEFAULT_WORKER',
      lastError: null
    };

    targetQueue.push(item);
    // Sort queue by priority ascending
    targetQueue.sort((a, b) => a.priority - b.priority);

    if (typeof MetricsEngine !== 'undefined') {
      MetricsEngine.incrementCounter(`queue.${queueName}.enqueued`, 1);
    }

    return item;
  }

  /**
   * Processes batch items from a specified queue.
   */
  function processQueue(queueName, batchSize) {
    const targetQueue = queueStore[queueName];
    if (!targetQueue || targetQueue.length === 0) {
      return { queueName: queueName, processed: 0, successes: 0, failures: 0 };
    }

    const limit = batchSize || 10;
    const workerFn = workers[queueName] || defaultWorker;
    const pendingItems = targetQueue.filter(i => i.status === 'PENDING').slice(0, limit);

    let successes = 0;
    let failures = 0;

    pendingItems.forEach(item => {
      item.status = 'PROCESSING';
      item.executionTime = typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString();

      try {
        workerFn(item.payload, item);
        item.status = 'COMPLETED';
        successes++;

        // Remove completed item from main queue
        const idx = targetQueue.indexOf(item);
        if (idx !== -1) targetQueue.splice(idx, 1);

        if (typeof MetricsEngine !== 'undefined') {
          MetricsEngine.incrementCounter(`queue.${queueName}.completed`, 1);
        }
      } catch (e) {
        failures++;
        item.retryCount++;
        item.lastError = e.message || String(e);

        if (item.retryCount >= item.maxRetries) {
          item.status = 'DLQ';
          deadLetterQueue.push(item);
          const idx = targetQueue.indexOf(item);
          if (idx !== -1) targetQueue.splice(idx, 1);

          if (typeof AlertEngine !== 'undefined') {
            AlertEngine.dispatchAlert('Failed Queue', 'HIGH', `Queue Item ${item.id} moved to DLQ`, item.lastError, item);
          }
        } else {
          item.status = 'PENDING'; // Retry on next cycle
        }

        if (typeof MetricsEngine !== 'undefined') {
          MetricsEngine.incrementCounter(`queue.${queueName}.failed`, 1);
        }
      }
    });

    return {
      queueName: queueName,
      processed: pendingItems.length,
      successes: successes,
      failures: failures
    };
  }

  /**
   * Default fallback worker handler.
   */
  function defaultWorker(payload, item) {
    if (typeof Logger !== 'undefined' && Logger.info) {
      Logger.info(`[QueueEngine DefaultWorker] Executed task '${item.id}' on queue '${item.queueName}'`);
    }
  }

  /**
   * Processes all queues sequentially.
   */
  function processAllQueues() {
    const results = {};
    Object.keys(QUEUES).forEach(qKey => {
      const qName = QUEUES[qKey];
      results[qName] = processQueue(qName, 10);
    });
    return results;
  }

  /**
   * Retrieves queue stats.
   */
  function getQueueStats(queueName) {
    if (queueName) {
      const items = queueStore[queueName] || [];
      return {
        queueName: queueName,
        totalItems: items.length,
        pending: items.filter(i => i.status === 'PENDING').length,
        processing: items.filter(i => i.status === 'PROCESSING').length
      };
    }

    const allStats = {};
    Object.keys(QUEUES).forEach(qKey => {
      const qName = QUEUES[qKey];
      allStats[qName] = getQueueStats(qName);
    });
    allStats.deadLetterCount = deadLetterQueue.length;
    return allStats;
  }

  function getDeadLetterItems() {
    return deadLetterQueue.slice();
  }

  function retryDeadLetterItems() {
    let retriedCount = 0;
    while (deadLetterQueue.length > 0) {
      const item = deadLetterQueue.pop();
      item.status = 'PENDING';
      item.retryCount = 0;
      item.lastError = null;
      if (queueStore[item.queueName]) {
        queueStore[item.queueName].push(item);
        retriedCount++;
      }
    }
    return { retriedCount: retriedCount };
  }

  return {
    QUEUES: QUEUES,
    registerWorker: registerWorker,
    enqueue: enqueue,
    processQueue: processQueue,
    processAllQueues: processAllQueues,
    getQueueStats: getQueueStats,
    getDeadLetterItems: getDeadLetterItems,
    retryDeadLetterItems: retryDeadLetterItems
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = QueueEngine;
}
