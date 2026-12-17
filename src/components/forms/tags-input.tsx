'use client';

import { X } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

/** List of short strings: type and press Enter (or comma) to add; click × to remove. Duplicates are ignored. */
export function TagsInput({
  value,
  onChange,
  placeholder,
  maxLength = 100,
  maxItems = 50,
  id,
}: {
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  maxLength?: number;
  maxItems?: number;
  id?: string;
}) {
  const [draft, setDraft] = useState('');

  const add = () => {
    const item = draft.trim();
    if (!item || value.length >= maxItems) return;
    if (!value.some((v) => v.toLowerCase() === item.toLowerCase())) onChange([...value, item]);
    setDraft('');
  };

  return (
    <div className="space-y-2">
      <Input
        id={id}
        value={draft}
        maxLength={maxLength}
        placeholder={placeholder ?? 'Type and press Enter'}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={add}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            add();
          } else if (e.key === 'Backspace' && !draft && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
      />
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((item) => (
            <Badge key={item} variant="secondary" className="gap-1 pr-1">
              {item}
              <button
                type="button"
                className="hover:bg-muted-foreground/20 rounded-sm"
                aria-label={`Remove ${item}`}
                onClick={() => onChange(value.filter((v) => v !== item))}
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
