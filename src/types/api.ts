/**
 * API contract used by the website.
 *
 * The frontend is deployed from its own repository, so it keeps its own copy
 * of the few API shapes it needs. The backend (backend/shared) is the source
 * of truth: when an endpoint's response changes there, update it here too.
 */

export const SUPPORTED_LANGUAGES = ['en', 'ur'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const USER_ROLES = ['customer', 'worker', 'admin', 'super_admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

/** Stable machine-readable error codes returned by the API. */
export const ERROR_CODES = {
  BAD_REQUEST: 'BAD_REQUEST',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  PAYLOAD_TOO_LARGE: 'PAYLOAD_TOO_LARGE',
  RATE_LIMITED: 'RATE_LIMITED',
  NOT_IMPLEMENTED: 'NOT_IMPLEMENTED',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

// ---- Response envelope: every response is { success, data, error } ---------
export interface ApiErrorBody {
  code: string;
  message: string;
  /** Field-level validation messages, keyed by dotted path. */
  details?: Record<string, string[]>;
  requestId?: string;
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
  error: null;
}

export interface ApiFailure {
  success: false;
  data: null;
  error: ApiErrorBody;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

// ---- Auth ---------------------------------------------------------------------
export interface CurrentUser {
  id: string;
  email: string | null;
  fullName: string;
  phone: string | null;
  role: UserRole;
  avatarUrl: string | null;
  city: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  /** Unix seconds. */
  expiresAt: number;
  tokenType: 'bearer';
}

export interface LoginResult {
  session: AuthSession;
  user: CurrentUser;
}
