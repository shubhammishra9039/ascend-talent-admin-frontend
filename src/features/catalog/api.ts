import { apiDelete, apiGet, apiGetPage, apiPatch, apiPost } from '@/lib/api/client';
import type { CatalogKind, CatalogStatus } from '@/config/constants';
import type { CatalogDetail, CatalogListItem, CatalogListParams } from './types';

const base = (kind: CatalogKind) => `/admin/${kind === 'degree' ? 'degrees' : 'programs'}`;

export const catalogApi = {
  list: (kind: CatalogKind, params: CatalogListParams) => apiGetPage<CatalogListItem>(base(kind), params),
  get: (kind: CatalogKind, id: string) => apiGet<CatalogDetail>(`${base(kind)}/${id}`),
  create: (kind: CatalogKind, body: object) => apiPost<CatalogDetail>(base(kind), body),
  update: (kind: CatalogKind, id: string, body: object) => apiPatch<CatalogDetail>(`${base(kind)}/${id}`, body),
  setStatus: (kind: CatalogKind, id: string, status: CatalogStatus) =>
    apiPatch<CatalogDetail>(`${base(kind)}/${id}/status`, { status }),
  remove: (kind: CatalogKind, id: string) => apiDelete<unknown>(`${base(kind)}/${id}`),
};
