/**
 * Config.gs
 * System configuration settings for Apps Script environment
 */

var Config = {
  APP_NAME: "BPMS (Body & Paint Management System)",
  VERSION: "1.0.0",
  API_KEY: "", // Set secret key if required
  CACHE_TTL_SEC: 300,
  LOCK_TIMEOUT_MS: 10000,
  
  getSpreadsheetId: function() {
    // Tries Script Properties or falls back to Active Spreadsheet
    var props = PropertiesService.getScriptProperties();
    var id = props.getProperty('SPREADSHEET_ID');
    if (id) return id;
    
    try {
      return SpreadsheetApp.getActiveSpreadsheet().getId();
    } catch(e) {
      return null;
    }
  }
};
