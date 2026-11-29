/** Empty when the dashboard is served by the backend. Set VITE_BACKEND_URL to the API origin when the dashboard is hosted elsewhere. */
export const backendUrl = (import.meta.env.VITE_BACKEND_URL ?? '').replace(/\/$/, '');

export const apiUrl = (path: string) => `${backendUrl}${path}`;

/** Snapshot images are stored on the backend. Keep /files paths on that origin. */
export function fileUrl(url: string | null): string | null {
  if (!url || !backendUrl) return url;
  try {
    const parsed = new URL(url, backendUrl);
    if (parsed.pathname.startsWith('/files/')) return `${backendUrl}${parsed.pathname}${parsed.search}`;
  } catch {
    return url;
  }
  return url;
}
