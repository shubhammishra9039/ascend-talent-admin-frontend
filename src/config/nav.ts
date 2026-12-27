import { Bell, BookOpen, FileStack, GraduationCap, LayoutDashboard, MonitorPlay, Users, Wallet, type LucideIcon } from 'lucide-react';
import type { Permission } from '@/lib/permissions';

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  permission?: Permission;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/**
 * Sidebar. Only modules whose backend API exists are listed; later phases add
 * jobs, reports, CMS and settings here.
 */
export const NAV: NavGroup[] = [
  { label: 'Overview', items: [{ label: 'Dashboard', href: '/', icon: LayoutDashboard }] },
  {
    label: 'People',
    items: [
      { label: 'Students', href: '/students', icon: Users, permission: 'student:read' },
      { label: 'Admissions', href: '/admissions', icon: FileStack, permission: 'admission:read' },
    ],
  },
  {
    label: 'Catalog',
    items: [
      { label: 'Degrees', href: '/degrees', icon: GraduationCap, permission: 'catalog:manage' },
      { label: 'Programs', href: '/programs', icon: BookOpen, permission: 'catalog:manage' },
      { label: 'Courses', href: '/courses', icon: MonitorPlay, permission: 'course:manage' },
    ],
  },
  { label: 'Finance', items: [{ label: 'Payments', href: '/payments', icon: Wallet, permission: 'payment:read' }] },
  { label: 'System', items: [{ label: 'Notifications', href: '/notifications', icon: Bell }] },
];

export function isNavActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

export interface NavMatch {
  group: string;
  item: NavItem;
  /** Path segments after the item's href, e.g. `['new']` or `['<id>']`. */
  rest: string[];
}

/** The nav item a path belongs to, for the topbar breadcrumb. */
export function findNavMatch(pathname: string): NavMatch | null {
  for (const group of NAV) {
    for (const item of group.items) {
      if (isNavActive(pathname, item.href)) {
        const rest = pathname.slice(item.href.length).split('/').filter(Boolean);
        return { group: group.label, item, rest };
      }
    }
  }
  return null;
}
