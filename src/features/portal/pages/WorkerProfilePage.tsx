import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FileCheck2, UserCog } from 'lucide-react';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import type { z } from 'zod';

import { Button } from '@/components/ui/Button';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { useFeedback } from '@/components/app/feedbackContext';
import { errorText } from '@/components/app/hooks';
import { EmptyState, PageHeader, Panel, Pill, Skeleton } from '@/components/app/ui';
import { workerFormSchema } from '@/features/forms/schemas';
import { api } from '@/lib/api';
import { applyServerErrors } from '@/lib/forms';
import { MAX_UPLOAD_BYTES, UPLOAD_CONTENT_TYPES } from '@/shared/enums';
import type { Category, DocumentUploadTarget, WorkerProfile } from '@/types/api';

type FormInput = z.input<typeof workerFormSchema>;
type FormValues = z.output<typeof workerFormSchema>;

/** Same limits the API and storage enforce. */
function fileError(file: File): string {
  if (!(UPLOAD_CONTENT_TYPES as readonly string[]).includes(file.type)) {
    return 'Use a JPG, PNG or PDF file';
  }
  return file.size > MAX_UPLOAD_BYTES ? 'File must be under 5 MB' : '';
}

/** Ask the API for a signed URL, then upload the file straight to storage. */
async function uploadDocument(type: 'cnic' | 'tevta', file: File): Promise<string> {
  const target = await api.post<DocumentUploadTarget>('/worker/documents/upload-url', {
    type,
    contentType: file.type,
  });
  const body = new FormData();
  body.append('cacheControl', '3600');
  body.append('', file);
  const res = await fetch(target.signedUrl, { method: 'PUT', body });
  if (!res.ok) throw new Error('Upload failed, please try again');
  return target.path;
}

