'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { MoneyInput } from '@/components/forms/money-input';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { formatINR } from '@/lib/format';
import { cn } from '@/lib/utils';

/**
 * Full or partial refund. The maximum is what has not been refunded yet; the backend checks it again.
 * For gateway payments the money goes back through Stripe; for offline payments the refund is only recorded.
 */
export function RefundDialog({
  open,
  onOpenChange,
  refundable,
  manual,
  pending,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** paise */
  refundable: number;
  /** offline payment: nothing is sent to a gateway */
  manual: boolean;
  pending?: boolean;
  /** amount undefined = full refundable amount */
  onSubmit: (values: { amount?: number; reason: string }) => void;
}) {
  const schema = z
    .object({
      kind: z.enum(['full', 'partial']),
      amount: z.number().int().optional(),
      reason: z.string().trim().min(3, 'Please write at least 3 characters').max(500, 'Keep it under 500 characters'),
    })
    .superRefine((v, ctx) => {
      if (v.kind !== 'partial') return;
      if (!v.amount || v.amount < 1) ctx.addIssue({ code: 'custom', path: ['amount'], message: 'Enter the amount to refund' });
      else if (v.amount > refundable) ctx.addIssue({ code: 'custom', path: ['amount'], message: `At most ${formatINR(refundable)}` });
    });
  type Values = z.infer<typeof schema>;

  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { kind: 'full', amount: undefined, reason: '' } });
  const kind = useWatch({ control: form.control, name: 'kind' });
  const amount = useWatch({ control: form.control, name: 'amount' });
  const total = kind === 'full' ? refundable : (amount ?? 0);

  useEffect(() => {
    if (open) form.reset({ kind: 'full', amount: undefined, reason: '' });
  }, [open, form]);

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogContent>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((v) => onSubmit({ reason: v.reason, amount: v.kind === 'partial' ? v.amount : undefined }))}
            className="space-y-4"
          >
            <DialogHeader>
              <DialogTitle>Refund payment</DialogTitle>
              <DialogDescription>
                {manual
                  ? 'This was paid offline: the refund is recorded here, and you return the money yourself.'
                  : 'The money goes back to the student’s card or account through the payment gateway. This cannot be undone.'}
              </DialogDescription>
            </DialogHeader>

            <FormField
              control={form.control}
              name="kind"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Amount</FormLabel>
                  <div className="grid grid-cols-2 gap-2" role="radiogroup">
                    {(['full', 'partial'] as const).map((k) => (
                      <button
                        key={k}
                        type="button"
                        role="radio"
                        aria-checked={field.value === k}
                        onClick={() => field.onChange(k)}
                        className={cn(
                          'rounded-md border px-3 py-2 text-left text-sm transition-colors',
                          field.value === k ? 'border-primary bg-primary/5 ring-primary ring-1' : 'hover:bg-muted/50',
                        )}
                      >
                        <p className="font-medium">{k === 'full' ? 'Full refund' : 'Partial refund'}</p>
                        <p className="text-muted-foreground text-xs">{k === 'full' ? formatINR(refundable) : `Up to ${formatINR(refundable)}`}</p>
                      </button>
                    ))}
                  </div>
                </FormItem>
              )}
            />
            {kind === 'partial' && (
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Refund amount</FormLabel>
                    <FormControl>
                      <MoneyInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} autoFocus />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reason</FormLabel>
                  <FormControl>
                    <Textarea rows={3} maxLength={500} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" disabled={pending} onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={pending}>
                {pending && <Loader2 className="animate-spin" />}
                Refund {total > 0 ? formatINR(total) : ''}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
