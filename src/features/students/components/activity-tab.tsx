import { History } from 'lucide-react';
import { EmptyState } from '@/components/feedback/empty-state';
import { Card, CardContent } from '@/components/ui/card';
import { DOCUMENT_TYPE_LABELS, label } from '@/config/labels';
import { formatDateTime, humanize } from '@/lib/format';
import type { AuditEntry } from '../types';

function describe(entry: AuditEntry): string {
  const docType = typeof entry.after?.type === 'string' ? entry.after.type : null;
  const doc = docType ? label(DOCUMENT_TYPE_LABELS, docType) : 'Document';
  switch (entry.action) {
    case 'student.block':
      return 'Account blocked';
    case 'student.unblock':
      return 'Account unblocked';
    case 'document.verify':
      return `${doc} verified`;
    case 'document.reject':
      return `${doc} rejected`;
    case 'admission.assign':
      return entry.after?.assignedTo ? 'Reviewer assigned' : 'Reviewer removed';
    case 'admission.documents_required':
      return 'Documents requested';
    case 'admission.approved':
      return 'Application approved';
    case 'admission.rejected':
      return 'Application rejected';
    case 'admission.enrolled':
      return 'Student enrolled';
    case 'payment.link':
      return 'Payment link created';
    case 'payment.offline_approve':
      return 'Offline payment approved';
    case 'payment.offline_reject':
      return 'Offline payment rejected';
    case 'payment.refund':
      return 'Refund issued';
    default:
      return humanize(entry.action.replace(/\./g, ' '));
  }
}

/** Admin actions on this student, from the backend audit log (newest first). */
export function ActivityTab({ entries }: { entries: AuditEntry[] }) {
  if (!entries.length) {
    return (
      <Card className="py-0">
        <EmptyState
          icon={History}
          title="No admin activity yet"
          description="Actions taken by admins on this student will appear here."
        />
      </Card>
    );
  }

  return (
    <Card className="py-0">
      <CardContent className="p-5 sm:p-6">
        <ol className="relative space-y-5 border-l pl-6">
          {entries.map((entry) => (
            <li key={entry.id} className="relative">
              <span className="bg-primary ring-background absolute top-1.5 -left-[29px] size-2.5 rounded-full ring-4" aria-hidden />
              <p className="text-sm font-medium">{describe(entry)}</p>
              {entry.note && <p className="text-muted-foreground text-sm">“{entry.note}”</p>}
              <p className="text-muted-foreground text-xs">{formatDateTime(entry.createdAt)}</p>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
