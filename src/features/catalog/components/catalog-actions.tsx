'use client';

import { Archive, Eye, EyeOff, Loader2, MoreHorizontal, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { CatalogKind, CatalogStatus } from '@/config/constants';
import { ApiError } from '@/lib/api/errors';
import { useDeleteCatalogItem, useSetCatalogStatus } from '../hooks';

interface Target {
  id: string;
  status: CatalogStatus;
  title: string;
}

type Pending = { type: 'status'; status: CatalogStatus } | { type: 'delete' } | null;

const STATUS_COPY: Record<CatalogStatus, { verb: string; done: string; description: string }> = {
  published: {
    verb: 'Publish',
    done: 'published',
    description: 'Students will see it in the app and can apply to its open intakes.',
  },
  draft: {
    verb: 'Unpublish',
    done: 'moved back to draft',
    description: 'It disappears from the app. Existing applications are not affected.',
  },
  archived: {
    verb: 'Archive',
    done: 'archived',
    description: 'It disappears from the app and is kept for records. You can restore it as a draft later.',
  },
};

/**
 * Publish / unpublish / archive / delete for one degree or program.
 * `variant="buttons"` shows the main action as a button (detail page); `"menu"` is a row menu.
 */
export function CatalogActions({
  kind,
  item,
  variant,
  onDeleted,
}: {
  kind: CatalogKind;
  item: Target;
  variant: 'buttons' | 'menu';
  onDeleted?: () => void;
}) {
  const [pending, setPending] = useState<Pending>(null);
  const setStatus = useSetCatalogStatus(kind);
  const remove = useDeleteCatalogItem(kind);
  const noun = kind === 'degree' ? 'degree' : 'program';
  const busy = setStatus.isPending || remove.isPending;

  const confirm = () => {
    if (!pending) return;
    if (pending.type === 'status') {
      setStatus.mutate(
        { id: item.id, status: pending.status },
        {
          onSuccess: () => {
            toast.success(`${item.title} ${STATUS_COPY[pending.status].done}`);
            setPending(null);
          },
          onError: (e) => toast.error(e instanceof ApiError ? e.message : 'Could not change the status'),
        },
      );
    } else {
      remove.mutate(item.id, {
        onSuccess: () => {
          toast.success(`${item.title} deleted`);
          setPending(null);
          onDeleted?.();
        },
        // 409 IN_USE: the backend explains why (applications or programs reference it).
        onError: (e) => toast.error(e instanceof ApiError ? e.message : 'Could not delete'),
      });
    }
  };

  const next: CatalogStatus[] =
    item.status === 'draft' ? ['published', 'archived'] : item.status === 'published' ? ['draft', 'archived'] : ['draft'];

  const label = (s: CatalogStatus) => (item.status === 'archived' && s === 'draft' ? 'Restore as draft' : STATUS_COPY[s].verb);
  const icon = (s: CatalogStatus) =>
    s === 'published' ? <Eye /> : s === 'archived' ? <Archive /> : item.status === 'archived' ? <RotateCcw /> : <EyeOff />;

  const dialog = (
    <ConfirmDialog
      open={pending !== null}
      onOpenChange={(open) => !open && setPending(null)}
      title={
        pending?.type === 'delete'
          ? `Delete this ${noun}?`
          : pending
            ? `${label(pending.status)} “${item.title}”?`
            : ''
      }
      description={
        pending?.type === 'delete'
          ? `This cannot be undone. A ${noun} with active applications cannot be deleted — archive it instead.`
          : pending
            ? STATUS_COPY[pending.status].description
            : undefined
      }
      confirmLabel={pending?.type === 'delete' ? 'Delete' : pending ? label(pending.status) : ''}
      destructive={pending?.type === 'delete'}
      pending={busy}
      onConfirm={confirm}
    />
  );

  if (variant === 'menu') {
    return (
      <>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Actions" onClick={(e) => e.stopPropagation()}>
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
            {next.map((s) => (
              <DropdownMenuItem key={s} onSelect={() => setPending({ type: 'status', status: s })}>
                {icon(s)} {label(s)}
              </DropdownMenuItem>
            ))}
            {item.status !== 'published' && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={() => setPending({ type: 'delete' })}>
                  <Trash2 /> Delete
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        {dialog}
      </>
    );
  }

  const [primary, ...rest] = next;
  return (
    <>
      {primary && (
        <Button variant={primary === 'published' ? 'default' : 'outline'} disabled={busy} onClick={() => setPending({ type: 'status', status: primary })}>
          {busy ? <Loader2 className="animate-spin" /> : icon(primary)} {label(primary)}
        </Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" aria-label="More actions" disabled={busy}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {rest.map((s) => (
            <DropdownMenuItem key={s} onSelect={() => setPending({ type: 'status', status: s })}>
              {icon(s)} {label(s)}
            </DropdownMenuItem>
          ))}
          {rest.length > 0 && <DropdownMenuSeparator />}
          <DropdownMenuItem variant="destructive" disabled={item.status === 'published'} onSelect={() => setPending({ type: 'delete' })}>
            <Trash2 /> Delete{item.status === 'published' ? ' (unpublish first)' : ''}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {dialog}
    </>
  );
}
