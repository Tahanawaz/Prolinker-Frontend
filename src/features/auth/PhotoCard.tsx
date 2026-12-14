import { useMutation } from '@tanstack/react-query';
import { Camera, Trash2 } from 'lucide-react';
import { useRef } from 'react';

import { useFeedback } from '@/components/app/feedbackContext';
import { errorText } from '@/components/app/hooks';
import { Avatar, Panel } from '@/components/app/ui';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/features/auth/authContext';
import { api } from '@/lib/api';
import { MAX_UPLOAD_BYTES } from '@/shared/enums';

const SIZE = 512;
const SOURCE_TYPES = ['image/jpeg', 'image/png'];

/**
 * Centre-crop to a square JPEG in the browser: small upload, consistent shape,
 * and the original's hidden metadata (such as GPS location) is dropped.
 */
async function toSquareJpeg(file: File): Promise<Blob> {
  const image = await createImageBitmap(file).catch(() => {
    throw new Error('That file is not a readable image');
  });
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.min(SIZE, side);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Your browser cannot process images');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(
    image,
    (image.width - side) / 2,
    (image.height - side) / 2,
    side,
    side,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not prepare the photo'));
      },
      'image/jpeg',
      0.86,
    );
  });
}

async function uploadPhoto(file: File): Promise<void> {
  if (!SOURCE_TYPES.includes(file.type)) throw new Error('Choose a JPG or PNG image');
  if (file.size > MAX_UPLOAD_BYTES) throw new Error('Choose an image under 5 MB');
  const photo = await toSquareJpeg(file);
  const target = await api.post<{ path: string; signedUrl: string }>('/auth/avatar/upload-url');
  const body = new FormData();
  body.append('cacheControl', '31536000');
  body.append('', photo, 'avatar.jpg');
  const res = await fetch(target.signedUrl, { method: 'PUT', body });
  if (!res.ok) throw new Error('Upload failed, please try again');
  await api.put('/auth/avatar', { path: target.path });
}

export function PhotoCard() {
  const { user, refreshUser } = useAuth();
  const { toast } = useFeedback();
  const input = useRef<HTMLInputElement>(null);
  const change = useMutation({
    mutationFn: async (file: File | null) => {
      if (file) await uploadPhoto(file);
      else await api.delete('/auth/avatar');
      await refreshUser();
    },
    onSuccess: (_d, file) => {
      toast(file ? 'Photo updated' : 'Photo removed');
    },
    onError: (e) => {
      toast(e instanceof Error ? e.message : errorText(e), 'error');
    },
  });
  if (!user) return null;
  return (
    <Panel>
      <div className="flex flex-wrap items-center gap-5">
        <Avatar
          name={user.fullName}
          src={user.avatarUrl}
          className="h-24 w-24 !text-2xl ring-4 ring-brand-100"
        />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-ink">Profile photo</h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            A clear photo of your face builds trust. It is visible to other people on ProLinker.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              size="sm"
              disabled={change.isPending}
              onClick={() => {
                input.current?.click();
              }}
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              {change.isPending ? 'Saving…' : user.avatarUrl ? 'Change photo' : 'Upload photo'}
            </Button>
            {user.avatarUrl ? (
              <Button
                size="sm"
                variant="outline"
                disabled={change.isPending}
                onClick={() => {
                  change.mutate(null);
                }}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" /> Remove
              </Button>
            ) : null}
          </div>
          <input
            ref={input}
            type="file"
            accept={SOURCE_TYPES.join(',')}
            className="sr-only"
            aria-label="Choose a profile photo"
            tabIndex={-1}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) change.mutate(file);
            }}
          />
        </div>
      </div>
    </Panel>
  );
}
