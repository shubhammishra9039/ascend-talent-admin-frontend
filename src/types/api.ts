/** Mirrors the backend response envelope (backend/src/common/utils/apiResponse.ts). */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
  code?: string;
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiFailure {
  success: false;
  error: { code: string; message: string; details?: ApiErrorDetail[] };
}

export interface Paginated<T> {
  items: T[];
  meta: PaginationMeta;
}

/** Backend content text. The panel shows the `en` value. */
export interface ContentText {
  en: string;
}
