import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  BadgeCheck,
  CircleCheck,
  CircleDashed,
  FileText,
  MapPin,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { useFeedback } from '@/components/app/feedbackContext';
import { errorText, timeAgo } from '@/components/app/hooks';
import type { AdminWorker, Paginated } from '@/features/admin/types';
import { Avatar, EmptyState, PageHeader, Pagination, Panel, Skeleton } from '@/components/app/ui';
import { missingForApproval, useWorkerActions } from '@/features/admin/workerActions';
import { RejectModal } from '@/features/admin/workerReview';
import { api } from '@/lib/api';

const PAGE_SIZE = 6;

function Check({ ok, children }: { ok: boolean; children: string }) {
  const Icon = ok ? CircleCheck : CircleDashed;
  return (
    <li
      className={`flex items-center gap-1.5 text-xs ${ok ? 'text-emerald-700' : 'text-ink-muted'}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {children}
    </li>
  );
}

/** Document-first review queue: approve fast when complete, reject with a reason otherwise. */
export default function AdminVerificationPage() {
  const { toast } = useFeedback();
  const { approve, openDoc, refresh } = useWorkerActions();
  const [page, setPage] = useState(1);
  const [rejecting, setRejecting] = useState<AdminWorker | null>(null);

  const list = useQuery({
    queryKey: ['admin', 'workers', 'queue', page],
    queryFn: () =>
      api.get<Paginated<AdminWorker>>('/admin/workers', {
        params: { page, pageSize: PAGE_SIZE, verificationStatus: 'pending' },
      }),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <PageHeader
        title="Verification"
        subtitle={
          list.data
            ? `${list.data.total} application${list.data.total === 1 ? '' : 's'} waiting for review`
            : 'Review worker applications'
        }
      />
      {list.isPending ? (
        <div className="grid gap-3 lg:grid-cols-2">
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
        </div>
      ) : list.isError ? (
        <Panel>
          <EmptyState icon={ShieldCheck} title="Couldn't load the queue">
            {errorText(list.error)}
          </EmptyState>
        </Panel>
      ) : list.data.items.length === 0 ? (
        <Panel>
          <EmptyState icon={BadgeCheck} title="Queue is clear">
            Every worker application has been reviewed. New ones appear here automatically.
          </EmptyState>
        </Panel>
      ) : (
        <>
          <ul className="grid gap-3 lg:grid-cols-2">
            {list.data.items.map((w) => {
              const missing = missingForApproval(w);
              return (
                <li
                  key={w.id}
                  className="flex flex-col rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex items-start gap-3">
                    <Avatar name={w.fullName} src={w.avatarUrl} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{w.fullName}</p>
                      <p className="flex items-center gap-1 text-xs text-ink-muted">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        {w.city ?? '—'} · {w.experienceYears} yrs · applied {timeAgo(w.createdAt)}
                      </p>
                      <p className="truncate text-xs text-ink-muted">{w.email ?? w.phone ?? ''}</p>
                    </div>
                  </div>

                  {w.skills.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {w.skills.slice(0, 6).map((s) => (
                        <span
                          key={s}
                          className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-ink-soft"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  <ul className="mt-3 grid grid-cols-2 gap-1.5 rounded-lg bg-slate-50 p-2.5">
                    <Check ok={Boolean(w.cnicNumber)}>CNIC number</Check>
                    <Check ok={w.hasCnicDocument}>CNIC document</Check>
                    <Check ok={w.skills.length > 0}>Skills listed</Check>
                    <Check ok={w.hasTevtaCertificate}>TEVTA certificate (optional)</Check>
                  </ul>

                  <div className="mt-3 flex flex-wrap gap-3">
                    {(['cnic', 'tevta'] as const).map((t) => {
                      const has = t === 'cnic' ? w.hasCnicDocument : w.hasTevtaCertificate;
                      return (
                        <button
                          key={t}
                          type="button"
                          disabled={!has}
                          onClick={() => void openDoc(w, t)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
                        >
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" /> View{' '}
                          {t.toUpperCase()}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                    <p className="text-xs text-amber-700">
                      {missing.length ? `Missing: ${missing.join(', ')}` : ''}
                    </p>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setRejecting(w);
                        }}
                      >
                        <X className="h-4 w-4" aria-hidden="true" /> Reject
                      </Button>
                      <Button
                        size="sm"
                        disabled={approve.isPending || missing.length > 0}
                        title={
                          missing.length ? 'Complete the checklist before approving' : undefined
                        }
                        onClick={() => {
                          approve.mutate(w);
                        }}
                      >
                        <BadgeCheck className="h-4 w-4" aria-hidden="true" /> Approve
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <Pagination page={page} pageSize={PAGE_SIZE} total={list.data.total} onPage={setPage} />
        </>
      )}
      {rejecting ? (
        <RejectModal
          worker={rejecting}
          onClose={() => {
            setRejecting(null);
          }}
          onDone={() => {
            toast(`${rejecting.fullName} rejected`);
            setRejecting(null);
            void refresh();
          }}
        />
      ) : null}
    </>
  );
}
