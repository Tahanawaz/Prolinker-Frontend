import type {
  BookingStatus,
  Paginated,
  UserRole,
  VerificationStatus,
  WorkerProfile,
} from '@/types/api';

/** Admin API shapes (mirror of backend/shared; the backend is the source of truth). */
export type { Paginated };

export interface AdminStats {
  usersByRole: Partial<Record<UserRole, number>>;
  activeUsers: number;
  newUsersLast30Days: number;
  workersByVerification: Partial<Record<VerificationStatus, number>>;
  tevtaCertifiedWorkers: number;
  bookingsByStatus: Partial<Record<BookingStatus, number>>;
  revenue: {
    gross: number;
    commission: number;
    workerPayouts: number;
    emergencyFundContributions: number;
  };
  emergencyFundBalance: number;
  pendingFundRequests: number;
  openComplaints: number;
}

export interface AdminAnalytics {
  days: number;
  signups: { date: string; customers: number; workers: number }[];
  bookings: { date: string; total: number; completed: number }[];
  revenue: { date: string; gross: number; commission: number }[];
  workersByCategory: { categoryId: string; name: string; workers: number }[];
  topWorkers: {
    id: string;
    fullName: string;
    city: string | null;
    avgRating: number;
    totalJobs: number;
  }[];
  usersByCity: { city: string; users: number }[];
}

export interface AdminUser {
  avatarUrl: string | null;
  id: string;
  email: string | null;
  fullName: string;
  phone: string | null;
  role: UserRole;
  city: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface AdminUserDetail extends AdminUser {
  worker: WorkerProfile | null;
}

export interface AdminWorker {
  avatarUrl: string | null;
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  city: string | null;
  cnicNumber: string | null;
  skills: string[];
  experienceYears: number;
  verificationStatus: VerificationStatus;
  verificationNote: string | null;
  tevtaCertified: boolean;
  hasCnicDocument: boolean;
  hasTevtaCertificate: boolean;
  avgRating: number;
  totalJobs: number;
  createdAt: string;
}

export interface AdminCategory {
  id: string;
  name: string;
  nameUr: string | null;
  slug: string;
  icon: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface PlatformSettings {
  commissionRate: number;
  emergencyFundRate: number;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface SecurityOverview {
  failedAdminLogins24h: number;
  admins: {
    id: string;
    avatarUrl: string | null;
    fullName: string;
    email: string | null;
    role: UserRole;
    isActive: boolean;
    lastSignInAt: string | null;
  }[];
  events: {
    id: string;
    action: string;
    who: string | null;
    ip: string | null;
    createdAt: string;
  }[];
}
