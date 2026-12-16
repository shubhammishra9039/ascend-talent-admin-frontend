import { Bell, LayoutDashboard, Users, type LucideIcon } from 'lucide-react';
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
 * degrees, programs, admissions, courses, payments, reports, CMS and settings here.
 */
export const NAV: NavGroup[] = [
  { label: 'Overview', items: [{ label: 'Dashboard', href: '/', icon: LayoutDashboard }] },
  { label: 'People', items: [{ label: 'Students', href: '/students', icon: Users, permission: 'student:read' }] },
  { label: 'System', items: [{ label: 'Notifications', href: '/notifications', icon: Bell }] },
];
