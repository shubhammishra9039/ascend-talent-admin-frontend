import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { apiGet, apiPost } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { qk } from '@/lib/api/query-keys';
import { UPLOAD_RULES, type UploadPurpose } from '@/config/constants';

export interface FileInfo {
  id: string;
  purpose: string;
  fileName: string;
  mimeType: string;
  size: number;
  status: string;
}

interface PresignResponse {
  file: FileInfo;
  /** PUT: raw bytes (local storage). POST: multipart form with `fields` plus the file (Cloudinary). */
  upload: { url: string; method: 'PUT' | 'POST'; headers: Record<string, string>; fields?: Record<string, string>; expiresIn: number };
}

export const filesApi = {
  downloadUrl: (fileId: string) => apiGet<{ url: string; file: FileInfo }>(`/files/${fileId}/url`),

  /** presign → send the bytes straight to storage → confirm. Large files never pass through the API process. */
  async upload(file: File, purpose: UploadPurpose, onProgress?: (percent: number) => void): Promise<FileInfo> {
    const rules = UPLOAD_RULES[purpose];
    if (!(rules.mimeTypes as readonly string[]).includes(file.type)) {
      throw new ApiError('VALIDATION_ERROR', `Allowed file types: ${rules.mimeTypes.map((m) => m.split('/')[1]).join(', ')}`, 422);
    }
    if (file.size > rules.maxSize) {
      throw new ApiError('VALIDATION_ERROR', `The file must be at most ${rules.maxSize / 1024 / 1024} MB`, 422);
    }
    const { file: info, upload } = await apiPost<PresignResponse>('/files/presign', {
      fileName: file.name,
      mimeType: file.type,
      size: file.size,
      purpose,
    });
    let body: File | FormData = file;
    if (upload.method === 'POST') {
      body = new FormData();
      for (const [name, value] of Object.entries(upload.fields ?? {})) body.append(name, value);
      body.append('file', file);
    }
    await axios.request({
      url: upload.url,
      method: upload.method,
      data: body,
      headers: upload.headers,
      onUploadProgress: (e) => e.total && onProgress?.(Math.round((e.loaded / e.total) * 100)),
    });
    return apiPost<FileInfo>(`/files/${info.id}/complete`);
  },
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
