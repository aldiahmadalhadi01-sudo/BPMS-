/**
 * BPMS Google Apps Script Main Web App Entry Point
 * Handles doGet and doPost REST routes
 */

function doGet(e) {
  return ErrorHandler.wrapRoute(function() {
    AuthMiddleware.validateRequest(e);
    
    var params = e ? e.parameter : {};
    var action = params.action || 'health';

    switch (action) {
      case 'health':
        return ResponseService.success({
          status: 'UP',
          appName: Config.APP_NAME,
          version: Config.VERSION,
          spreadsheetId: Config.getSpreadsheetId() ? 'CONNECTED' : 'NOT_CONFIGURED',
          timestamp: Utils.getIsoTimestamp()
        });
        
      case 'query':
        var sheetName = params.sheet;
        if (!sheetName) throw new Error("Missing 'sheet' parameter");
        var data = SheetService.readAll(sheetName);
        return ResponseService.success(data);
        
      default:
        return ResponseService.error('INVALID_ACTION', 'Action ' + action + ' is not supported for GET');
    }
  });
}

function doPost(e) {
  return ErrorHandler.wrapRoute(function() {
    AuthMiddleware.validateRequest(e);
    
    var payload = {};
    if (e && e.postData && e.postData.contents) {
      try {
        payload = JSON.parse(e.postData.contents);
      } catch (err) {
        throw new Error('Invalid JSON payload');
      }
    }
    
    var action = payload.action || (e ? e.parameter.action : '');
    
    switch (action) {
      case 'ping':
        return ResponseService.success({ pong: true, time: Utils.getIsoTimestamp() });
        
      default:
        return ResponseService.error('INVALID_POST_ACTION', 'Action ' + action + ' is not supported');
    }
  });
}
