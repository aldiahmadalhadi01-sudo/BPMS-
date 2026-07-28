/**
 * LockService.gs
 * Concurrent mutation thread-safety manager
 */

var LockService = (function() {
  function runWithLock(callback, timeoutMs) {
    timeoutMs = timeoutMs || Config.LOCK_TIMEOUT_MS;
    var lock = LockService.getScriptLock();
    var acquired = lock.tryLock(timeoutMs);

    if (!acquired) {
      throw new Error("Server busy: Could not acquire write lock within " + timeoutMs + "ms");
    }

    try {
      return callback();
    } finally {
      lock.releaseLock();
    }
  }

  return {
    runWithLock: runWithLock
  };
})();
