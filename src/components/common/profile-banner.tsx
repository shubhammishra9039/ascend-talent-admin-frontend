import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { initials } from '@/lib/format';

/** Navy header of a person's card, with the same rising steps as the sign-in page. */
export function ProfileBanner({
  name,
  subtitle,
  as: Heading = 'h2',
}: {
  name: string;
  subtitle: React.ReactNode;
  as?: 'h1' | 'h2';
}) {
  return (
    <div className="relative isolate flex items-center gap-4 bg-[#0f2154] px-5 py-7 text-white sm:gap-5 sm:px-6 sm:py-8">
      <div className="absolute inset-y-0 right-0 -z-10 hidden w-72 items-end gap-1.5 md:flex" aria-hidden>
        <div className="h-1/4 flex-1 rounded-t-md bg-blue-400/15" />
        <div className="h-2/5 flex-1 rounded-t-md bg-blue-400/25" />
        <div className="h-3/5 flex-1 rounded-t-md bg-blue-400/40" />
        <div className="h-4/5 flex-1 rounded-t-md bg-blue-600" />
      </div>
      <Avatar className="size-16 rounded-xl sm:size-18">
        <AvatarFallback className="rounded-xl bg-white text-xl font-semibold text-[#0f2154]">
          {initials(name)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 md:pr-72">
        <Heading className="truncate text-xl font-semibold tracking-tight sm:text-2xl">{name}</Heading>
        <div className="mt-1 text-sm text-blue-200">{subtitle}</div>
      </div>
    </div>
  );
}
