import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { Button } from '@/components/ui/Button';
import { Field, Textarea } from '@/components/ui/Field';
import { FormAlert } from '@/components/ui/FormAlert';
import { rejectFormSchema } from '@/features/forms/schemas';
import { api } from '@/lib/api';
import { applyServerErrors } from '@/lib/forms';

import { errorText } from '@/components/app/hooks';
import type { AdminWorker } from './types';
import { Modal } from '@/components/app/ui';

export function RejectModal({
  worker,
  onClose,
  onDone,
}: {
  worker: AdminWorker;
  onClose: () => void;
  onDone: () => void;
}) {
  const { register, handleSubmit, setError, formState } = useForm<z.infer<typeof rejectFormSchema>>(
    { resolver: zodResolver(rejectFormSchema), defaultValues: { note: '' } },
  );
  const reject = useMutation({
    mutationFn: ({ note }: z.infer<typeof rejectFormSchema>) =>
      api.patch(`/admin/workers/${worker.id}/verification`, { status: 'rejected', note }),
    onSuccess: onDone,
    onError: (e) => {
      applyServerErrors(e, setError, ['note']);
    },
  });
  return (
    <Modal title={`Reject ${worker.fullName}`} onClose={onClose}>
      <form
        noValidate
        onSubmit={(e) => {
          void handleSubmit((v) => {
            reject.mutate(v);
          })(e);
        }}
        className="space-y-4"
      >
        {reject.isError ? <FormAlert>{errorText(reject.error)}</FormAlert> : null}
        <Field
          id="rej-note"
          label="Reason (shown to the worker)"
          hint="Tell them what to fix. At least 5 characters."
          error={formState.errors.note?.message}
          required
        >
          <Textarea
            id="rej-note"
            className="!min-h-24 !text-sm"
            maxLength={1000}
            {...register('note')}
          />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" type="submit" disabled={reject.isPending}>
            {reject.isPending ? 'Rejecting…' : 'Reject worker'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
