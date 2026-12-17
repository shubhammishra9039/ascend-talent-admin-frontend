'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';

/** Confirmation that needs a written reason or note (reject, block, approve). Max length follows the backend endpoint. */
export function ReasonDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  required = true,
  maxLength = 500,
  fieldLabel = 'Reason',
  destructive = true,
  pending,
  onSubmit,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmLabel: string;
  required?: boolean;
  maxLength?: number;
  fieldLabel?: string;
  destructive?: boolean;
  pending?: boolean;
  onSubmit: (reason: string) => void;
  /** Extra content shown above the text field. */
  children?: React.ReactNode;
}) {
  const schema = z.object({
    reason: required
      ? z.string().trim().min(3, 'Please write at least 3 characters').max(maxLength, `Keep it under ${maxLength} characters`)
      : z.string().trim().max(maxLength, `Keep it under ${maxLength} characters`),
  });
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { reason: '' } });

  useEffect(() => {
    if (open) form.reset({ reason: '' });
  }, [open, form]);

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit((v) => onSubmit(v.reason))} className="space-y-4">
            <DialogHeader>
              <DialogTitle>{title}</DialogTitle>
              {description && <DialogDescription>{description}</DialogDescription>}
            </DialogHeader>
            {children}
            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {fieldLabel}
                    {!required && <span className="text-muted-foreground font-normal"> (optional)</span>}
                  </FormLabel>
                  <FormControl>
                    <Textarea rows={4} maxLength={maxLength} autoFocus {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" disabled={pending} onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" variant={destructive ? 'destructive' : 'default'} disabled={pending}>
                {pending && <Loader2 className="animate-spin" />}
                {confirmLabel}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
