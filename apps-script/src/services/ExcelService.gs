/**
 * Body & Paint Management System (BPMS) - Excel Service
 * 
 * Formats report datasets into Excel binary spreadsheets (.xls / .xlsx / XML Spreadsheet format)
 * with corporate headers, formatted table structures, summary rows, and styling.
 * 
 * @module ExcelService
 */

const ExcelService = (function () {
  'use strict';

  /**
   * Safe string sanitizer for Excel XML / HTML cells.
   * @private
   */
  function sanitizeCell(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /**
   * Constructs XML / HTML Excel Spreadsheet template.
   * @private
   */
  function buildExcelHtml(sheetTitle, headers, rowsMatrix, summaryData) {
    const headerCols = headers.map(h => `<th style="background-color: #1e3a8a; color: #ffffff; font-weight: bold; padding: 10px; border: 1px solid #1e293b;">${sanitizeCell(h)}</th>`).join('');

    const bodyRows = rowsMatrix.map((row, rIdx) => {
      const bg = rIdx % 2 === 0 ? '#ffffff' : '#f8fafc';
      const cells = row.map(cell => `<td style="padding: 8px; border: 1px solid #cbd5e1; background-color: ${bg};">${sanitizeCell(cell)}</td>`).join('');
      return `<tr>${cells}</tr>`;
    }).join('');

    let summaryHtml = '';
    if (summaryData && typeof summaryData === 'object') {
      const sumPairs = Object.keys(summaryData).map(k => {
        return `<tr><td style="font-weight: bold; background: #f1f5f9; border: 1px solid #cbd5e1;">${sanitizeCell(k)}</td><td style="border: 1px solid #cbd5e1;">${sanitizeCell(summaryData[k])}</td></tr>`;
      }).join('');
      summaryHtml = `
        <table style="margin-bottom: 20px; border-collapse: collapse; font-family: Arial, sans-serif; font-size: 11px;">
          <thead><tr><th colspan="2" style="background-color: #2563eb; color: #ffffff; text-align: left; padding: 6px;">Executive Summary Metrics</th></tr></thead>
          <tbody>${sumPairs}</tbody>
        </table><br/>
      `;
    }

    return `xmlns:x="urn:schemas-microsoft-com:office:excel"
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>${sanitizeCell(sheetTitle)}</x:Name>
          <x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
</head>
<body>
  <h2>Body &amp; Paint Management System - ${sanitizeCell(sheetTitle)}</h2>
  <p>Generated Date: ${Utils.formatIsoDate()}</p>
  ${summaryHtml}
  <table style="border-collapse: collapse; font-family: Arial, sans-serif; font-size: 11px;">
    <thead>
      <tr>${headerCols}</tr>
    </thead>
    <tbody>
      ${bodyRows}
    </tbody>
  </table>
</body>
</html>`;
  }

  /**
   * Generates Excel Blob for Production Report.
   * @private
   */
  function buildProductionExcel(data) {
    const headers = ['Job ID', 'License Plate', 'Customer Name', 'Car Model', 'Stage', 'Status', 'Priority', 'Rework Count', 'Duration (Hrs)'];
    const rows = (data.jobDetails || []).map(j => [
      j.jobId,
      j.policeNumber,
      j.customerName,
      j.carModel,
      j.stage,
      j.status,
      j.priority,
      j.reworkCount,
      j.durationHours
    ]);
    return buildExcelHtml('Production Report', headers, rows, data.summary);
  }

  /**
   * Generates Excel Blob for Vendor Report.
   * @private
   */
  function buildVendorExcel(data) {
    const headers = ['Vendor Code', 'Vendor Name', 'Type', 'Contact Person', 'Sublet Jobs', 'Total Cost ($)', 'Avg Turnaround (Hrs)', 'On-Time %'];
    const rows = (data.vendors || []).map(v => [
      v.vendorCode,
      v.vendorName,
      v.vendorType,
      v.contactPerson,
      v.subletJobsCount,
      v.totalEstimatedCost,
      v.avgTurnaroundHours,
      v.onTimeRatePct + '%'
    ]);
    return buildExcelHtml('Vendor Performance', headers, rows, data.summary);
  }

  /**
   * Generates Excel Blob for QC Report.
   * @private
   */
  function buildQcExcel(data) {
    const headers = ['Inspector ID', 'Total Inspections', 'Passed', 'Failed', 'Pass Rate (%)'];
    const rows = (data.inspectors || []).map(i => [
      i.inspectorId,
      i.totalInspections,
      i.passed,
      i.failed,
      i.passRatePct + '%'
    ]);
    return buildExcelHtml('QC Report', headers, rows, data.summary);
  }

  /**
   * Generates Excel Blob for given report type and dataset.
   * 
   * @param {string} reportType - 'PRODUCTION', 'VENDOR', 'QC', 'DAILY', 'MONTHLY', 'SUMMARY'
   * @param {Object} reportData - Report data object.
   * @param {string} [title] - Sheet title.
   * @returns {GoogleAppsScript.Base.Blob} Generated Excel Blob (.xls).
   */
  function generateExcelBlob(reportType, reportData, title) {
    const typeClean = String(reportType || 'PRODUCTION').toUpperCase();
    let xmlContent = '';

    if (typeClean === 'PRODUCTION') {
      xmlContent = buildProductionExcel(reportData || {});
    } else if (typeClean === 'VENDOR') {
      xmlContent = buildVendorExcel(reportData || {});
    } else if (typeClean === 'QC') {
      xmlContent = buildQcExcel(reportData || {});
    } else {
      xmlContent = buildProductionExcel(reportData || {});
    }

    const blob = Utilities.newBlob(xmlContent, 'application/vnd.ms-excel', `BPMS_${typeClean}_Report_${Utils.formatDateShort(new Date())}.xls`);
    return blob;
  }

  /**
   * Returns base64 encoded string of generated Excel Blob.
   * 
   * @param {string} reportType 
   * @param {Object} reportData 
   * @param {string} [title] 
   * @returns {string} Base64 string.
   */
  function generateExcelBase64(reportType, reportData, title) {
    const blob = generateExcelBlob(reportType, reportData, title);
    return Utilities.base64Encode(blob.getBytes());
  }

  return {
    generateExcelBlob: generateExcelBlob,
    generateExcelBase64: generateExcelBase64
  };
})();
