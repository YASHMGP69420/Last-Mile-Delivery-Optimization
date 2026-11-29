/**
 * Centralized Non-Technical Semantic Error Translation Utility
 *
 * Translates raw backend errors, validation codes, and network exceptions
 * into clear, actionable, user-friendly plain English.
 */

const ERROR_CODE_TRANSLATIONS: Record<string, string> = {
  // Driver & Dispatch Errors
  DRIVER_UNAVAILABLE:
    'The selected driver is currently on another active delivery run. Please wait for them to complete their current route or select another available driver.',
  DRIVER_IN_ACTIVE_TRANSIT:
    'This driver is currently in transit on an active route. Please choose a driver who is currently available or wait for their route to conclude.',
  NO_DRIVERS_AVAILABLE:
    'No available drivers were found for assignment. Please ensure drivers have completed their previous shifts or onboard a driver to the fleet.',
  MISSING_DRIVER:
    'Please select an available driver before proceeding with dispatch.',

  // Vehicle & Capacity Errors
  VEHICLE_UNAVAILABLE:
    'This vehicle is currently assigned to another active run or undergoing maintenance. Please select an available vehicle.',
  VEHICLE_IN_ACTIVE_TRANSIT:
    'This vehicle is currently out for delivery on an active route. Please choose an available vehicle from the fleet.',
  NO_VEHICLES_AVAILABLE:
    'No available fleet vehicles were found. Please verify vehicle availability or wait for active routes to return to the hub.',
  CAPACITY_EXCEEDED:
    'The total package weight exceeds this vehicle’s maximum load limit. Please assign a larger vehicle or move some consignments to another batch.',
  OVERLOAD_DETECTED:
    'The consignments exceed the vehicle load limit. Please reduce the batch payload or choose a larger cargo capacity.',

  // Batch & Optimization Errors
  NO_DELIVERIES_TO_OPTIMIZE:
    'There are no ready or pending delivery consignments in this batch to optimize. Please add eligible consignments to the batch first.',
  MISSING_BATCH_ID:
    'A valid operational batch must be selected before optimizing or dispatching.',
  BATCH_NOT_FOUND:
    'The requested dispatch batch could not be located. It may have been archived or removed.',
  BATCH_CLOSED:
    'This dispatch batch is already closed and cannot accept new consignments or route adjustments.',
  INVALID_ROUTE_STATUS:
    'This route has already been dispatched or completed and cannot be re-dispatched.',

  // Delivery & State Errors
  DELIVERY_TERMINAL:
    'This consignment has already reached a completed or cancelled state and cannot be reassigned.',
  CONCURRENCY_CONFLICT:
    'This vehicle or driver was just updated by another dispatcher. The view has been refreshed to show the latest status.',
  DUPLICATE_KEY_CONFLICT:
    'A record with this identifier already exists. Please choose a unique name or reference code.',

  // Phase 09 Telemetry, Resource & Validation Guards
  INVALID_ODOMETER_READING:
    "Odometer reading cannot be negative or less than the vehicle's last recorded reading.",
  INVALID_FUEL_LEVEL:
    'Fuel or battery charge reading is outside the valid capacity range for this vehicle.',
  VEHICLE_UNAVAILABLE_FOR_SHIFT:
    'This vehicle is currently under maintenance or retired and cannot be used to start a shift.',
  ACTIVE_OPERATION_CONFLICT:
    'This vehicle or driver has an active shift or route in progress and cannot be modified or reassigned right now.',
  BATCH_HAS_ACTIVE_ROUTES:
    'This batch has active dispatched or in-progress routes and cannot be closed or deleted.',
  DELIVERY_ALREADY_IN_BATCH:
    'One or more selected consignments are already assigned to another active batch.',
  DELIVERY_IN_ACTIVE_ROUTE:
    'One or more selected consignments are already assigned to an active DISPATCHED or IN_PROGRESS route.',
  INELIGIBLE_DELIVERY_STATUS:
    'One or more selected consignments are already completed, out for delivery, or cancelled and cannot be added to this batch.',
  LAST_ADMIN_PROTECTED:
    'Cannot demote, deactivate, or delete the last remaining active administrator account.',
  INVALID_MAINTENANCE_COST:
    'Maintenance cost must be a valid number of 0 or greater.',
  INVALID_SERVICE_DATE_RANGE:
    'Next scheduled service date cannot be earlier than the service date.',
  INVALID_POSTAL_CODE:
    'Enter a valid 6-digit postal code.',
  INVALID_WEIGHT:
    'Consignment weight must be greater than 0 kg.',
  INVALID_VOLUME:
    'Consignment volume cannot be negative.',
  INVALID_SERVICE_DURATION:
    'Service duration must be greater than 0 minutes.',
  INVALID_TIME_WINDOW:
    'Delivery time window start must be earlier than the end time (HH:MM).',

  // Authentication & OTP Errors
  SMS_OTP_UNCONFIGURED:
    'SMS OTP delivery is not configured on the server. Please verify via Email OTP.',
  EMAIL_OTP_UNCONFIGURED:
    'Email OTP delivery is not configured on the dispatch server. Please contact an administrator or verify via Google Sign-In.',
  OTP_DELIVERY_FAILED:
    'Unable to deliver the verification code to this address. Please verify your contact details and try again.',
  OTP_EXPIRED_OR_INVALID:
    'Verification code is invalid or has expired. Please request a new code.',
  INVALID_OTP_CODE:
    'Incorrect verification code. Please check your message or request a new code.',
  OTP_MAX_ATTEMPTS:
    'Too many incorrect attempts. Please request a new verification code.',
  OTP_RESEND_COOLDOWN:
    'Please wait a moment before requesting another verification code.',
  OTP_TARGET_MISMATCH:
    'Verification target does not match the registration details provided.',
  OTP_VERIFICATION_REQUIRED:
    'Please verify your contact details with the 6-digit code before registering.',
  EMAIL_EXISTS:
    'An account with this email address already exists. Please sign in or use another email.',
  PHONE_EXISTS:
    'An account with this phone number already exists. Please sign in or use another phone number.',
  ACCOUNT_NOT_FOUND:
    'No account found for this email or phone. Please create a driver account first.',
  USER_INACTIVE:
    'This user account is currently deactivated. Please contact an administrator.',
  INVALID_OTP_PURPOSE:
    'Invalid verification request purpose.',
  INVALID_OTP_FORMAT:
    'Please enter the 6-digit verification code.',
  MISSING_IDENTIFIER:
    'Please enter your email address or phone number.',
  INVALID_IDENTIFIER:
    'Invalid email address or phone number format.',
};

