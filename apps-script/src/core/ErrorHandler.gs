/**
 * Body & Paint Management System (BPMS) - Centralized Error Handler
 * 
 * Intercepts uncaught AppError instances and runtime exceptions. Formats standardized
 * API error responses, logs execution diagnostics, and prevents internal stack trace leakages.
 * 
 * @module ErrorHandler
 */

const ErrorHandler = (function () {
  'use strict';

  /**
   * Processes thrown error and converts it into a standardized HTTP response object.
   * 
   * @param {Error|AppError|*} err - Captured exception or error object.
   * @param {string} [reqId] - Active request tracking ID.
   * @returns {GoogleAppsScript.Content.TextOutput|Object} Standardized API JSON response.
   */
  function handle(err, reqId) {
    const requestId = reqId || (err && err.requestId) || (typeof Utils !== 'undefined' && Utils.generateRequestId ? Utils.generateRequestId() : 'req_unknown');
    let appErr;

    if (err && typeof err === 'object' && err.toResponsePayload) {
      appErr = err;
      if (!appErr.requestId) {
        appErr.setRequestId(requestId);
      }
    } else if (err instanceof Error) {
      // Map generic Error to InternalServerError
      const msg = err.message || 'An internal system error occurred';
      appErr = typeof InternalServerError !== 'undefined'
        ? new InternalServerError(msg)
        : new AppError(msg, 500, 'INTERNAL_SERVER_ERROR');
      appErr.setRequestId(requestId);
    } else {
      const msg = typeof err === 'string' ? err : 'An unexpected exception was encountered';
      appErr = typeof InternalServerError !== 'undefined'
        ? new InternalServerError(msg)
        : new AppError(msg, 500, 'INTERNAL_SERVER_ERROR');
      appErr.setRequestId(requestId);
    }

    // Log diagnostic error details
    if (typeof Logger !== 'undefined' && Logger.error) {
      Logger.error(`[ErrorHandler] [${requestId}] ${appErr.name || 'Error'} (${appErr.statusCode}): ${appErr.message}`, {
        code: appErr.errorCode,
        details: appErr.details,
        stack: err && err.stack ? err.stack : null
      });
    }

    const payload = appErr.toResponsePayload ? appErr.toResponsePayload() : {
      success: false,
      error: {
        message: appErr.message || 'Internal Server Error',
        code: appErr.errorCode || 'INTERNAL_SERVER_ERROR',
        status: appErr.statusCode || 500,
        details: appErr.details || null,
        timestamp: appErr.timestamp || new Date().toISOString(),
        requestId: requestId
      }
    };

    if (typeof Response !== 'undefined' && Response.json) {
      return Response.json(payload, appErr.statusCode || 500);
    }

    if (typeof ContentService !== 'undefined' && ContentService.createTextOutput) {
      return ContentService.createTextOutput(JSON.stringify(payload))
        .setMimeType(ContentService.MimeType.JSON);
    }

    return payload;
  }

  return {
    handle: handle
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ErrorHandler;
}
