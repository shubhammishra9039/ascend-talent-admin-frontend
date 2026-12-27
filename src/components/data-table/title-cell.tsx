import { Star, type LucideIcon } from 'lucide-react';
import Link from 'next/link';

/** Main column of a catalogue table: icon, linked title and a line of details. */
export function TitleCell({
  icon: Icon,
  href,
  title,
  subtitle,
  featured,
}: {
  icon: LucideIcon;
  href: string;
  title: string;
  subtitle: string;
  featured?: boolean;
}) {
  return (
    <div className="flex max-w-96 min-w-60 items-center gap-3">
      <span
        className="bg-secondary text-secondary-foreground flex size-10 shrink-0 items-center justify-center rounded-lg"
        aria-hidden
      >
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 font-medium">
          {/* A real link, so the row also opens by keyboard or in a new tab. */}
          <Link
            href={href}
            onClick={(e) => e.stopPropagation()}
            className="hover:text-primary truncate underline-offset-4 hover:underline"
          >
            {title}
          </Link>
          {featured && <Star className="size-3.5 shrink-0 fill-amber-400 text-amber-400" aria-label="Featured" />}
        </p>
        <p className="text-muted-foreground truncate text-xs">{subtitle}</p>
      </div>
    </div>
  );
}
