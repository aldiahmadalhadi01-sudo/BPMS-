/**
 * BPMS Google Spreadsheet Initialization Script
 * Execute this script inside Google Apps Script Script Editor or Node.js via Google Sheets API
 */

function initializeSpreadsheetDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  const tables = [
    {
      name: "_sys_metadata",
      headers: ["key", "value", "updated_at"],
      initialData: [
        ["SCHEMA_VERSION", "1.0.0", new Date().toISOString()],
        ["LOCK_TIMEOUT_MS", "10000", new Date().toISOString()],
        ["CACHE_TTL_SEC", "300", new Date().toISOString()]
      ]
    },
    {
      name: "_sys_audit_logs",
      headers: ["id", "timestamp", "actor_id", "action", "entity", "payload_json"],
      initialData: []
    }
  ];

  tables.forEach(table => {
    let sheet = ss.getSheetByName(table.name);
    if (!sheet) {
      sheet = ss.insertSheet(table.name);
    }
    
    // Clear and set headers
    sheet.clear();
    sheet.getRange(1, 1, 1, table.headers.length).setValues([table.headers]);
    sheet.getRange(1, 1, 1, table.headers.length).setFontWeight("bold").setBackground("#f1f5f9");

    if (table.initialData.length > 0) {
      sheet.getRange(2, 1, table.initialData.length, table.headers.length).setValues(table.initialData);
    }
    
    sheet.setFrozenRows(1);
  });

  console.log("Database initialized successfully!");
}
