'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';
import { cn } from '@/lib/utils';

const subscribe = () => () => {};

/**
 * Light/dark switch. The knob's position and icon come from the `dark` class on <html>, so
 * the first paint is right before React knows the theme; `mounted` only gates aria-checked.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const isDark = mounted && resolvedTheme === 'dark';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Dark mode"
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      className={cn(
        'bg-muted hover:bg-muted/70 focus-visible:ring-ring/50 relative inline-flex h-8 w-[60px] shrink-0 cursor-pointer items-center rounded-full border p-[3px] transition-colors outline-none focus-visible:ring-[3px]',
        className,
      )}
    >
      <Sun className="text-muted-foreground/60 absolute left-[9px] size-3.5" aria-hidden />
      <Moon className="text-muted-foreground/60 absolute right-[9px] size-3.5" aria-hidden />
      <span
        aria-hidden
        className="bg-background relative z-10 flex size-6 items-center justify-center rounded-full shadow-sm ring-1 ring-black/5 transition-transform duration-200 ease-out dark:translate-x-7 dark:ring-white/10"
      >
        <Sun className="size-3.5 text-amber-500 dark:hidden" />
        <Moon className="hidden size-3.5 text-sky-300 dark:block" />
      </span>
    </button>
  );
}
