import { AppSidebar } from '@/components/layout/app-sidebar';
import { Topbar } from '@/components/layout/topbar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { AuthGuard } from '@/features/auth/components/auth-guard';
import { IdleTimer } from '@/features/auth/components/idle-timer';
import { SocketBridge } from '@/features/notifications/components/socket-bridge';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset className="min-w-0">
          <Topbar />
          <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 md:p-6">{children}</main>
        </SidebarInset>
        <SocketBridge />
        <IdleTimer />
      </SidebarProvider>
    </AuthGuard>
  );
}
