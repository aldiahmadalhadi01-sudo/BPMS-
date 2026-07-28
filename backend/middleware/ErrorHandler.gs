/**
 * ErrorHandler.gs
 * Global route wrapper to catch runtime errors
 */

var ErrorHandler = (function() {
  function wrapRoute(handlerFn) {
    try {
      return handlerFn();
    } catch (error) {
      console.error("Runtime Error:", error);
      return ResponseService.error(
        'SERVER_ERROR',
        error.message || 'An unexpected error occurred during execution',
        error.stack || null
      );
    }
  }

  return {
    wrapRoute: wrapRoute
  };
})();
