'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { MoreHorizontal } from 'lucide-react';
import Link from 'next/link';
import { StatusBadge } from '@/components/common/status-badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { formatDate, formatRelative, initials } from '@/lib/format';
import { CompletionBar } from './components/completion-bar';
import type { StudentListItem } from './types';

export const studentColumns: ColumnDef<StudentListItem, unknown>[] = [
    {
      id: 'student',
      header: 'Student',
      enableHiding: false,
      meta: { label: 'Student' },
      cell: ({ row }) => (
        <div className="flex min-w-48 items-center gap-3">
          <Avatar className="size-9">
            <AvatarFallback className="bg-secondary text-secondary-foreground text-xs font-medium">{initials(row.original.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            {/* A real link, so the row also opens by keyboard or in a new tab. */}
            <Link
              href={`/students/${row.original.id}`}
              onClick={(e) => e.stopPropagation()}
              className="hover:text-primary block truncate font-medium underline-offset-4 hover:underline"
            >
              {row.original.name}
            </Link>
            <p className="text-muted-foreground tabular text-xs">{row.original.studentCode}</p>
          </div>
        </div>
      ),
    },
    {
      id: 'contact',
      header: 'Contact',
      meta: { label: 'Contact' },
      cell: ({ row }) => (
        <div className="text-sm">
          <p className="tabular truncate">{row.original.phone ?? '—'}</p>
          <p className="text-muted-foreground max-w-56 truncate text-xs">{row.original.email ?? '—'}</p>
        </div>
      ),
    },
    {
      id: 'verificationStatus',
      header: 'Verification',
      meta: { label: 'Verification' },
      cell: ({ row }) => <StatusBadge status={row.original.verificationStatus} />,
    },
    {
      id: 'accountStatus',
      header: 'Account',
      meta: { label: 'Account' },
      cell: ({ row }) => <StatusBadge status={row.original.accountStatus} />,
    },
    {
      id: 'profileCompletion',
      header: 'Profile',
      meta: { label: 'Profile' },
      cell: ({ row }) => <CompletionBar value={row.original.profileCompletion} className="w-28" />,
    },
    {
      id: 'createdAt',
      header: 'Joined',
      meta: { label: 'Joined' },
      cell: ({ row }) => <span className="tabular whitespace-nowrap">{formatDate(row.original.createdAt)}</span>,
    },
    {
      id: 'lastLoginAt',
      header: 'Last login',
      meta: { label: 'Last login' },
      cell: ({ row }) => (
        <span className="text-muted-foreground whitespace-nowrap">
          {row.original.lastLoginAt ? formatRelative(row.original.lastLoginAt) : 'Never'}
        </span>
      ),
    },
    {
      id: 'actions',
      enableHiding: false,
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Actions">
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link href={`/students/${row.original.id}`}>View profile</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={`/students/${row.original.id}?tab=documents`}>Review documents</Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
];
