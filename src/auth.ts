const KEY = 'fw.dash';

export function dashboardPassword(): string {
  return sessionStorage.getItem(KEY) ?? '';
}

export function saveDashboardPassword(password: string) {
  sessionStorage.setItem(KEY, password);
}

export function clearDashboardPassword() {
  sessionStorage.removeItem(KEY);
}

/** Header for a cross-origin backend. Same-origin pages keep the browser's own login. */
export function authHeader(): { Authorization: string } | undefined {
  const password = dashboardPassword();
  if (!password) return undefined;
  const bytes = new TextEncoder().encode(`:${password}`);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return { Authorization: `Basic ${btoa(binary)}` };
}
