import { Pill } from '@/components/app/ui';
import type { BookingStatus } from '@/types/api';

const TONE = {
  pending: 'amber',
  accepted: 'blue',
  in_progress: 'violet',
  completed: 'green',
  rejected: 'red',
  cancelled: 'slate',
  disputed: 'red',
} as const;

export function BookingStatusPill({ status }: { status: BookingStatus }) {
  return <Pill tone={TONE[status]}>{status.replace('_', ' ')}</Pill>;
}
