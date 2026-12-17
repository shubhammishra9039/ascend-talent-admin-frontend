'use client';

import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

/**
 * Amount in rupees for the admin; the form value is integer paise (what the API stores).
 * `undefined` = empty field.
 */
export function MoneyInput({
  value,
  onChange,
  className,
  ...props
}: Omit<React.ComponentProps<typeof Input>, 'value' | 'onChange' | 'type'> & {
  value: number | undefined | null;
  onChange: (paise: number | undefined) => void;
}) {
  return (
    <div className={cn('relative', className)}>
      <span className="text-muted-foreground pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm">₹</span>
      <Input
        {...props}
        type="number"
        inputMode="decimal"
        min={0}
        step="0.01"
        className="tabular pl-7"
        value={value === undefined || value === null ? '' : value / 100}
        onChange={(e) => {
          const raw = e.target.value;
          onChange(raw === '' ? undefined : Math.round(Number(raw) * 100));
        }}
      />
    </div>
  );
}
