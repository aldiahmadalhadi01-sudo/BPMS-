/**
 * SheetService.gs
 * Abstract CRUD operations over Google Spreadsheet API
 */

var SheetService = (function() {
  function getSheet(sheetName) {
    var ss = SpreadsheetApp.openById(Config.getSpreadsheetId());
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      throw new Error("Sheet '" + sheetName + "' does not exist");
    }
    return sheet;
  }

  function readAll(sheetName) {
    var cached = CacheService.get('sheet_' + sheetName);
    if (cached) return cached;

    var sheet = getSheet(sheetName);
    var data = sheet.getDataRange().getValues();
    if (data.length <= 1) return [];

    var headers = data[0];
    var rows = data.slice(1);

    var result = rows.map(function(row) {
      var item = {};
      headers.forEach(function(header, idx) {
        item[header] = row[idx];
      });
      return item;
    });

    CacheService.set('sheet_' + sheetName, result, Config.CACHE_TTL_SEC);
    return result;
  }

  return {
    getSheet: getSheet,
    readAll: readAll
  };
})();
