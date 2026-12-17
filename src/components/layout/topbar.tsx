'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Fragment } from 'react';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { findNavMatch } from '@/config/nav';
import { NotificationBell } from '@/features/notifications/components/notification-bell';
import { ThemeToggle } from './theme-toggle';

interface Crumb {
  label: string;
  href?: string;
}

/** Group / Section / Details, built from the sidebar config so it never drifts from it. */
function useCrumbs(): Crumb[] {
  const pathname = usePathname();
  if (pathname === '/account' || pathname.startsWith('/account/')) return [{ label: 'My account' }];
  const match = findNavMatch(pathname);
  if (!match) return [];
  const { group, item, rest } = match;
  if (item.href === '/') return [{ label: item.label }];
  const crumbs: Crumb[] = [{ label: group }, { label: item.label, href: item.href }];
  if (rest.length) crumbs.push({ label: rest[0] === 'new' ? 'New' : 'Details' });
  return crumbs;
}

export function Topbar() {
  const crumbs = useCrumbs();
  const last = crumbs.length - 1;

  return (
    <header className="bg-background/80 supports-backdrop-filter:bg-background/65 sticky top-0 z-20 flex h-14 shrink-0 items-center gap-3 border-b px-3 backdrop-blur-md md:px-5">
      <SidebarTrigger className="text-muted-foreground hover:text-foreground -ml-1" />
      <Separator orientation="vertical" className="data-[orientation=vertical]:h-5" />

      <Breadcrumb className="min-w-0 flex-1">
        <BreadcrumbList className="flex-nowrap">
          {crumbs.map((crumb, i) => (
            <Fragment key={`${i}-${crumb.label}`}>
              {i > 0 && <BreadcrumbSeparator className={i < last ? 'hidden md:block' : undefined} />}
              <BreadcrumbItem className={i < last ? 'hidden md:inline-flex' : 'min-w-0'}>
                {i === last ? (
                  <BreadcrumbPage className="truncate font-medium">{crumb.label}</BreadcrumbPage>
                ) : crumb.href ? (
                  <BreadcrumbLink asChild>
                    <Link href={crumb.href}>{crumb.label}</Link>
                  </BreadcrumbLink>
                ) : (
                  <span>{crumb.label}</span>
                )}
              </BreadcrumbItem>
            </Fragment>
          ))}
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex items-center gap-2">
        <ThemeToggle />
        <NotificationBell />
      </div>
    </header>
  );
}
