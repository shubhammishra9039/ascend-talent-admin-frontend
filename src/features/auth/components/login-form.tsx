'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { ApiError, fieldErrors } from '@/lib/api/errors';
import { useAuthStore } from '@/stores/auth-store';
import { useLogin } from '../hooks';
import { safeNextPath } from '../redirect';
import { loginSchema, type LoginValues } from '../schemas';
import { bootstrapSession } from '../session';
import { PasswordInput } from './password-input';

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const status = useAuthStore((s) => s.status);
  const login = useLogin();
  const [formError, setFormError] = useState<string | null>(null);
  const reason = params.get('reason');

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  // Already signed in (valid refresh cookie)? Skip the form.
  useEffect(() => {
    void bootstrapSession();
  }, []);
  useEffect(() => {
    if (status === 'authenticated') router.replace(safeNextPath(params.get('next')));
  }, [status, router, params]);

  const onSubmit = (values: LoginValues) => {
    setFormError(null);
    login.mutate(values, {
      onError: (error) => {
        if (!(error instanceof ApiError)) return setFormError('Could not sign in. Please try again.');
        const fields = fieldErrors(error);
        Object.entries(fields).forEach(([name, message]) => {
          if (name === 'email' || name === 'password') form.setError(name, { message });
        });
        if (!Object.keys(fields).length) setFormError(error.message);
      },
    });
  };

  const pending = login.isPending || login.isSuccess;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Sign in to the admin panel</CardTitle>
        <CardDescription>Use your Ascend Talent staff account.</CardDescription>
      </CardHeader>
      <CardContent>
        {reason && !formError && (
          <Alert className="mb-4">
            <AlertCircle />
            <AlertDescription>{reason === 'idle'
                ? 'You were signed out after a period of inactivity.'
                : 'Your session has ended. Please sign in again.'}</AlertDescription>
          </Alert>
        )}
        {formError && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle />
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input type="email" autoComplete="username" autoFocus placeholder="admin@ascendtalent.in" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between">
                    <FormLabel>Password</FormLabel>
                    <Link href="/forgot-password" className="text-primary text-sm hover:underline">
                      Forgot password?
                    </Link>
                  </div>
                  <FormControl>
                    <PasswordInput autoComplete="current-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}
              Sign in
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
