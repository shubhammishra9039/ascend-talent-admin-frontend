import { BrandLogo } from '@/components/common/brand-logo';
import { AuthShowcase } from '@/components/layout/auth-showcase';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-background grid min-h-svh lg:grid-cols-[1.1fr_1fr]">
      <AuthShowcase />
      <main className="flex flex-col px-6 py-8 sm:px-10">
        <div className="mx-auto w-full max-w-sm lg:hidden">
          <BrandLogo className="px-0 dark:px-4" />
        
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </div>
      </main>
    </div>
  );
}
