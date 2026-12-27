import { Check, Circle } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Mirrors `passwordRules` in ../schemas, which stays the actual validation. */
const RULES: { label: string; test: (value: string) => boolean }[] = [
  { label: '8 or more characters', test: (v) => v.length >= 8 },
  { label: 'Uppercase letter', test: (v) => /[A-Z]/.test(v) },
  { label: 'Lowercase letter', test: (v) => /[a-z]/.test(v) },
  { label: 'Number', test: (v) => /\d/.test(v) },
];

/** Visual only: pair it with the PASSWORD_HINT text for screen readers. */
export function PasswordChecklist({ value }: { value: string }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-1" aria-hidden>
      {RULES.map(({ label, test }) => {
        const met = test(value);
        const Icon = met ? Check : Circle;
        return (
          <li
            key={label}
            className={cn('flex items-center gap-1.5 text-xs', met ? 'text-success' : 'text-muted-foreground')}
          >
            <Icon className={cn('size-3.5 shrink-0', !met && 'scale-60')} />
            {label}
          </li>
        );
      })}
    </ul>
  );
}
