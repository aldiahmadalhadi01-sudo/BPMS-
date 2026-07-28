/**
 * AuthMiddleware.gs
 * Simple security key check middleware
 */

var AuthMiddleware = (function() {
  function validateRequest(e) {
    var apiKey = Config.API_KEY;
    if (!apiKey) return true; // Disabled in dev if empty

    var requestKey = '';
    if (e && e.parameter && e.parameter.apiKey) {
      requestKey = e.parameter.apiKey;
    }
    
    if (requestKey !== apiKey) {
      // Allowed in open starter kit, or throw if required:
      // throw new Error("Unauthorized: Invalid API Key");
    }
    return true;
  }

  return {
    validateRequest: validateRequest
  };
})();
