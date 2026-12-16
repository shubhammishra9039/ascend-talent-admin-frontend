import { z } from 'zod';

/** Public (browser) configuration. Validated once so a missing value fails loudly instead of producing broken requests. */
const schema = z.object({
  NEXT_PUBLIC_API_URL: z.url(),
  NEXT_PUBLIC_SOCKET_URL: z.url(),
  NEXT_PUBLIC_APP_NAME: z.string().min(1).default('Ascend Talent Admin'),
  NEXT_PUBLIC_IDLE_TIMEOUT_MIN: z.coerce.number().int().min(1).max(24 * 60).default(30),
});

// Next.js inlines NEXT_PUBLIC_* only when accessed as literal properties, so list them one by one.
const parsed = schema.safeParse({
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  NEXT_PUBLIC_SOCKET_URL: process.env.NEXT_PUBLIC_SOCKET_URL,
  NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
  NEXT_PUBLIC_IDLE_TIMEOUT_MIN: process.env.NEXT_PUBLIC_IDLE_TIMEOUT_MIN,
});

if (!parsed.success) {
  throw new Error(`Invalid environment configuration (see .env.example): ${z.prettifyError(parsed.error)}`);
}

export const env = {
  apiUrl: parsed.data.NEXT_PUBLIC_API_URL.replace(/\/$/, ''),
  socketUrl: parsed.data.NEXT_PUBLIC_SOCKET_URL,
  appName: parsed.data.NEXT_PUBLIC_APP_NAME,
  idleTimeoutMs: parsed.data.NEXT_PUBLIC_IDLE_TIMEOUT_MIN * 60 * 1000,
};