const DETAIL_PRESERVING_CODES = new Set([
  'DELIVERY_ALREADY_IN_BATCH',
  'DELIVERY_IN_ACTIVE_ROUTE',
  'BATCH_HAS_ACTIVE_ROUTES',
  'OTP_DELIVERY_FAILED',
]);

/**
 * Returns a human-friendly, non-technical explanation for any API or application error.
 */
export function getFriendlyErrorMessage(err: any, fallbackMessage = 'An unexpected issue occurred. Please try again.'): string {
  if (!err) return fallbackMessage;

  // 1. Check for backend error code & raw message
  const code =
    err.response?.data?.error?.code ||
    err.response?.data?.code ||
    err.code;

  const rawMsg: string =
    err.response?.data?.error?.message ||
    err.response?.data?.message ||
    err.message ||
    '';

  const lower = rawMsg.toLowerCase();
  const isCleanRawMsg = Boolean(
    rawMsg &&
    !lower.includes('status code') &&
    !lower.includes('axioserror') &&
    !lower.includes('objectid')
  );

  if (code && DETAIL_PRESERVING_CODES.has(code) && isCleanRawMsg) {
    return rawMsg;
  }

  if (code && ERROR_CODE_TRANSLATIONS[code]) {
    return ERROR_CODE_TRANSLATIONS[code];
  }

  // Pattern matching for known technical/backend phrasing
  if (lower.includes('assigneddriverid') || (lower.includes('resource with') && lower.includes('already exists'))) {
    return 'This driver is already assigned to a vehicle in the fleet. Please reassign the driver or choose another vehicle.';
  }
  if (lower.includes('another active route') || lower.includes('in transit on another')) {
    return 'The selected driver is currently assigned to another active delivery route. Please select another driver or wait for their route to complete.';
  }
  if (lower.includes('capacity') || lower.includes('exceeds weight')) {
    return 'The total consignment weight exceeds the assigned vehicle’s capacity limit. Please select a larger vehicle or remove some packages.';
  }
  if (lower.includes('batch has no deliveries') || lower.includes('no deliveries to optimize')) {
    return 'This batch has no pending consignments. Please add consignments to the batch before dispatching.';
  }
  if (lower.includes('already in status') || lower.includes('already dispatched')) {
    return 'This route has already been dispatched to the driver handheld and cannot be dispatched again.';
  }
  if (lower.includes('vehicle is currently in active transit')) {
    return 'This vehicle is currently out on a delivery run. Please select another available vehicle.';
  }
  if (lower.includes('driver is currently in active transit')) {
    return 'This driver is currently on an active route. Please select an available driver.';
  }
  if (lower.includes('cannot re-assign delivery in terminal status')) {
    return 'This delivery has already been marked as delivered or cancelled and cannot be reassigned.';
  }
  if (lower.includes('timeout') || lower.includes('econnaborted')) {
    return 'The server took too long to respond. The dispatch server may be waking up from sleep (e.g. Render spin-up). Please wait a moment and try again.';
  }
  if (lower.includes('network error') || lower.includes('failed to fetch')) {
    return 'Unable to communicate with the central dispatch server. The backend may be spinning up or temporarily unreachable. Please wait a moment and try again.';
  }

  // If the raw message is clean text (and NOT raw Axios status code text like "Request failed with status code 400")
  if (rawMsg && !lower.includes('status code') && !lower.includes('axioserror') && !lower.includes('objectid')) {
    return rawMsg;
  }

  return fallbackMessage;
}
