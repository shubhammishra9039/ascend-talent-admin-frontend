'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { ApiError, fieldErrors } from '@/lib/api/errors';
import { useResetPassword } from '../hooks';
import { PASSWORD_HINT, resetSchema, type ResetValues } from '../schemas';
import { BackToLogin } from './forgot-password-form';
import { PasswordInput } from './password-input';

export function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const reset = useResetPassword();
  const form = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { identifier: params.get('identifier') ?? '', otp: '', newPassword: '', confirmPassword: '' },
  });

  const onSubmit = ({ identifier, otp, newPassword }: ResetValues) => {
    reset.mutate(
      { identifier, otp, newPassword },
      {
        onSuccess: () => {
          toast.success('Password updated. Sign in with your new password.');
          router.replace('/login');
        },
        onError: (error) => {
          if (error instanceof ApiError) {
            Object.entries(fieldErrors(error)).forEach(([name, message]) =>
              form.setError(name as keyof ResetValues, { message }),
            );
          }
        },
      },
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Set a new password</CardTitle>
        <CardDescription>Enter the code you received and choose a new password.</CardDescription>
      </CardHeader>
      <CardContent>
        {reset.isError && !(reset.error instanceof ApiError && reset.error.details.length) && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle />
            <AlertDescription>{reset.error.message}</AlertDescription>
          </Alert>
        )}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <FormField
              control={form.control}
              name="identifier"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email or mobile number</FormLabel>
                  <FormControl>
                    <Input autoComplete="username" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="otp"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>6-digit code</FormLabel>
                  <FormControl>
                    <Input inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="tabular tracking-[0.3em]" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="newPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New password</FormLabel>
                  <FormControl>
                    <PasswordInput autoComplete="new-password" {...field} />
                  </FormControl>
                  <FormDescription>{PASSWORD_HINT}</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirm new password</FormLabel>
                  <FormControl>
                    <PasswordInput autoComplete="new-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={reset.isPending}>
              {reset.isPending && <Loader2 className="animate-spin" />}
              Update password
            </Button>
          </form>
        </Form>
      </CardContent>
      <CardFooter>
        <BackToLogin />
      </CardFooter>
    </Card>
  );
}
