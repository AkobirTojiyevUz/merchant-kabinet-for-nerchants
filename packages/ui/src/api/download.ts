import type { AxiosInstance } from 'axios';
import { feedback } from '../lib/feedback';
import { describeError } from './queryClient';

/** Hands a Blob to the browser as a file download. */
export function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement('a'), { href: url, download: fileName });
  link.click();
  URL.revokeObjectURL(url);
}

const fileNameFrom = (disposition: unknown, fallback: string) =>
  (typeof disposition === 'string' && /filename="?([^";]+)"?/.exec(disposition)?.[1]) || fallback;

/**
 * Downloads a file through the app's authenticated client. The server's
 * Content-Disposition name wins over `fallbackName`; failures become a toast.
 */
export async function downloadFile(
  http: AxiosInstance,
  url: string,
  fallbackName: string,
  params?: Record<string, unknown>,
) {
  try {
    const res = await http.get<Blob>(url, { params, responseType: 'blob' });
    saveBlob(res.data, fileNameFrom(res.headers['content-disposition'], fallbackName));
  } catch (error) {
    feedback.error(describeError(error));
  }
}
