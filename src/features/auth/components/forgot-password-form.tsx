'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowLeft, Loader2, MailCheck } from 'lucide-react';
import Link from 'next/link';
import { useForm, useWatch } from 'react-hook-form';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useForgotPassword } from '../hooks';
import { forgotSchema, type ForgotValues } from '../schemas';

export function ForgotPasswordForm() {
  const forgot = useForgotPassword();
  const form = useForm<ForgotValues>({ resolver: zodResolver(forgotSchema), defaultValues: { identifier: '' } });
  const identifier = useWatch({ control: form.control, name: 'identifier' });

  if (forgot.isSuccess) {
    return (
      <Card>
        <CardHeader className="items-center text-center">
          <MailCheck className="text-primary mx-auto size-10" />
          <CardTitle className="text-xl">Check your inbox</CardTitle>
          {/* The backend answers the same way whether or not the account exists. */}
          <CardDescription>{`If an admin account exists for this address, a code was sent to ${forgot.data.sentTo}.`}</CardDescription>
        </CardHeader>
        <CardFooter className="flex-col gap-2">
          <Button className="w-full" asChild>
            <Link href={`/reset-password?identifier=${encodeURIComponent(identifier)}`}>Enter the code</Link>
          </Button>
          <BackToLogin />
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Forgot your password?</CardTitle>
        <CardDescription>Enter your email or mobile number and we&apos;ll send you a 6-digit code.</CardDescription>
      </CardHeader>
      <CardContent>
        {forgot.isError && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle />
            <AlertDescription>{forgot.error.message}</AlertDescription>
          </Alert>
        )}
        <Form {...form}>
          <form onSubmit={form.handleSubmit((v) => forgot.mutate(v.identifier))} className="space-y-4" noValidate>
            <FormField
              control={form.control}
              name="identifier"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email or mobile number</FormLabel>
                  <FormControl>
                    <Input autoComplete="username" autoFocus {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={forgot.isPending}>
              {forgot.isPending && <Loader2 className="animate-spin" />}
              Send code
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

export function BackToLogin() {
  return (
    <Button variant="ghost" size="sm" className="w-full" asChild>
      <Link href="/login">
        <ArrowLeft /> Back to sign in
      </Link>
    </Button>
  );
}
