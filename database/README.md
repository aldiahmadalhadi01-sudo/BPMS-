# BPMS Database Blueprint & Google Sheets Guide

## Overview
This directory contains the database blueprints, JSON schemas, and initialization scripts for setting up a Google Spreadsheet as the database engine for BPMS.

---

## 🛠️ Setup Instructions

1. Open a new Google Spreadsheet in Google Drive.
2. Go to **Extensions** > **Apps Script**.
3. Copy the contents of `database/initial-seed.js` into the script editor.
4. Run `initializeSpreadsheetDatabase()`.
5. Verify that `_sys_metadata` and `_sys_audit_logs` sheets are created with header styling and initial config values.
