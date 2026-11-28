---
title: "Move Commercial License Number from Registration to Driver Handheld Profile"
status: in-progress
created: 2026-11-28
---

# Move Commercial License Number from Registration to Driver Handheld Profile

## Objective
Remove the commercial driving license requirement from the driver registration screen and provide an update section within the driver handheld profile (`DriverProfilePage.tsx`) so drivers can view and update their license and credentials post-registration.

## Changes Required
1. **Server Model (`server/src/models/Driver.js`):**
   - Make `licenseNumber` optional (`required: false`, `default: null`).
   - Use partial unique index (`partialFilterExpression: { licenseNumber: { $type: 'string' } }`) so multiple drivers without license numbers can exist without duplicate key collisions.
2. **Server Auth Controller (`server/src/controllers/authController.js`):**
   - In `registerDriver`, remove `MISSING_LICENSE` error check.
   - If `licenseNumber` is provided, validate uniqueness; otherwise assign `null`.
3. **Server Driver HUD Controller & Routes (`server/src/controllers/driverHudController.js`, `server/src/routes/driverHudRoutes.js`):**
   - Add `PATCH /api/v1/driver-hud/profile` endpoint allowing authenticated drivers to update `licenseNumber`, `phone`, and `name` with uniqueness validation.
4. **Client API & Auth Context (`client/src/api/client.ts`, `client/src/context/AuthContext.tsx`):**
   - Make `licenseNumber` optional in `RegisterPayload`.
   - Add `DriverHudApi.updateProfile` client method.
5. **Client Registration Screen (`client/src/pages/LoginPage.tsx`):**
   - Remove `regLicense` input field and required validation from driver self-registration.
6. **Client Driver Handheld Profile (`client/src/pages/driver/DriverProfilePage.tsx`):**
   - Add dedicated "Commercial Driving Credentials" form card with license input, status badge, validation, and update action.
