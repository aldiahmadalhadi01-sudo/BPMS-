# BPMS Google Apps Script Serverless Backend

## Directory Layout

```
backend/
├── appscript/
│   ├── Code.gs             # Main Web App entry point (doGet, doPost)
│   └── appsscript.json     # Apps Script project manifest
├── services/
│   ├── SheetService.gs     # Spreadsheet CRUD helper wrapper
│   ├── CacheService.gs     # Low-latency RAM cache wrapper
│   ├── LockService.gs      # Write-lock concurrency guard
│   └── ResponseService.gs  # Standardized JSON response envelope generator
├── helpers/
│   ├── Utils.gs            # UUID generator, date formatting
│   └── Validator.gs        # Schema runtime validation helpers
├── middleware/
│   ├── AuthMiddleware.gs   # API token validation middleware
│   └── ErrorHandler.gs     # Global exception catching wrapper
└── config/
    └── Config.gs           # Environment settings & property getters
```

## Setup & Deployment

1. Install Clasp CLI: `npm install -g @google/clasp`
2. Login: `clasp login`
3. Push to GAS: `clasp push`
4. Deploy as Web App with Access set to "Anyone".
