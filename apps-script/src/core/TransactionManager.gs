/**
 * Body & Paint Management System (BPMS) - Transaction Manager
 * 
 * ACID-like transaction manager for Google Apps Script Google Sheets operations.
 * Manages atomic unit of work across multi-sheet workflows (Job Update, QC, Delivery, Invoice).
 * Queues operations, acquires script locks, executes sequentially, creates compensating state snapshots,
 * performs best-effort rollback on exceptions, and logs failed transactions into AuditRepository.
 * 
 * @module TransactionManager
 */

const TransactionManager = (function () {
  'use strict';

  /**
   * Executes a transactional work unit with atomic guarantees, lock protection, and automatic rollback on failure.
   * 
   * @param {Function} transactionWorkFn - Function receiving tx context (tx.queue, tx.saveSnapshot).
   * @param {Object} [options] - { lockKey, timeoutMs, description }
   * @returns {*} Result of transactionWorkFn.
   */
  function execute(transactionWorkFn, options) {
    if (typeof transactionWorkFn !== 'function') {
      throw new Error('[TransactionManager] Transaction work function is required');
    }

    const opts = options || {};
    const txId = typeof Utils !== 'undefined' && Utils.generateRequestId
      ? Utils.generateRequestId().replace('req-', 'tx_')
      : `tx_${Date.now()}_${Math.floor(Math.random()*1000)}`;

    const lockKey = opts.lockKey || 'global_tx_lock';
    const timeoutMs = opts.timeoutMs || (typeof RepositoryConstants !== 'undefined' ? RepositoryConstants.LOCK_TIMEOUT.TRANSACTION : 30000);

    let scriptLock = null;
    let lockAcquired = false;
    const snapshots = [];
    const queuedOps = [];

    if (typeof Logger !== 'undefined' && Logger.info) {
      Logger.info(`[TransactionManager] [${txId}] Starting transaction: ${opts.description || 'Multi-sheet Work Unit'}`);
    }

    // Begin Lock Acquisition
    try {
      if (typeof BaseRepository !== 'undefined' && BaseRepository.beginLock) {
        scriptLock = BaseRepository.beginLock(lockKey, timeoutMs);
        lockAcquired = scriptLock !== null;
      } else if (typeof LockService !== 'undefined' && LockService.getScriptLock) {
        scriptLock = LockService.getScriptLock();
        lockAcquired = scriptLock.tryLock(timeoutMs);
      }
    } catch (lockErr) {
      if (typeof Logger !== 'undefined' && Logger.error) {
        Logger.error(`[TransactionManager] [${txId}] Lock acquisition failed for '${lockKey}': ${lockErr.message}`);
      }
      throw new Error(`Transaction lock failed: ${lockErr.message}`);
    }

    // Transaction Scope Context DTO
    const txContext = {
      txId: txId,
      status: typeof RepositoryConstants !== 'undefined' ? RepositoryConstants.TRANSACTION_STATUS.ACTIVE : 'ACTIVE',
      
      /**
       * Captures state snapshot of a record prior to modification for rollback recovery.
       */
      saveSnapshot: function (sheetName, recordId, originalData) {
        if (sheetName && recordId) {
          snapshots.push({
            sheetName: sheetName,
            recordId: recordId,
            data: originalData ? JSON.parse(JSON.stringify(originalData)) : null,
            isNew: !originalData
          });
        }
      },

      /**
       * Queues deferred mutation callback.
       */
      queueOperation: function (opFn) {
        if (typeof opFn === 'function') {
          queuedOps.push(opFn);
        }
      }
    };

    // Execute Transaction Work
    try {
      const result = transactionWorkFn(txContext);

      // Execute any queued operations sequentially
      if (queuedOps.length > 0) {
        for (let i = 0; i < queuedOps.length; i++) {
          queuedOps[i](txContext);
        }
      }

      txContext.status = typeof RepositoryConstants !== 'undefined' ? RepositoryConstants.TRANSACTION_STATUS.COMMITTED : 'COMMITTED';

      if (typeof Logger !== 'undefined' && Logger.info) {
        Logger.info(`[TransactionManager] [${txId}] Transaction committed successfully (${snapshots.length} state snapshots saved)`);
      }

      return result;

    } catch (err) {
      txContext.status = typeof RepositoryConstants !== 'undefined' ? RepositoryConstants.TRANSACTION_STATUS.ROLLED_BACK : 'ROLLED_BACK';

      if (typeof Logger !== 'undefined' && Logger.error) {
        Logger.error(`[TransactionManager] [${txId}] Transaction failed: ${err.message}. Initiating best-effort rollback...`);
      }

      // Rollback Execution: Restore snapshots in reverse order
      rollback(snapshots, txId);

      // Log Failed Transaction into AuditRepository
      if (typeof AuditRepository !== 'undefined' && AuditRepository.logFailedTransaction) {
        AuditRepository.logFailedTransaction(txId, err, {
          description: opts.description,
          snapshotsCount: snapshots.length
        });
      }

      throw new Error(`Transaction execution failed and rolled back: ${err.message}`);

    } finally {
      // Release Script Lock
      if (scriptLock && lockAcquired) {
        try {
          if (typeof BaseRepository !== 'undefined' && BaseRepository.releaseLock) {
            BaseRepository.releaseLock(scriptLock);
          } else if (scriptLock.releaseLock) {
            scriptLock.releaseLock();
          }
        } catch (e) {
          // Ignore release lock error
        }
      }
    }
  }

  /**
   * Best-effort rollback reverting state snapshots in reverse order of execution.
   * 
   * @private
   * @param {Array<Object>} snapshots 
   * @param {string} txId 
   */
  function rollback(snapshots, txId) {
    if (!snapshots || snapshots.length === 0) return;

    for (let i = snapshots.length - 1; i >= 0; i--) {
      const snap = snapshots[i];
      try {
        if (typeof RepositoryFactory !== 'undefined' && RepositoryFactory.getBySheetName) {
          const repo = RepositoryFactory.getBySheetName(snap.sheetName);
          if (repo) {
            if (snap.isNew) {
              // Revert new record creation by soft deleting / hard removing
              repo.remove(snap.recordId, true);
            } else if (snap.data) {
              // Restore original record data
              repo.update(snap.recordId, snap.data);
            }
          }
        }
      } catch (rollbackErr) {
        if (typeof Logger !== 'undefined' && Logger.warn) {
          Logger.warn(`[TransactionManager] [${txId}] Rollback snapshot item failed for sheet '${snap.sheetName}': ${rollbackErr.message}`);
        }
      }
    }
  }

  return {
    execute: execute
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = TransactionManager;
}
