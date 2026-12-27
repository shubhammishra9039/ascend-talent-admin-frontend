'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { ApiError, fieldErrors } from '@/lib/api/errors';
import { useChangePassword } from '../hooks';
import { changePasswordSchema, PASSWORD_HINT, type ChangePasswordValues } from '../schemas';
import { PasswordChecklist } from './password-checklist';
import { PasswordInput } from './password-input';

export function ChangePasswordCard() {
  const change = useChangePassword();
  const form = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });
  const newPassword = useWatch({ control: form.control, name: 'newPassword' });

  const onSubmit = ({ currentPassword, newPassword }: ChangePasswordValues) =>
    change.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          toast.success('Password changed. Other devices have been signed out.');
          form.reset();
        },
        onError: (error) => {
          const fields = error instanceof ApiError ? fieldErrors(error) : {};
          if (Object.keys(fields).length) {
            Object.entries(fields).forEach(([name, message]) =>
              form.setError(name as keyof ChangePasswordValues, { message }),
            );
          } else {
            form.setError('currentPassword', { message: error.message });
          }
        },
      },
    );

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="gap-1 border-b px-5 py-4 sm:px-6 [.border-b]:pb-4">
        <CardTitle className="text-base leading-6">Change password</CardTitle>
        <CardDescription>Changing your password signs you out on all other devices.</CardDescription>
      </CardHeader>
      <CardContent className="p-5 sm:p-6">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <FormField
              control={form.control}
              name="currentPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Current password</FormLabel>
                  <FormControl>
                    <PasswordInput autoComplete="current-password" {...field} />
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
                  <FormDescription className="sr-only">{PASSWORD_HINT}</FormDescription>
                  <PasswordChecklist value={newPassword} />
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
            <Button type="submit" disabled={change.isPending}>
              {change.isPending && <Loader2 className="animate-spin" />}
              Update password
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
