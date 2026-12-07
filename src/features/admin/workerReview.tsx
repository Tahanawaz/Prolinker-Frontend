import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Field, Textarea } from '@/components/ui/Field';
import { FormAlert } from '@/components/ui/FormAlert';
import { api } from '@/lib/api';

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
  const [note, setNote] = useState('');
  const reject = useMutation({
    mutationFn: () =>
      api.patch(`/admin/workers/${worker.id}/verification`, { status: 'rejected', note }),
    onSuccess: onDone,
  });
  return (
    <Modal title={`Reject ${worker.fullName}`} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          reject.mutate();
        }}
        className="space-y-4"
      >
        {reject.isError ? <FormAlert>{errorText(reject.error)}</FormAlert> : null}
        <Field
          id="rej-note"
          label="Reason (shown to the worker)"
          hint="Tell them what to fix. At least 5 characters."
          required
        >
          <Textarea
            id="rej-note"
            className="!min-h-24 !text-sm"
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
            }}
            minLength={5}
            maxLength={1000}
            required
          />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" type="submit" disabled={reject.isPending || note.trim().length < 5}>
            {reject.isPending ? 'Rejecting…' : 'Reject worker'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
