import { format, formatDistanceToNow } from 'date-fns';
import { enIN } from 'date-fns/locale';

type DateInput = string | Date | null | undefined;

function toDate(value: DateInput): Date | null {
  if (!value) return null;
  const date = typeof value === 'string' ? new Date(value) : value;
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value: DateInput, pattern = 'd MMM yyyy') {
  const date = toDate(value);
  return date ? format(date, pattern, { locale: enIN }) : '—';
}

export function formatDateTime(value: DateInput) {
  return formatDate(value, 'd MMM yyyy, h:mm a');
}

export function formatRelative(value: DateInput) {
  const date = toDate(value);
  return date ? formatDistanceToNow(date, { addSuffix: true, locale: enIN }) : '—';
}

/** The API stores money as integer paise. */
export function formatINR(paise: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(
    paise / 100,
  );
}

export function toPaise(rupees: number) {
  return Math.round(rupees * 100);
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat('en-IN').format(value);
}

export function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || '?'
  );
}

/** "marksheet_10" → "Marksheet 10" (fallback label for values without an entry in config/labels). */
export function humanize(value: string) {
  const text = value.replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}
