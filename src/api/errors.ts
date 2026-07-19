/** Codes from backend/src/common/exceptions/error-codes.ts that this app
 *  handles explicitly. Anything else falls through to a generic message. */
export type ErrorCode =
  | 'NETWORK_ERROR'
  | 'UNKNOWN'
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'FORBIDDEN_NOT_OWNER'
  | 'NOT_FOUND'
  | 'PROVIDER_NOT_FOUND'
  | 'USERNAME_TAKEN'
  | 'USERNAME_ALREADY_SET'
  | 'USERNAME_RESERVED'
  | 'SLOT_UNAVAILABLE'
  | 'PAYMENTS_DISABLED'
  | 'PAYMENT_NOT_REQUIRED'
  | 'HOLD_EXPIRED'
  | 'INVALID_STATE_TRANSITION'
  | 'CANCEL_WINDOW_CLOSED'
  | 'OUTCOME_TOO_EARLY'
  | 'OUTCOME_WINDOW_CLOSED'
  | 'PHOTO_LIMIT_REACHED'
  | 'INVALID_FILE_TYPE'
  | 'FILE_TOO_LARGE'
  | 'EXCEPTION_IN_PAST'
  | 'WORKING_HOURS_OVERLAP'
  | 'DATE_OUT_OF_RANGE'
  | 'OTP_INVALID'
  | 'OTP_EXPIRED'
  | 'TOO_MANY_REQUESTS'
  | 'INTERNAL_SERVER_ERROR';

interface ApiErrorInit {
  /** `(string & {})` keeps autocomplete on known codes while still accepting
   *  a code the backend adds before this union catches up. */
  code: ErrorCode | (string & {});
  status: number;
  message: string;
  details?: string[];
}

export class ApiError extends Error {
  readonly code: ErrorCode | (string & {});
  readonly status: number;
  readonly details?: string[];

  constructor({ code, status, message, details }: ApiErrorInit) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}