function ProfileForm({ profile, categories }: { profile: WorkerProfile; categories: Category[] }) {
  const { toast } = useFeedback();
  const queryClient = useQueryClient();
  const [cnicFile, setCnicFile] = useState<File | null>(null);
  const [tevtaFile, setTevtaFile] = useState<File | null>(null);
  const [fileErrors, setFileErrors] = useState({ cnic: '', tevta: '' });
  const { register, handleSubmit, formState, control, setValue, setError } = useForm<
    FormInput,
    unknown,
    FormValues
  >({
    resolver: zodResolver(workerFormSchema),
    defaultValues: {
      categoryIds: profile.categoryIds,
      cnicNumber: profile.cnicNumber ?? '',
      skills: profile.skills.join(', '),
      experienceYears: profile.experienceYears,
      hourlyRate: profile.hourlyRate?.toString() ?? '',
      serviceArea: profile.serviceArea ?? '',
      bio: profile.bio ?? '',
    },
  });

  const picked = useWatch({ control, name: 'categoryIds' });

  const pickFile = (type: 'cnic' | 'tevta', file: File | null) => {
    const message = file ? fileError(file) : '';
    setFileErrors((current) => ({ ...current, [type]: message }));
    (type === 'cnic' ? setCnicFile : setTevtaFile)(message ? null : file);
  };

  const save = useMutation({
    mutationFn: async (v: FormValues) => {
      const body: Record<string, unknown> = { ...v };
      if (cnicFile) body.cnicDocumentPath = await uploadDocument('cnic', cnicFile);
      if (tevtaFile) body.tevtaCertificatePath = await uploadDocument('tevta', tevtaFile);
      return api.patch('/worker/profile', body);
    },
    onSuccess: async () => {
      setCnicFile(null);
      setTevtaFile(null);
      await queryClient.invalidateQueries({ queryKey: ['worker-profile'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast('Profile saved');
    },
    onError: (e) => {
      const placed = applyServerErrors(e, setError, [
        'categoryIds',
        'cnicNumber',
        'skills',
        'experienceYears',
        'hourlyRate',
        'serviceArea',
        'bio',
      ]);
      if (!placed) toast(errorText(e), 'error');
    },
  });

  const toggle = (id: string) => {
    const next = picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id];
    setValue('categoryIds', next, { shouldValidate: formState.isSubmitted });
  };

  return (
    <form
      className="grid gap-4"
      noValidate
      onSubmit={(e) => {
        void handleSubmit((v) => {
          if (!profile.hasCnicDocument && !cnicFile) {
            toast('Upload your CNIC document', 'error');
            return;
          }
          save.mutate(v);
        })(e);
      }}
    >
      <Panel title="Services" subtitle="Choose up to 8 categories you work in">
        {categories.length === 0 ? (
          <p className="text-[13px] text-ink-muted">
            No categories are available yet. Ask an admin to add some.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={picked.includes(c.id)}
                onClick={() => {
                  toggle(c.id);
                }}
                className={`rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors ${picked.includes(c.id) ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-slate-200 bg-white text-ink-soft hover:border-slate-300'}`}
              >
                {c.name}
              </button>
            ))}
          </div>
        )}
        {formState.errors.categoryIds ? (
          <p role="alert" className="mt-2 text-[13px] text-red-600">
            {formState.errors.categoryIds.message}
          </p>
        ) : null}
      </Panel>

      <Panel title="About you">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="wp-skills"
            label="Skills"
            hint="Separate with commas"
            error={formState.errors.skills?.message}
            required
            className="sm:col-span-2"
          >
            <Input id="wp-skills" {...register('skills')} />
          </Field>
          <Field
            id="wp-exp"
            label="Years of experience"
            error={formState.errors.experienceYears?.message}
            required
          >
            <Input
              id="wp-exp"
              type="number"
              min={0}
              max={60}
              {...register('experienceYears', { valueAsNumber: true })}
            />
          </Field>
          <Field
            id="wp-rate"
            label="Hourly rate (PKR)"
            hint="Optional"
            error={formState.errors.hourlyRate?.message}
          >
            <Input id="wp-rate" type="number" min={0} {...register('hourlyRate')} />
          </Field>
          <Field
            id="wp-area"
            label="Service area"
            error={formState.errors.serviceArea?.message}
            required
            className="sm:col-span-2"
          >
            <Input
              id="wp-area"
              placeholder="e.g. Gulberg, DHA, Johar Town"
              {...register('serviceArea')}
            />
          </Field>
          <Field
            id="wp-bio"
            label="Bio"
            hint="Optional, up to 1000 characters"
            error={formState.errors.bio?.message}
            className="sm:col-span-2"
          >
            <Textarea id="wp-bio" rows={4} maxLength={1000} {...register('bio')} />
          </Field>
        </div>
      </Panel>

      <Panel title="Verification documents" subtitle="Reviewed by our team. Files are private.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="wp-cnic"
            label="CNIC number"
            error={formState.errors.cnicNumber?.message}
            required
          >
            <Input id="wp-cnic" placeholder="35202-1234567-1" {...register('cnicNumber')} />
          </Field>
          <Field
            id="wp-cnic-file"
            label="CNIC photo / scan"
            hint={
              profile.hasCnicDocument
                ? 'Uploaded. Choose a file to replace it.'
                : 'JPG, PNG or PDF, max 5 MB'
            }
            error={fileErrors.cnic || undefined}
            required={!profile.hasCnicDocument}
          >
            <Input
              id="wp-cnic-file"
              type="file"
              accept={UPLOAD_CONTENT_TYPES.join(',')}
              onChange={(e) => {
                pickFile('cnic', e.target.files?.[0] ?? null);
              }}
            />
          </Field>
          <Field
            id="wp-tevta-file"
            label="TEVTA certificate"
            hint={
              profile.hasTevtaCertificate
                ? 'Uploaded. Choose a file to replace it.'
                : 'Optional, earns a TEVTA badge once verified'
            }
            error={fileErrors.tevta || undefined}
            className="sm:col-span-2"
          >
            <Input
              id="wp-tevta-file"
              type="file"
              accept={UPLOAD_CONTENT_TYPES.join(',')}
              onChange={(e) => {
                pickFile('tevta', e.target.files?.[0] ?? null);
              }}
            />
          </Field>
        </div>
      </Panel>

      <div>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? 'Saving…' : 'Save profile'}
        </Button>
      </div>
    </form>
  );
}

const STATUS_TONE = { pending: 'amber', approved: 'green', rejected: 'red' } as const;

export default function WorkerProfilePage() {
  const profile = useQuery({
    queryKey: ['worker-profile'],
    queryFn: () => api.get<WorkerProfile>('/worker/profile'),
  });
  const cats = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.get<Category[]>('/categories'),
    staleTime: 300_000,
  });

  return (
    <>
      <PageHeader
        title="My profile"
        subtitle="Complete this to get verified and start receiving jobs"
        actions={
          profile.data ? (
            <Pill tone={STATUS_TONE[profile.data.verificationStatus]}>
              {profile.data.verificationStatus}
            </Pill>
          ) : null
        }
      />
      {profile.data?.verificationStatus === 'rejected' && profile.data.verificationNote ? (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-[13px] text-rose-900">
          <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            <strong>Reviewer note:</strong> {profile.data.verificationNote}
          </span>
        </div>
      ) : null}
      {profile.isPending ? (
        <Skeleton className="h-64" />
      ) : profile.isError ? (
        <Panel>
          <EmptyState icon={UserCog} title="Couldn't load your profile">
            {errorText(profile.error)}
          </EmptyState>
        </Panel>
      ) : (
        <ProfileForm profile={profile.data} categories={cats.data ?? []} />
      )}
    </>
  );
}
