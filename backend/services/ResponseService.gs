/**
 * ResponseService.gs
 * Formats standardized JSON HTTP Output
 */

var ResponseService = (function() {
  function createTextOutput(payload) {
    return ContentService.createTextOutput(JSON.stringify(payload))
      .setMimeType(ContentService.MimeType.JSON);
  }

  function success(data, meta) {
    return createTextOutput({
      success: true,
      data: data || null,
      error: null,
      meta: Object.assign({
        timestamp: Utils.getIsoTimestamp(),
        version: Config.VERSION
      }, meta || {})
    });
  }

  function error(code, message, details) {
    return createTextOutput({
      success: false,
      data: null,
      error: {
        code: code || 'UNKNOWN_ERROR',
        message: message || 'An unexpected error occurred',
        details: details || null
      },
      meta: {
        timestamp: Utils.getIsoTimestamp(),
        version: Config.VERSION
      }
    });
  }

  return {
    success: success,
    error: error
  };
})();
