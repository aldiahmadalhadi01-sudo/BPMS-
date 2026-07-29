/**
 * Body & Paint Management System (BPMS) - Export Service
 * 
 * Unified export manager that coordinates generation of PDF, Excel (.xls), and CSV
 * report files. Formats tabular data, embeds headers, generates base64 download payloads,
 * and handles Drive storage / download URL creation.
 * 
 * @module ExportService
 */

const ExportService = (function () {
  'use strict';

  /**
   * Safe CSV field cell escaping helper per RFC 4180 standard.
   * @private
   */
  function escapeCsvCell(val) {
    if (val === null || val === undefined) return '""';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  /**
   * Converts an array of objects or matrix rows into a standard CSV string and Blob.
   * 
   * @param {Array<Object>} recordsArray - List of row objects.
   * @param {Array<string>} [headersArray] - Optional explicit list of header keys.
   * @param {string} [fileName] - Optional filename without extension.
   * @returns {Object} { csvContent: string, blob: GoogleAppsScript.Base.Blob, base64Data: string }
   */
  function exportToCsv(recordsArray, headersArray, fileName) {
    const name = fileName || `BPMS_Export_${Utils.formatDateShort(new Date())}`;
    if (!recordsArray || !Array.isArray(recordsArray) || recordsArray.length === 0) {
      const emptyCsv = 'No records available\n';
      const emptyBlob = Utilities.newBlob(emptyCsv, 'text/csv', `${name}.csv`);
      return {
        csvContent: emptyCsv,
        blob: emptyBlob,
        base64Data: Utilities.base64Encode(emptyBlob.getBytes())
      };
    }

    let headers = headersArray;
    if (!headers || !Array.isArray(headers) || headers.length === 0) {
      headers = Object.keys(recordsArray[0]);
    }

    const headerLine = headers.map(h => escapeCsvCell(h)).join(',');
    const dataLines = recordsArray.map(row => {
      return headers.map(h => escapeCsvCell(row[h])).join(',');
    });

    const fullCsv = [headerLine].concat(dataLines).join('\n');
    const blob = Utilities.newBlob(fullCsv, 'text/csv', `${name}.csv`);

    return {
      csvContent: fullCsv,
      blob: blob,
      base64Data: Utilities.base64Encode(blob.getBytes())
    };
  }

  /**
   * Main dispatch method to generate PDF, EXCEL, or CSV report export.
   * 
   * @param {Object} payload - { reportType, format, title, filters, customData }
   * @returns {Object} { fileName, mimeType, base64Data, generatedAt }
   */
  function exportReport(payload) {
    const errors = ReportValidator.validateExportPayload(payload);
    if (errors && errors.length > 0) {
      throw new Error(`Export payload validation failed: ${errors.map(e => e.message).join('; ')}`);
    }

    const reportType = String(payload.reportType).toUpperCase();
    const format = String(payload.format).toUpperCase();
    const title = payload.title || `${reportType} REPORT`;
    const filters = payload.filters || {};

    // 1. Compile report data if not provided
    let reportData = payload.customData;
    if (!reportData) {
      if (reportType === 'PRODUCTION') {
        reportData = ReportService.getProductionReport(filters);
      } else if (reportType === 'VENDOR') {
        reportData = ReportService.getVendorReport(filters);
      } else if (reportType === 'QC') {
        reportData = ReportService.getQcReport(filters);
      } else if (reportType === 'DAILY') {
        reportData = ReportService.getDailyReport(filters);
      } else if (reportType === 'MONTHLY') {
        reportData = ReportService.getMonthlyReport(filters);
      } else if (reportType === 'SUMMARY') {
        reportData = ReportService.getSummaryReport(filters);
      } else {
        reportData = ReportService.getProductionReport(filters);
      }
    }

    const fileDateStr = Utils.formatDateShort(new Date());

    // 2. Format export according to requested format
    if (format === 'PDF') {
      const blob = PdfService.generatePdfBlob(reportType, reportData, title);
      const base64 = Utilities.base64Encode(blob.getBytes());
      return {
        fileName: blob.getName(),
        mimeType: 'application/pdf',
        base64Data: base64,
        generatedAt: Utils.formatIsoDate()
      };

    } else if (format === 'EXCEL' || format === 'XLSX' || format === 'XLS') {
      const blob = ExcelService.generateExcelBlob(reportType, reportData, title);
      const base64 = Utilities.base64Encode(blob.getBytes());
      return {
        fileName: blob.getName(),
        mimeType: 'application/vnd.ms-excel',
        base64Data: base64,
        generatedAt: Utils.formatIsoDate()
      };

    } else if (format === 'CSV') {
      let records = [];
      if (reportType === 'PRODUCTION' && reportData.jobDetails) {
        records = reportData.jobDetails;
      } else if (reportType === 'VENDOR' && reportData.vendors) {
        records = reportData.vendors;
      } else if (reportType === 'QC' && reportData.inspectors) {
        records = reportData.inspectors;
      } else if (reportType === 'DAILY' && reportData.registeredJobs) {
        records = reportData.registeredJobs;
      } else if (reportType === 'MONTHLY' && reportData.jobsSummary) {
        records = reportData.jobsSummary;
      } else {
        records = reportData.jobDetails || reportData.vendors || reportData.inspectors || [];
      }

      const csvResult = exportToCsv(records, null, `BPMS_${reportType}_Report_${fileDateStr}`);
      return {
        fileName: csvResult.blob.getName(),
        mimeType: 'text/csv',
        base64Data: csvResult.base64Data,
        generatedAt: Utils.formatIsoDate()
      };

    } else {
      throw new Error(`Unsupported export format '${format}'. Allowed formats: PDF, EXCEL, CSV`);
    }
  }

  return {
    exportToCsv: exportToCsv,
    exportReport: exportReport
  };
})();
