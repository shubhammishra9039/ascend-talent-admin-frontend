import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** Save bar that stays at the bottom of the screen, lined up with the form's cards. */
export function FormActions({
  status,
  cancelLabel,
  onCancel,
  submitLabel,
  submitDisabled,
  pending,
}: {
  status?: string;
  cancelLabel: string;
  onCancel: () => void;
  submitLabel: string;
  submitDisabled?: boolean;
  pending: boolean;
}) {
  return (
    <div className="bg-card sticky bottom-4 z-20 flex items-center justify-end gap-2 rounded-xl border px-4 py-3 shadow-lg sm:px-5">
      {status && <p className="text-muted-foreground mr-auto min-w-0 truncate text-sm">{status}</p>}
      <Button type="button" variant="outline" disabled={pending} onClick={onCancel}>
        {cancelLabel}
      </Button>
      <Button type="submit" disabled={pending || submitDisabled}>
        {pending && <Loader2 className="animate-spin" />}
        {submitLabel}
      </Button>
    </div>
  );
}
