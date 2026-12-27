import type { LucideIcon } from 'lucide-react';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export function FormSection({
  title,
  description,
  icon: Icon,
  children,
  action,
}: {
  title: string;
  description?: string;
  icon?: LucideIcon;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="gap-0 border-b px-5 py-4 [.border-b]:pb-4">
        <div className={cn('flex gap-3', description ? 'items-start' : 'items-center')}>
          {Icon && (
            <div className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg">
              <Icon className="size-4.5" aria-hidden />
            </div>
          )}
          <div className="min-w-0 space-y-0.5">
            <CardTitle className="text-base leading-5">{title}</CardTitle>
            {description && <CardDescription>{description}</CardDescription>}
          </div>
        </div>
        {action && <CardAction className="self-center">{action}</CardAction>}
      </CardHeader>
      <CardContent className="space-y-5 p-5">{children}</CardContent>
    </Card>
  );
}

/** Placeholder inside a section whose list has no rows yet. */
export function FormEmpty({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-muted-foreground rounded-lg border border-dashed px-4 py-5 text-center text-sm">{children}</p>
  );
}

/** Main fields on the left, media and settings on the right; one column on smaller screens. */
export function FormColumns({ children, aside }: { children: React.ReactNode; aside: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="min-w-0 space-y-6">{children}</div>
      <aside className="grid grid-cols-1 items-start gap-6 md:grid-cols-2 xl:sticky xl:top-20 xl:grid-cols-1">
        {aside}
      </aside>
    </div>
  );
}
