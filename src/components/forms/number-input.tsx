'use client';

import { Input } from '@/components/ui/input';

/** Number field whose form value is `number | undefined` (empty input = undefined). */
export function NumberInput({
  value,
  onChange,
  ...props
}: Omit<React.ComponentProps<typeof Input>, 'value' | 'onChange' | 'type'> & {
  value: number | undefined | null;
  onChange: (value: number | undefined) => void;
}) {
  return (
    <Input
      {...props}
      type="number"
      inputMode="numeric"
      className="tabular"
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
    />
  );
}
