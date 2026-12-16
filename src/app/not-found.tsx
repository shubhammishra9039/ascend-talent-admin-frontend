import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-primary text-5xl font-semibold">404</p>
      <h1 className="text-xl font-semibold">Not found</h1>
      <p className="text-muted-foreground max-w-sm text-sm">This page or record does not exist, or it was removed.</p>
      <Button asChild>
        <Link href="/">Go to dashboard</Link>
      </Button>
    </div>
  );
}
