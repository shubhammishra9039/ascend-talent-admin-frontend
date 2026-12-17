'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { DOCUMENT_TYPES, type DocumentType } from '@/config/constants';
import { DOCUMENT_TYPE_LABELS, label } from '@/config/labels';

const schema = z.object({
  documentTypes: z.array(z.enum(DOCUMENT_TYPES)).min(1, 'Choose at least one document'),
  note: z.string().trim().min(3, 'Tell the student what to fix (at least 3 characters)').max(1000, 'Keep it under 1000 characters'),
});
type Values = z.infer<typeof schema>;

/** Asks the student for missing or corrected documents. The note is shown to the student. */
export function RequestDocumentsDialog({
  open,
  onOpenChange,
  pending,
  preselected,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pending?: boolean;
  /** e.g. documents that were rejected */
  preselected: DocumentType[];
  onSubmit: (values: Values) => void;
}) {
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { documentTypes: preselected, note: '' } });

  useEffect(() => {
    if (open) form.reset({ documentTypes: preselected, note: '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when the dialog opens
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-lg">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Request documents</DialogTitle>
              <DialogDescription>The student is notified and the application waits until they upload these.</DialogDescription>
            </DialogHeader>
            <FormField
              control={form.control}
              name="documentTypes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Documents needed</FormLabel>
                  <div className="grid grid-cols-2 gap-2">
                    {DOCUMENT_TYPES.map((type) => (
                      <label key={type} className="hover:bg-muted/50 flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm">
                        <Checkbox
                          checked={field.value.includes(type)}
                          onCheckedChange={(v) => field.onChange(v ? [...field.value, type] : field.value.filter((t) => t !== type))}
                        />
                        {label(DOCUMENT_TYPE_LABELS, type)}
                      </label>
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="note"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Message to the student</FormLabel>
                  <FormControl>
                    <Textarea rows={3} maxLength={1000} placeholder="e.g. Your 12th marksheet is not readable. Please upload a clear scan." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" disabled={pending} onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending}>
                {pending && <Loader2 className="animate-spin" />}
                Send request
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
