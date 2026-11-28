---
title: "Fix Vercel Live CSP Violation, CORS Allowlist & Cloud Cold Start Connection Timeouts"
status: complete
completed: 2026-11-28
---

# Summary: Vercel Live CSP, CORS Allowlist & Cloud Cold Start UX

## Overview
Resolved the Content Security Policy blocking of `https://vercel.live/_next-live/feedback/feedback.js`, fixed cross-origin communication between Vercel and Render deployments, increased client request timeouts for Render cold-starts, and updated connection error messaging.

## Key Changes
1. **Content Security Policy (`server/src/app.js`, `vercel.json`, `client/vercel.json`):**
   - Added `https://vercel.live` to `scriptSrc`, `frameSrc`, `styleSrc`, `imgSrc`, and `connectSrc`.
   - Added Pusher websocket & messaging endpoints (`https://*.pusher.com`, `wss://*.pusher.com`) and Vercel assets (`https://assets.vercel.com`, `https://vercel.com`) to `connectSrc`, `imgSrc`, and `fontSrc`.
2. **CORS Allowlist (`server/src/config/cors.js`):**
   - Added dynamic allowlisting for all `*.vercel.app` (production and preview branches) and `*.onrender.com` domains so cross-origin API calls from Vercel deployments are not blocked.
3. **Client Timeout & Cold Start UX (`client/src/api/client.ts`, `client/src/utils/errorUtils.ts`):**
   - Increased Axios timeout from 15s to 45s to allow Render free tier instances to complete cold sleep spin-up without aborting.
   - Refined connection and timeout error messages in `errorUtils.ts` to inform users when the backend is spinning up rather than falsely blaming their internet connection.

## Verification
- `npm --prefix server test -- tests/runtime_hardening.test.js tests/ops_bootstrap_smoke.test.js`: 20/20 passed.
- `npm --prefix client test`: 0 TypeScript errors.
- `npm --prefix client run build`: Built successfully in 1.08s.
