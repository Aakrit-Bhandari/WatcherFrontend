import { useCallback, useRef, useState } from 'react';
import { saveDashboardPassword } from './auth';
import { backendUrl } from './backend';
import { useDashboard, useHashView } from './hooks';
import { Sidebar } from './components/Sidebar';
import { Overview } from './components/Overview';
import { Changes } from './components/Changes';
import { FailuresView } from './components/FailuresView';
import type { Ctx } from './types';

export default function App() {
  const { d, offline, needsLogin, loginError, refresh } = useDashboard();
  const view = useHashView();
  const [toast, setToast] = useState('');
  const [password, setPassword] = useState('');
  const timer = useRef<number>();

  const notify = useCallback((m: string) => {
    setToast(m);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(''), 3500);
  }, []);

  /** Run an action, show any error as a toast, always refresh afterwards. */
  const act = useCallback(async (fn: () => Promise<unknown>) => {
    try { await fn(); } catch (e) { notify((e as Error).message); } finally { void refresh(); }
  }, [notify, refresh]);

  if (needsLogin) {
    return (
      <main>
        <h1>Figma Watcher</h1>
        <p className="lead">This dashboard is talking to a separate backend. Enter the dashboard password to load it.</p>
        <form className="panel" onSubmit={(e) => { e.preventDefault(); saveDashboardPassword(password); void refresh(); }}>
          <label htmlFor="dash">Dashboard password</label>
          <div className="row">
            <input id="dash" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button className="p" type="submit" disabled={!password}>Continue</button>
          </div>
          {loginError && <p className="msg">{loginError}</p>}
        </form>
      </main>
    );
  }

  if (!d) {
    return <main><h1>Figma Watcher</h1><p className="lead">{offline ? (backendUrl ? 'Cannot reach the backend. Check that it is running and that this site is allowed in CORS_ORIGIN.' : 'Cannot reach the backend. Is it running on port 3000?') : 'Loading…'}</p></main>;
  }
  const ctx: Ctx = { d, act, notify, refresh };

  return (
    <div className="app">
      <Sidebar ctx={ctx} view={view} />
      <main>
        {offline && <p className="msg">Lost connection to the backend. Retrying…</p>}
        {view === 'overview' && <Overview ctx={ctx} />}
        {view === 'changes' && <Changes ctx={ctx} />}
        {view === 'failures' && <FailuresView ctx={ctx} />}
      </main>
      <div id="toast" role="status" className={toast ? 'on' : ''}>{toast}</div>
    </div>
  );
}
