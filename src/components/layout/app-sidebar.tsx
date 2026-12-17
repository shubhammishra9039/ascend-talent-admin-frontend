'use client';

import { GraduationCap } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from '@/components/ui/sidebar';
import { NAV, isNavActive } from '@/config/nav';
import { can } from '@/lib/permissions';
import { useAuthStore } from '@/stores/auth-store';
import { UserMenu } from './user-menu';

export function AppSidebar() {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const { isMobile, setOpenMobile } = useSidebar();

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-14 justify-center border-b group-data-[collapsible=icon]:px-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild className="hover:bg-transparent active:bg-transparent">
              <Link href="/" onClick={() => isMobile && setOpenMobile(false)}>
                <div className="from-primary flex aspect-square size-8 items-center justify-center rounded-lg bg-linear-to-br to-blue-400 text-white shadow-sm ring-1 ring-black/5 dark:ring-white/10">
                  <GraduationCap className="size-4.5" />
                </div>
                <div className="grid flex-1 text-left leading-tight">
                  <span className="truncate text-[15px] font-semibold tracking-tight">Ascend Talent</span>
                  <span className="text-muted-foreground truncate text-xs">Admin console</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="gap-0 py-2">
        {NAV.map((group) => {
          const items = group.items.filter((item) => !item.permission || can(user, item.permission));
          if (!items.length) return null;
          return (
            <SidebarGroup key={group.label} className="py-1.5">
              <SidebarGroupLabel className="text-muted-foreground/80 h-7 text-[11px] font-medium">
                {group.label}
              </SidebarGroupLabel>
              <SidebarMenu className="gap-0.5">
                {items.map((item) => {
                  const active = isNavActive(pathname, item.href);
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={item.label}
                        className="text-sidebar-foreground/75 relative h-9 gap-2.5 px-2.5 transition-colors data-[active=true]:font-medium [&>svg]:size-4.5 data-[active=true]:[&>svg]:text-sidebar-primary"
                      >
                        <Link href={item.href} onClick={() => isMobile && setOpenMobile(false)}>
                          {active && (
                            <span
                              aria-hidden
                              className="bg-sidebar-primary absolute top-1.5 bottom-1.5 left-0 w-0.75 rounded-r-full group-data-[collapsible=icon]:hidden"
                            />
                          )}
                          <item.icon />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroup>
          );
        })}
      </SidebarContent>

      <SidebarSeparator className="mx-0" />
      <SidebarFooter className="p-2">
        <UserMenu />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
