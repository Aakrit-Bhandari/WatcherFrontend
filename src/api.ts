import { authHeader, dashboardPassword } from './auth';
import { apiUrl } from './backend';
import type { Activity, Change, Failures, Match, Settings, Watcher } from './types';

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...authHeader() },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = res.status === 204 ? {} : await res.json().catch(() => ({}));
  if (res.status === 401) throw new Error(dashboardPassword() ? 'Wrong dashboard password' : 'Login required');
  if (!res.ok) throw new Error((data as { error?: string; message?: string }).error ?? (data as { message?: string }).message ?? `Request failed (${res.status})`);
  return data as T;
}

export const api = {
  settings: () => request<Settings>('GET', apiUrl('/api/settings')),
  watchers: () => request<Watcher[]>('GET', apiUrl('/api/watchers')),
  activity: () => request<Activity[]>('GET', apiUrl('/api/activity')),
  failures: () => request<Failures>('GET', apiUrl('/api/failures')),
  changes: (watcherId: string, snapshotId: number) =>
    request<Change[]>('GET', apiUrl(`/api/watchers/${watcherId}/changes?snapshotId=${snapshotId}`)),
  matches: (watcherId: string, snapshotId: number) =>
    request<Match[]>('GET', apiUrl(`/api/watchers/${watcherId}/matches?snapshotId=${snapshotId}`)),

  saveToken: (token: string) => request<{ user?: string }>('PUT', apiUrl('/api/settings/token'), { token }),
  removeToken: () => request<object>('DELETE', apiUrl('/api/settings/token')),
  setDaily: (dailyUtc: string | null) => request<object>('PUT', apiUrl('/api/settings/schedule'), { dailyUtc }),
  setRunAt: (runAt: string) => request<object>('PUT', apiUrl('/api/settings/schedule'), { runAt }),

  addWatcher: (url: string) => request<{ id: string; fileName: string }>('POST', apiUrl('/api/watchers'), { url }),
  removeWatcher: (id: string) => request<object>('DELETE', apiUrl(`/api/watchers/${id}`)),
  run: (id: string, force: boolean) => request<object>('POST', apiUrl(`/api/watchers/${id}/run${force ? '?force=true' : ''}`)),
  runAll: () => request<object>('POST', apiUrl('/api/run-all')),
};
