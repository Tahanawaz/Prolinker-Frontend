import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api';

import { useFeedback } from '@/components/app/feedbackContext';
import { errorText } from '@/components/app/hooks';
import type { AdminWorker } from './types';

/** What a worker still needs before an admin can sensibly approve them. */
export function missingForApproval(w: AdminWorker): string[] {
  const missing: string[] = [];
  if (!w.cnicNumber) missing.push('CNIC number');
  if (!w.hasCnicDocument) missing.push('CNIC document');
  if (w.skills.length === 0) missing.push('Skills');
  return missing;
}

/** Approve / TEVTA / document-viewing actions shared by the Verification and Workers pages. */
export function useWorkerActions() {
  const queryClient = useQueryClient();
  const { toast } = useFeedback();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin'] });
  const onError = (e: unknown) => {
    toast(errorText(e), 'error');
  };
  const approve = useMutation({
    mutationFn: (w: AdminWorker) =>
      api.patch(`/admin/workers/${w.id}/verification`, { status: 'approved' }),
    onSuccess: async (_d, w) => {
      await refresh();
      toast(`${w.fullName} approved`);
    },
    onError,
  });
  const tevta = useMutation({
    mutationFn: (w: AdminWorker) =>
      api.patch(`/admin/workers/${w.id}/tevta`, { certified: !w.tevtaCertified }),
    onSuccess: async (_d, w) => {
      await refresh();
      toast(w.tevtaCertified ? 'TEVTA certification removed' : 'Marked as TEVTA certified');
    },
    onError,
  });
  const openDoc = async (w: AdminWorker, type: 'cnic' | 'tevta') => {
    try {
      const { url } = await api.get<{ url: string }>(`/admin/workers/${w.id}/documents/${type}`);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (e) {
      onError(e);
    }
  };
  return { approve, tevta, openDoc, refresh };
}
