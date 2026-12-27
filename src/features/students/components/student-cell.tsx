import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { initials } from '@/lib/format';

/** Student column of the admissions and payments tables. */
export function StudentCell({ student }: { student: { name: string; studentCode: string } | null }) {
  if (!student) return <span className="text-muted-foreground">—</span>;
  return (
    <div className="flex min-w-44 items-center gap-3">
      <Avatar className="size-9">
        <AvatarFallback className="bg-secondary text-secondary-foreground text-xs font-medium">
          {initials(student.name)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <p className="max-w-44 truncate font-medium">{student.name || '—'}</p>
        <p className="text-muted-foreground tabular text-xs">{student.studentCode}</p>
      </div>
    </div>
  );
}
