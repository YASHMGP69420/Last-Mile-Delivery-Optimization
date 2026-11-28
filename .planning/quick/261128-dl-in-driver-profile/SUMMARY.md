---
title: "Move Commercial License Number from Registration to Driver Handheld Profile"
status: complete
completed: 2026-11-28
---

# Summary: License Number Migration to Driver Handheld Profile

## Overview
Successfully removed commercial license number capture from public driver self-registration and introduced a dedicated, real-time "Commercial Driving Credentials" management card in the Driver Handheld Profile (`DriverProfilePage.tsx`).

## Key Changes
1. **Driver Model (`server/src/models/Driver.js`):**
   - Changed `licenseNumber` to `required: false` with default `null`.
   - Replaced simple unique index with a sparse partial index `{ licenseNumber: 1 }, { unique: true, partialFilterExpression: { licenseNumber: { $type: 'string' } } }`, allowing multiple newly registered drivers without licenses to coexist without duplicate key collisions.
2. **Registration Controller (`server/src/controllers/authController.js`):**
   - Removed `MISSING_LICENSE` error enforcement during driver registration.
   - Preserves duplicate checking if a license is provided, or sets `null` if omitted.
3. **Driver HUD Profile Update API (`server/src/controllers/driverHudController.js`, `server/src/routes/driverHudRoutes.js`):**
   - Added `PATCH /api/v1/driver-hud/profile` allowing authenticated drivers to update `licenseNumber`, `phone`, and `name` with conflict validation.
4. **Client Auth & Handheld UI (`client/src/pages/LoginPage.tsx`, `client/src/pages/driver/DriverProfilePage.tsx`):**
   - Removed license number input and validation from the driver registration form in `LoginPage.tsx`.
   - Added an interactive credentials management card in `DriverProfilePage.tsx` with license status badge ("Verified" vs "License Pending"), uppercase formatting, conflict handling, and real-time profile persistence.
   - Extended `DriverHudApi.updateProfile` in `client/src/api/client.ts` and `RegisterPayload` in `AuthContext.tsx`.

## Verification
- `npm --prefix server test -- tests/auth_otp_google.test.js tests/driver_hud.test.js`: 31/31 tests passed (including TC-OTP-2b and TC-HUD-PROF-2/3).
- `npm --prefix client test`: TypeScript type checking passed with 0 errors.
- `npm --prefix client run test:unit`: 40/40 test files passed, 209/209 tests passed.
- `npm --prefix client run build`: Production build succeeded in 1.4s.
