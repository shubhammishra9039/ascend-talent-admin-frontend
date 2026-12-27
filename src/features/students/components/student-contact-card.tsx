import { Mail, Phone } from 'lucide-react';
import Link from 'next/link';
import { StatusBadge } from '@/components/common/status-badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { AdmissionStudent } from '@/features/admissions/types';
import { initials } from '@/lib/format';

/** Who an application or payment belongs to, with contact details and a link to the profile. */
export function StudentContactCard({ student: s }: { student: AdmissionStudent | null }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Student</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        {s ? (
          <>
            <div className="flex items-center gap-3">
              <Avatar className="size-10">
                <AvatarFallback className="bg-secondary text-secondary-foreground text-sm font-medium">
                  {initials(s.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <Link
                  href={`/students/${s.id}`}
                  className="hover:text-primary block truncate font-medium underline-offset-4 hover:underline"
                >
                  {s.name || s.studentCode}
                </Link>
                <p className="text-muted-foreground tabular text-xs">{s.studentCode}</p>
              </div>
              <StatusBadge status={s.verificationStatus} />
            </div>
            <p className="flex items-center gap-2.5 pt-2">
              <Phone className="text-muted-foreground size-4 shrink-0" aria-label="Phone" />
              <span className="tabular">{s.phone ?? '—'}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Mail className="text-muted-foreground size-4 shrink-0" aria-label="Email" />
              <span className="truncate">{s.email ?? '—'}</span>
            </p>
          </>
        ) : (
          <p className="text-muted-foreground">Student record not found.</p>
        )}
      </CardContent>
    </Card>
  );
}
