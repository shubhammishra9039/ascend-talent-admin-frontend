import { z } from 'zod';

const required = 'This field is required';
const passwordsDiffer = 'Passwords do not match';

/** Same rules as backend/src/common/utils/identity.ts passwordSchema. */
export const passwordRules = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/\d/, 'Password must contain a number');

const identifier = z.string().trim().min(3, 'Enter a valid email or mobile number').max(254);

export const loginSchema = z.object({
  email: z.string().trim().min(1, required).pipe(z.email('Enter a valid email address')),
  password: z.string().min(1, required).max(72),
});

export const forgotSchema = z.object({ identifier });

export const resetSchema = z
  .object({
    identifier,
    otp: z.string().trim().regex(/^\d{6}$/, 'The code must be 6 digits'),
    newPassword: passwordRules,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { message: passwordsDiffer, path: ['confirmPassword'] });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, required),
    newPassword: passwordRules,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { message: passwordsDiffer, path: ['confirmPassword'] })
  .refine((v) => v.newPassword !== v.currentPassword, {
    message: 'New password must be different from the current one',
    path: ['newPassword'],
  });

export type LoginValues = z.infer<typeof loginSchema>;
export type ForgotValues = z.infer<typeof forgotSchema>;
export type ResetValues = z.infer<typeof resetSchema>;
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

export const PASSWORD_HINT = 'At least 8 characters, with an uppercase letter, a lowercase letter and a number.';
