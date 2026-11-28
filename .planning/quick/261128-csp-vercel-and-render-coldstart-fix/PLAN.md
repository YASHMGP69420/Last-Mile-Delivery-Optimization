---
title: "Fix Vercel Live CSP Violation, CORS Allowlist & Cloud Cold Start Connection Timeouts"
status: in-progress
created: 2026-11-28
---

# Fix Vercel Live CSP Violation, CORS Allowlist & Cloud Cold Start Connection Timeouts

## Objective
1. Allow `https://vercel.live` and its associated Pusher real-time feedback assets in Content Security Policy (Helmet & Vercel headers) so the Vercel Live toolbar/feedback scripts are not blocked.
2. Allow `*.vercel.app` and `*.onrender.com` dynamically in CORS configuration so cross-origin requests between Vercel frontend deployments and Render backend are never blocked by CORS.
3. Increase Axios client timeout from 15s to 45s to accommodate Render free tier cold-start wakeups (30-45s) and provide actionable semantic error messages instead of false "check your internet connection" errors during signup.
