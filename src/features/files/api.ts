import { useQuery } from '@tanstack/react-query';
import { apiGet } from '@/lib/api/client';
import { qk } from '@/lib/api/query-keys';

export interface FileInfo {
  id: string;
  purpose: string;
  fileName: string;
  mimeType: string;
  size: number;
  status: string;
}

export const filesApi = {
  downloadUrl: (fileId: string) => apiGet<{ url: string; file: FileInfo }>(`/files/${fileId}/url`),
};

/** Short-lived signed URL: never cached past a few minutes and not refetched in the background. */
export function useFileUrl(fileId: string | null) {
  return useQuery({
    queryKey: qk.files.url(fileId ?? ''),
    queryFn: () => filesApi.downloadUrl(fileId!),
    enabled: Boolean(fileId),
    staleTime: 2 * 60_000,
    gcTime: 4 * 60_000,
    refetchOnWindowFocus: false,
  });
}
