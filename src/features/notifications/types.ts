import type { ContentText } from '@/types/api';

export interface Notification {
  id: string;
  type: string;
  title: ContentText;
  body: ContentText;
  data: Record<string, unknown>;
  read: boolean;
  readAt: string | null;
  createdAt: string | null;
}
