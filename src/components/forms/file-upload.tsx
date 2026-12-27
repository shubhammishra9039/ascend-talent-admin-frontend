'use client';

import { FileText, Loader2, Upload, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { UPLOAD_RULES, type UploadPurpose } from '@/config/constants';
import { filesApi, useFileUrl } from '@/features/files/api';
import { errorText } from '@/lib/api/errors';
import { cn } from '@/lib/utils';

/**
 * Uploads one file and gives back its id. Shows the current file (image preview or file name)
 * with Replace / Remove. `value` is the file id; `previewUrl` is a signed URL for the existing file.
 */
export function FileUpload({
  purpose,
  value,
  onChange,
  previewUrl,
  label,
}: {
  purpose: UploadPurpose;
  value: string | null;
  onChange: (fileId: string | null) => void;
  previewUrl?: string | null;
  label: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [local, setLocal] = useState<{ id: string; name: string; url: string | null } | null>(null);
  const rules = UPLOAD_RULES[purpose];
  const isImage = rules.mimeTypes.every((m) => m.startsWith('image/'));

  const pick = async (file: File) => {
    setProgress(0);
    try {
      const info = await filesApi.upload(file, purpose, setProgress);
      setLocal({ id: info.id, name: info.fileName, url: isImage ? URL.createObjectURL(file) : null });
      onChange(info.id);
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setProgress(null);
      if (input.current) input.current.value = '';
    }
  };

  // Without a preview URL from the parent (e.g. lesson files), look the file up to show its name and a link.
  const lookup = useFileUrl(value && local?.id !== value && previewUrl === undefined ? value : null);
  const current = value
    ? local?.id === value
      ? local
      : { id: value, name: lookup.data?.file.fileName ?? 'Current file', url: previewUrl ?? lookup.data?.url ?? null }
    : null;

  return (
    <div className="space-y-2">
      <input
        ref={input}
        type="file"
        accept={rules.mimeTypes.join(',')}
        className="sr-only"
        aria-label={label}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void pick(file);
        }}
      />
      {current ? (
        <div className="bg-muted/40 overflow-hidden rounded-lg border">
          {isImage && current.url && (
            // eslint-disable-next-line @next/next/no-img-element -- local preview / short-lived signed URL
            <img src={current.url} alt="" className="aspect-video w-full border-b object-cover" />
          )}
          <div className="flex items-center gap-2 p-2">
            {!(isImage && current.url) && (
              <div className="bg-secondary flex size-9 shrink-0 items-center justify-center rounded-md">
                <FileText className="text-muted-foreground size-4" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">{current.name}</p>
              {!isImage && current.url && (
                <a
                  href={current.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary text-xs hover:underline"
                >
                  Open
                </a>
              )}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={progress !== null}
              onClick={() => input.current?.click()}
            >
              Replace
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Remove ${label}`}
              onClick={() => onChange(null)}
            >
              <X />
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={progress !== null}
          onClick={() => input.current?.click()}
          className={cn(
            'hover:border-primary/50 hover:bg-muted/40 focus-visible:ring-ring/50 flex w-full cursor-pointer flex-col items-center gap-1 rounded-lg border border-dashed px-4 py-6 text-sm transition-colors outline-none focus-visible:ring-[3px]',
            progress !== null && 'opacity-70',
          )}
        >
          {progress !== null ? (
            <Loader2 className="text-primary size-5 animate-spin" />
          ) : (
            <Upload className="text-muted-foreground size-5" />
          )}
          <span className="mt-1 font-medium">
            {progress !== null ? `Uploading… ${progress}%` : `Upload ${label.toLowerCase()}`}
          </span>
          <span className="text-muted-foreground text-xs">
            {rules.mimeTypes.map((m) => m.split('/')[1]?.toUpperCase()).join(', ')} · up to{' '}
            {rules.maxSize / 1024 / 1024} MB
          </span>
        </button>
      )}
    </div>
  );
}
