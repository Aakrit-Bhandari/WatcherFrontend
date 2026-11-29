import { useState } from 'react';
import { api } from '../api';
import { erroredWatchers } from '../util';
import type { Ctx, View } from '../types';

const LINKS: { id: View; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'changes', label: 'Changes' },
  { id: 'failures', label: 'Failures' },
];

export function Sidebar({ ctx, view }: { ctx: Ctx; view: View }) {
  const { d } = ctx;
  const failCount = erroredWatchers(d.watchers, d.settings.running).length + d.failures.frames.length;
  const changeCount = d.activity.filter((a) => a.change_count).length;
  const badge = (id: View) => (id === 'changes' ? changeCount : id === 'failures' ? failCount : 0);

  return (
    <aside>
      <div className="brand">Figma Watcher</div>
      <nav>
        {LINKS.map((l) => (
          <a key={l.id} href={`#${l.id}`} className={view === l.id ? 'on' : ''}>
            {l.label}
            {badge(l.id) > 0 && <b className={l.id === 'failures' ? 'bad' : ''}>{badge(l.id)}</b>}
          </a>
        ))}
      </nav>
      <Connect ctx={ctx} />
    </aside>
  );
}

function Connect({ ctx }: { ctx: Ctx }) {
  const { settings: s } = ctx.d;
  const [token, setToken] = useState('');

  if (s.hasToken) {
    return (
      <div id="connect"><div className="box">
        <span className="st"><i className="dot ok" />Connected{s.user ? ` as ${s.user}` : ''}</span>
        <div className="sub" style={{ color: 'inherit', opacity: 0.7 }}>Token {s.tokenHint}</div>
        <button style={{ marginTop: 8, padding: '5px 10px', fontSize: 13 }} onClick={() => ctx.act(() => api.removeToken())}>Disconnect</button>
      </div></div>
    );
  }
  return (
    <div id="connect"><div className="box">
      <b>Connect Figma</b>
      <label htmlFor="tok" style={{ color: 'inherit', opacity: 0.75 }}>Personal access token</label>
      <input id="tok" type="password" autoComplete="off" placeholder="figd_…" value={token} onChange={(e) => setToken(e.target.value)} />
      <button className="p" style={{ marginTop: 8, width: '100%' }} disabled={!token.trim()}
        onClick={() => ctx.act(async () => { await api.saveToken(token); setToken(''); ctx.notify('Connected to Figma'); })}>Connect</button>
      <p className="hint" style={{ color: 'inherit', opacity: 0.7 }}>Figma Settings, Security, Personal access tokens. Scopes: file_content:read and current_user:read only. Stored encrypted on this server.</p>
    </div></div>
  );
}
