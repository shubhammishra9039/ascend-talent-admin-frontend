import Image from 'next/image';
import logoFull from '@/assest/logo-full.png';
import logoMark from '@/assest/logo-mark.png';
import { cn } from '@/lib/utils';

/** The "A" symbol alone, for small spaces. Decorative: always shown next to the brand name. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <Image
      src={logoMark}
      alt=""
      sizes="64px"
      className={cn('size-8 shrink-0 rounded-lg bg-white shadow-sm ring-1 ring-black/10', className)}
    />
  );
}

/** Full logo with name and tagline. The artwork has navy text, so it keeps a white plate on dark surfaces. */
export function BrandLogo({ className }: { className?: string }) {
  return (
    <div className={cn('w-56 rounded-xl bg-white px-4 py-3', className)}>
      <Image src={logoFull} alt="Ascend Talent" sizes="224px" loading="eager" className="h-auto w-full" />
    </div>
  );
}
