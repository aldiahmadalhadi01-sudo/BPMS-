/**
 * Body & Paint Management System (BPMS) - PDF Service
 * 
 * Generates styled PDF document reports (Production, Vendor, QC, Daily, Monthly, Summary)
 * using HTML-to-PDF rendering via Google Apps Script HtmlService.
 * 
 * @module PdfService
 */

const PdfService = (function () {
  'use strict';

  /**
   * Constructs base HTML page wrap with executive CSS styling.
   * @private
   */
  function buildHtmlDocument(title, bodyContent) {
    const nowIso = Utils.formatIsoDate();
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${title}</title>
  <style>
    body {
      font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
      color: #1e293b;
      margin: 0;
      padding: 24px;
      background-color: #ffffff;
      font-size: 12px;
      line-height: 1.5;
    }
    .header {
      border-bottom: 2px solid #2563eb;
      padding-bottom: 12px;
      margin-bottom: 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .brand {
      font-size: 18px;
      font-weight: bold;
      color: #1e3a8a;
      letter-spacing: 0.5px;
    }
    .sub-brand {
      font-size: 11px;
      color: #64748b;
    }
    .report-title {
      font-size: 16px;
      font-weight: bold;
      color: #0f172a;
      margin-top: 10px;
      margin-bottom: 16px;
    }
    .kpi-container {
      display: table;
      width: 100%;
      margin-bottom: 20px;
    }
    .kpi-card {
      display: table-cell;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 10px 14px;
      text-align: center;
      width: 20%;
    }
    .kpi-val {
      font-size: 18px;
      font-weight: bold;
      color: #2563eb;
    }
    .kpi-lbl {
      font-size: 10px;
      text-transform: uppercase;
      color: #64748b;
      margin-top: 2px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 16px;
      font-size: 11px;
    }
    th {
      background-color: #f1f5f9;
      color: #334155;
      text-align: left;
      padding: 8px 10px;
      font-weight: 600;
      border-bottom: 2px solid #cbd5e1;
    }
    td {
      padding: 8px 10px;
      border-bottom: 1px solid #e2e8f0;
    }
    tr:nth-child(even) td {
      background-color: #f8fafc;
    }
    .badge {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 9px;
      font-weight: bold;
    }
    .badge-success { background: #dcfce7; color: #166534; }
    .badge-warning { background: #fef9c3; color: #854d0e; }
    .badge-danger  { background: #fee2e2; color: #991b1b; }
    .badge-info    { background: #e0f2fe; color: #075985; }
    .footer {
      margin-top: 30px;
      border-top: 1px solid #e2e8f0;
      padding-top: 10px;
      font-size: 9px;
      color: #94a3b8;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">BODY & PAINT MANAGEMENT SYSTEM</div>
      <div class="sub-brand">Operational Excellence & Quality Dashboard Report</div>
    </div>
    <div style="text-align: right; font-size: 10px; color: #64748b;">
      Generated: ${nowIso}
    </div>
  </div>

  <div class="report-title">${title}</div>

  ${bodyContent}

  <div class="footer">
    BPMS Standard Report Engine &bull; Auto-generated Confidential Document &bull; ${nowIso}
  </div>
</body>
</html>`;
  }

  /**
   * Generates PDF Blob for Production Report.
   * @private
   */
  function buildProductionPdfHtml(data) {
    const sum = data.summary || {};
    const kpis = `
      <div class="kpi-container">
        <div class="kpi-card"><div class="kpi-val">${sum.totalJobs || 0}</div><div class="kpi-lbl">Total Jobs</div></div>
        <div class="kpi-card"><div class="kpi-val">${sum.activeWip || 0}</div><div class="kpi-lbl">Active WIP</div></div>
        <div class="kpi-card"><div class="kpi-val">${sum.completedJobs || 0}</div><div class="kpi-lbl">Completed</div></div>
        <div class="kpi-card"><div class="kpi-val">${sum.completionRatePct || 0}%</div><div class="kpi-lbl">Completion Rate</div></div>
        <div class="kpi-card"><div class="kpi-val">${sum.avgCycleTimeHours || 0}h</div><div class="kpi-lbl">Avg Lead Time</div></div>
      </div>
    `;

    const rows = (data.jobDetails || []).map(j => `
      <tr>
        <td><strong>${j.jobId}</strong></td>
        <td>${j.policeNumber}</td>
        <td>${j.customerName}</td>
        <td>${j.carModel}</td>
        <td><span class="badge badge-info">${j.stage}</span></td>
        <td><span class="badge badge-success">${j.status}</span></td>
        <td>${j.durationHours} hrs</td>
      </tr>
    `).join('');

    const table = `
      <h3>Production Job Register (Sample View)</h3>
      <table>
        <thead>
          <tr>
            <th>Job ID</th>
            <th>License Plate</th>
            <th>Customer</th>
            <th>Vehicle</th>
            <th>Stage</th>
            <th>Status</th>
            <th>Lead Time</th>
          </tr>
        </thead>
        <tbody>${rows || '<tr><td colspan="7" style="text-align:center;">No records available</td></tr>'}</tbody>
      </table>
    `;

    return kpis + table;
  }

  /**
   * Generates PDF Blob for Vendor Report.
   * @private
   */
  function buildVendorPdfHtml(data) {
    const sum = data.summary || {};
    const kpis = `
      <div class="kpi-container">
        <div class="kpi-card"><div class="kpi-val">${sum.totalVendors || 0}</div><div class="kpi-lbl">Active Vendors</div></div>
        <div class="kpi-card"><div class="kpi-val">${sum.totalSubletJobs || 0}</div><div class="kpi-lbl">Sublet Jobs</div></div>
        <div class="kpi-card"><div class="kpi-val">$${sum.totalEstimatedCost || 0}</div><div class="kpi-lbl">Total Sublet Cost</div></div>
      </div>
    `;

    const rows = (data.vendors || []).map(v => `
      <tr>
        <td><strong>${v.vendorCode}</strong></td>
        <td>${v.vendorName}</td>
        <td><span class="badge badge-info">${v.vendorType}</span></td>
        <td>${v.subletJobsCount}</td>
        <td>$${v.totalEstimatedCost}</td>
        <td>${v.avgTurnaroundHours} h</td>
        <td><span class="badge badge-success">${v.onTimeRatePct}%</span></td>
      </tr>
    `).join('');

    const table = `
      <h3>Vendor Performance Summary</h3>
      <table>
        <thead>
          <tr>
            <th>Vendor Code</th>
            <th>Vendor Name</th>
            <th>Type</th>
            <th>Jobs</th>
            <th>Total Cost</th>
            <th>Avg Turnaround</th>
            <th>On-Time %</th>
          </tr>
        </thead>
        <tbody>${rows || '<tr><td colspan="7" style="text-align:center;">No vendor records</td></tr>'}</tbody>
      </table>
    `;

    return kpis + table;
  }

  /**
   * Generates PDF Blob for QC Report.
   * @private
   */
  function buildQcPdfHtml(data) {
    const sum = data.summary || {};
    const kpis = `
      <div class="kpi-container">
        <div class="kpi-card"><div class="kpi-val">${sum.totalInspections || 0}</div><div class="kpi-lbl">Inspections</div></div>
        <div class="kpi-card"><div class="kpi-val">${sum.passedCount || 0}</div><div class="kpi-lbl">Passed</div></div>
        <div class="kpi-card"><div class="kpi-val">${sum.failedCount || 0}</div><div class="kpi-lbl">Failed</div></div>
        <div class="kpi-card"><div class="kpi-val">${sum.passRatePct || 0}%</div><div class="kpi-lbl">Pass Rate</div></div>
      </div>
    `;

    const rows = (data.inspectors || []).map(i => `
      <tr>
        <td><strong>${i.inspectorId}</strong></td>
        <td>${i.totalInspections}</td>
        <td>${i.passed}</td>
        <td>${i.failed}</td>
        <td><span class="badge badge-success">${i.passRatePct}%</span></td>
      </tr>
    `).join('');

    const table = `
      <h3>Inspector Performance Matrix</h3>
      <table>
        <thead>
          <tr>
            <th>Inspector ID</th>
            <th>Total Inspections</th>
            <th>Passed</th>
            <th>Failed</th>
            <th>Pass Rate</th>
          </tr>
        </thead>
        <tbody>${rows || '<tr><td colspan="5" style="text-align:center;">No inspection records</td></tr>'}</tbody>
      </table>
    `;

    return kpis + table;
  }

  /**
   * Dispatches HTML generator and returns PDF Blob or Base64 string.
   * 
   * @param {string} reportType - 'PRODUCTION', 'VENDOR', 'QC', 'DAILY', 'MONTHLY', 'SUMMARY'
   * @param {Object} reportData - Report data structure.
   * @param {string} [title] - Custom document title.
   * @returns {GoogleAppsScript.Base.Blob} Generated PDF Blob.
   */
  function generatePdfBlob(reportType, reportData, title) {
    const typeClean = String(reportType || 'PRODUCTION').toUpperCase();
    const docTitle = title || `${typeClean} OPERATIONAL REPORT`;

    let bodyHtml = '';
    if (typeClean === 'PRODUCTION') {
      bodyHtml = buildProductionPdfHtml(reportData || {});
    } else if (typeClean === 'VENDOR') {
      bodyHtml = buildVendorPdfHtml(reportData || {});
    } else if (typeClean === 'QC') {
      bodyHtml = buildQcPdfHtml(reportData || {});
    } else {
      // Fallback summary view
      bodyHtml = buildProductionPdfHtml(reportData || {});
    }

    const fullHtml = buildHtmlDocument(docTitle, bodyHtml);
    const htmlOutput = HtmlService.createHtmlOutput(fullHtml);
    const blob = htmlOutput.getAs('application/pdf');
    blob.setName(`BPMS_${typeClean}_Report_${Utils.formatDateShort(new Date())}.pdf`);

    return blob;
  }

  /**
   * Returns base64 encoded string of generated PDF Blob for client-side download.
   * 
   * @param {string} reportType 
   * @param {Object} reportData 
   * @param {string} [title] 
   * @returns {string} Base64 string.
   */
  function generatePdfBase64(reportType, reportData, title) {
    const blob = generatePdfBlob(reportType, reportData, title);
    return Utilities.base64Encode(blob.getBytes());
  }

  return {
    generatePdfBlob: generatePdfBlob,
    generatePdfBase64: generatePdfBase64
  };
})();
