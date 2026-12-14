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

export interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  role: 'customer' | 'worker';
  city: string;
  phone?: string;
}

export interface RegisterResult {
  userId: string;
  email: string;
  role: UserRole;
  /** True when the account must confirm its email before the first login. */
  requiresEmailConfirmation: boolean;
  session: AuthSession | null;
}

// ---- Bookings & dashboards ------------------------------------------------------
export const BOOKING_STATUSES = [
  'pending',
  'accepted',
  'rejected',
  'in_progress',
  'completed',
  'cancelled',
  'disputed',
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export type VerificationStatus = 'pending' | 'approved' | 'rejected';

export type StatusCounts = Partial<Record<BookingStatus, number>>;

export interface BookingParty {
  id: string;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  city: string | null;
}

export interface Booking {
  id: string;
  status: BookingStatus;
  description: string;
  address: string;
  city: string | null;
  scheduledAt: string;
  quotedAmount: number | null;
  finalAmount: number | null;
  category: { id: string; name: string; slug: string } | null;
  timeSlot?: string | null;
  customerConfirmedAt?: string | null;
  payment?: {
    amount: number;
    commission: number;
    workerAmount: number;
    method: string;
    status: string;
    paidAt: string | null;
  } | null;
  review?: { rating: number; comment: string | null } | null;
  customer: BookingParty | null;
  worker: BookingParty | null;
}

export interface CustomerDashboard {
  role: 'customer';
  bookingsByStatus: StatusCounts;
  totalBookings: number;
  recentBookings: Booking[];
  upcoming: Booking[];
  amountTotal: number;
  amountThisMonth: number;
}

export interface WorkerDashboard {
  role: 'worker';
  verificationStatus: VerificationStatus;
  profileComplete: boolean;
  isAvailable: boolean;
  tevtaCertified: boolean;
  avgRating: number;
  totalJobs: number;
  jobsByStatus: StatusCounts;
  recentJobs: Booking[];
  upcoming: Booking[];
  amountTotal: number;
  amountThisMonth: number;
}

export interface AdminDashboard {
  role: 'admin' | 'super_admin';
  stats: {
    usersByRole: Partial<Record<UserRole, number>>;
    activeUsers: number;
    workersByVerification: Partial<Record<VerificationStatus, number>>;
    bookingsByStatus: StatusCounts;
    revenue: { gross: number; commission: number; workerPayouts: number };
    emergencyFundBalance: number;
  };
}

export type Dashboard = CustomerDashboard | WorkerDashboard | AdminDashboard;

// ---- Workers, categories & uploads ------------------------------------------------
export interface Category {
  id: string;
  name: string;
  nameUr: string | null;
  slug: string;
  icon: string | null;
  sortOrder: number;
  isActive: boolean;
}

/** Safe public projection of a worker (no CNIC, no documents). */
export interface PublicWorker {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  city: string | null;
  skills: string[];
  experienceYears: number;
  hourlyRate: number | null;
  serviceArea: string | null;
  bio: string | null;
  isAvailable: boolean;
  tevtaCertified: boolean;
  avgRating: number;
  totalJobs: number;
  categoryIds: string[];
}

/** The signed-in worker's own profile (includes private fields). */
export interface WorkerProfile extends PublicWorker {
  email: string | null;
  phone: string | null;
  cnicNumber: string | null;
  hasCnicDocument: boolean;
  hasTevtaCertificate: boolean;
  verificationStatus: VerificationStatus;
  verificationNote: string | null;
  verifiedAt: string | null;
  profileComplete: boolean;
}

export interface DocumentUploadTarget {
  path: string;
  signedUrl: string;
  token: string;
  expiresInSeconds: number;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}
