'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useForm, useWatch } from 'react-hook-form';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useForgotPassword } from '../hooks';
import { forgotSchema, type ForgotValues } from '../schemas';
import { AuthPanel } from './auth-panel';

export function ForgotPasswordForm() {
  const forgot = useForgotPassword();
  const form = useForm<ForgotValues>({ resolver: zodResolver(forgotSchema), defaultValues: { identifier: '' } });
  const identifier = useWatch({ control: form.control, name: 'identifier' });

  if (forgot.isSuccess) {
    return (
      // The backend answers the same way whether or not the account exists.
      <AuthPanel
        title="Check your inbox"
        description={`If an admin account exists for this address, a code was sent to ${forgot.data.sentTo}.`}
        footer={<BackToLogin />}
      >
        <Button size="lg" className="w-full" asChild>
          <Link href={`/reset-password?identifier=${encodeURIComponent(identifier)}`}>Enter the code</Link>
        </Button>
      </AuthPanel>
    );
  }

  return (
    <AuthPanel
      title="Forgot your password?"
      description="Enter your email or mobile number and we'll send you a 6-digit code."
      footer={<BackToLogin />}
    >
      {forgot.isError && (
        <Alert variant="destructive" className="mb-4">
          <AlertCircle />
          <AlertDescription>{forgot.error.message}</AlertDescription>
        </Alert>
      )}
      <Form {...form}>
        <form onSubmit={form.handleSubmit((v) => forgot.mutate(v.identifier))} className="space-y-5" noValidate>
          <FormField
            control={form.control}
            name="identifier"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email or mobile number</FormLabel>
                <FormControl>
                  <Input className="h-10" autoComplete="username" autoFocus {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" size="lg" className="w-full" disabled={forgot.isPending}>
            {forgot.isPending && <Loader2 className="animate-spin" />}
            Send code
          </Button>
        </form>
      </Form>
    </AuthPanel>
  );
}

export function BackToLogin() {
  return (
    <Button variant="ghost" size="sm" className="w-full" asChild>
      <Link href="/login">
        <ArrowLeft /> Back to sign in
      </Link>
    </Button>
  );
}
