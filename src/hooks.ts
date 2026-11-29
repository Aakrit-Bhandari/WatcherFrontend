import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import { backendUrl } from './backend';
import type { Dashboard, View } from './types';

const VIEWS: View[] = ['overview', 'changes', 'failures'];

/** Loads everything the UI shows and re-polls every 4 s so running checks update live. */
export function useDashboard() {
  const [d, setD] = useState<Dashboard | null>(null);
  const [offline, setOffline] = useState(false);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [loginError, setLoginError] = useState('');

  const refresh = useCallback(async () => {
    try {
      const [settings, watchers, activity, failures] = await Promise.all([api.settings(), api.watchers(), api.activity(), api.failures()]);
      setD({ settings, watchers, activity, failures });
      setOffline(false);
      setNeedsLogin(false);
      setLoginError('');
    } catch (e) {
      const message = (e as Error).message;
      const login = backendUrl && (message === 'Login required' || message === 'Wrong dashboard password');
      setNeedsLogin(Boolean(login));
      setLoginError(message === 'Wrong dashboard password' ? message : '');
      setOffline(!login);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const t = setInterval(() => void refresh(), 4000);
    return () => clearInterval(t);
  }, [refresh]);

  return { d, offline, needsLogin, loginError, refresh };
}

export function useHashView(): View {
  const read = (): View => (VIEWS.includes(location.hash.slice(1) as View) ? (location.hash.slice(1) as View) : 'overview');
  const [view, setView] = useState<View>(read);
  useEffect(() => {
    const on = () => setView(read());
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return view;
}
