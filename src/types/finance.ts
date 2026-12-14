/** Money-related API shapes (mirror of the backend's responses). */

export interface Review {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}

export interface Pricing {
  commissionRate: number;
}

export interface EarningsTotal {
  jobs: number;
  gross: number;
  commission: number;
  net: number;
}

export interface Earnings {
  allTime: EarningsTotal;
  thisMonth: EarningsTotal;
}

export interface BonusRule {
  id: string;
  name: string;
  period: 'monthly' | 'yearly';
  minJobs: number;
  minRating: number;
  bonusAmount: number;
  isActive: boolean;
}

export interface Bonus {
  id: string;
  workerName: string | null;
  periodStart: string;
  periodEnd: string;
  jobsCompleted: number;
  amount: number;
  status: 'pending' | 'approved' | 'paid' | 'rejected';
}

export interface FundRequest {
  id: string;
  workerName: string | null;
  amount: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote: string | null;
  createdAt: string;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface WorkerBonuses {
  progress: (BonusRule & { jobsDone: number; rating: number; met: boolean })[];
  awarded: Page<Bonus>;
}

export interface WorkerFund {
  eligibility: {
    eligible: boolean;
    verified: boolean;
    completedJobs: number;
    requiredJobs: number;
  };
  requests: Page<FundRequest>;
}

export interface AdminFund {
  balance: number;
  requests: Page<FundRequest>;
}

export interface Dispute {
  id: string;
  description: string;
  status: 'open' | 'in_review' | 'resolved' | 'rejected';
  resolution: string | null;
  createdAt: string;
  amount: number | null;
  customerName: string | null;
  workerName: string | null;
}

export interface PaymentRecord {
  id: string;
  workerName: string | null;
  amount: number;
  commission: number;
  workerAmount: number;
  emergencyFund: number;
  method: string;
  paidAt: string | null;
}
