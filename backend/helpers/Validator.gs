/**
 * Validator.gs
 * Simple runtime validation helpers
 */

var Validator = (function() {
  function requireField(object, fieldName) {
    if (!object || object[fieldName] === undefined || object[fieldName] === null || object[fieldName] === '') {
      throw new Error("Missing required field: '" + fieldName + "'");
    }
  }

  return {
    requireField: requireField
  };
})();
