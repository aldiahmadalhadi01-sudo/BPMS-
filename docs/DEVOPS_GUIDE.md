# BPMS DevOps & Deployment Guide

## Overview

BPMS is engineered for zero-maintenance serverless deployment using Vercel for the React frontend and Google Apps Script for the backend.

---

## ☁️ 1. Vercel Frontend Deployment

1. **Repository Link**: Connect your GitHub repository `bpms-v1` to Vercel.
2. **Build Configuration**:
   - Framework Preset: `Vite`
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Install Command: `npm install`
3. **Environment Variables**:
   - `VITE_APP_NAME`: `BPMS (Body & Paint Management System)`
   - `VITE_GAS_API_URL`: Google Apps Script Deployment URL

---

## ⚙️ 2. Google Apps Script Backend Deployment

1. **Install Clasp**:
   ```bash
   npm install -g @google/clasp
   ```
2. **Authorize Clasp**:
   ```bash
   clasp login
   ```
3. **Initialize App Script**:
   ```bash
   cd backend
   clasp create --type webapp --title "BPMS-Backend-API"
   ```
4. **Push Code**:
   ```bash
   clasp push
   ```
5. **Deploy as Web App**:
   - In Google Apps Script Editor:
     - Click **Deploy** > **New Deployment**
     - Select type: **Web App**
     - Execute as: **Me**
     - Who has access: **Anyone**
