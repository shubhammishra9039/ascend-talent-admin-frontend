'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BrandMark } from '@/components/common/brand-logo';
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
      <SidebarHeader className="border-sidebar-border h-14 justify-center border-b">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild className="gap-2.5 hover:bg-transparent active:bg-transparent">
              <Link href="/" onClick={() => isMobile && setOpenMobile(false)}>
                <BrandMark />
                <span className="truncate text-base font-semibold tracking-tight">Ascend Talent</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      {/* The bottom fade hints at more items when the list is taller than the screen. */}
      <SidebarContent className="scrollbar-hidden gap-0 [mask-image:linear-gradient(to_bottom,black_calc(100%-1rem),transparent)] py-3">
        {NAV.map((group) => {
          const items = group.items.filter((item) => !item.permission || can(user, item.permission));
          if (!items.length) return null;
          return (
            <SidebarGroup key={group.label} className="py-1">
              <SidebarGroupLabel className="text-muted-foreground h-7 px-2.5 text-xs font-medium">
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
                        className="data-[active=true]:bg-sidebar-primary/10 data-[active=true]:text-sidebar-primary [&>svg]:text-muted-foreground data-[active=true]:[&>svg]:text-sidebar-primary h-9 gap-3 rounded-lg px-2.5 transition-colors data-[active=true]:font-semibold [&>svg]:size-4.5"
                      >
                        <Link href={item.href} aria-current={active ? 'page' : undefined} onClick={() => isMobile && setOpenMobile(false)}>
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
