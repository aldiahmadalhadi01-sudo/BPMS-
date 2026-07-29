/**
 * Body & Paint Management System (BPMS) - Google Apps Script Entry Point
 * 
 * Global Web App request entrypoints doGet and doPost delegating to central Router.
 * 
 * @module Code
 */

/**
 * Handles HTTP GET requests from Web App deployment.
 * @param {Object} e - Apps Script GET Event object.
 * @returns {GoogleAppsScript.Content.TextOutput} JSON Output.
 */
function doGet(e) {
  return Router.dispatch(e, 'GET');
}

/**
 * Handles HTTP POST requests from Web App deployment.
 * @param {Object} e - Apps Script POST Event object.
 * @returns {GoogleAppsScript.Content.TextOutput} JSON Output.
 */
function doPost(e) {
  return Router.dispatch(e, 'POST');
}
