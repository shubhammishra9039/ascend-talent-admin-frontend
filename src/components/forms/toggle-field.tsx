'use client';

import type { Control, FieldPath, FieldValues } from 'react-hook-form';
import { Checkbox } from '@/components/ui/checkbox';
import { FormControl, FormDescription, FormField, FormItem, FormLabel } from '@/components/ui/form';

/** Yes/no option as a box: the label is stretched over it, so clicking anywhere toggles it. */
export function ToggleField<T extends FieldValues>({
  control,
  name,
  label,
  description,
}: {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  description?: string;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="hover:bg-muted/50 has-data-[state=checked]:border-primary/40 has-data-[state=checked]:bg-primary/5 relative flex items-start gap-3 rounded-lg border p-3 transition-colors">
          <FormControl>
            <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(Boolean(v))} />
          </FormControl>
          <div className="min-w-0 space-y-1">
            <FormLabel className="cursor-pointer leading-4 before:absolute before:inset-0">{label}</FormLabel>
            {description && <FormDescription className="text-xs">{description}</FormDescription>}
          </div>
        </FormItem>
      )}
    />
  );
}
