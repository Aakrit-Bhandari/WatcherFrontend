import { useEffect, useState } from 'react';
import { api } from '../api';
import { erroredWatchers, watcherStatus, when, within24h } from '../util';
import type { Ctx, Watcher } from '../types';

export function Overview({ ctx }: { ctx: Ctx }) {
  const { d } = ctx;
  const { settings: s, watchers } = d;
  const failures = erroredWatchers(watchers, s.running).length + d.failures.frames.length;
  const recent = d.activity.filter((a) => a.change_count && within24h(a.taken_at)).length;

  return (
    <>
      <h1>Overview</h1>
      <p className="lead">Add files, check them now or on a schedule. All times are UTC.</p>
      <div className="stats">
        <div><strong>{watchers.length}</strong>files watched</div>
        <div><strong>{recent}</strong>checks with changes in 24 h</div>
        <div className={failures ? 'bad' : ''}><strong>{failures}</strong>failures</div>
      </div>
      <div className="grid2">
        <AddFile ctx={ctx} />
        <CheckControls ctx={ctx} />
      </div>
      <div className="panel" style={{ marginTop: 18 }}>
        <h2>Watched files</h2>
        {watchers.length ? watchers.map((w) => <WatcherRow key={w.id} w={w} ctx={ctx} />) : <p className="empty">No files yet. Connect Figma, then paste a file link above.</p>}
      </div>
    </>
  );
}

function AddFile({ ctx }: { ctx: Ctx }) {
  const [url, setUrl] = useState('');
  return (
    <div className="panel" style={{ margin: 0 }}>
      <h2>Watch a Figma file</h2>
      <div className="row">
        <input type="url" placeholder="https://www.figma.com/design/…" aria-label="Figma file link" value={url} disabled={!ctx.d.settings.hasToken} onChange={(e) => setUrl(e.target.value)} />
        <button className="p" disabled={!ctx.d.settings.hasToken || !url.trim()}
          onClick={() => ctx.act(async () => { const r = await api.addWatcher(url); setUrl(''); ctx.notify(`Watching "${r.fileName}". Capturing the baseline…`); })}>Start watching</button>
      </div>
      <p className="hint">The first capture runs right away and becomes the baseline.</p>
    </div>
  );
}

function CheckControls({ ctx }: { ctx: Ctx }) {
  const { settings: s, watchers } = ctx.d;
  const [daily, setDaily] = useState(s.dailyUtc ?? '');
  const [once, setOnce] = useState('');
  useEffect(() => setDaily(s.dailyUtc ?? ''), [s.dailyUtc]);

  return (
    <div className="panel" style={{ margin: 0 }}>
      <h2>Check for changes</h2>
      <button className="p" style={{ width: '100%', padding: 11 }} disabled={!s.hasToken || !watchers.length}
        onClick={() => ctx.act(async () => { await api.runAll(); ctx.notify('Checking every file now'); })}>Check all files now</button>

      <label htmlFor="daily">Every day at</label>
      <div className="row">
        <input id="daily" type="time" value={daily} onChange={(e) => setDaily(e.target.value)} />
        <button disabled={!daily} onClick={() => ctx.act(async () => { await api.setDaily(daily); ctx.notify('Daily check saved'); })}>Save</button>
        <button onClick={() => ctx.act(async () => { await api.setDaily(null); ctx.notify('Daily check turned off'); })}>Off</button>
      </div>

      <label htmlFor="once">Once, later</label>
      <div className="row">
        <input id="once" type="datetime-local" value={once} onChange={(e) => setOnce(e.target.value)} />
        <button disabled={!once} onClick={() => ctx.act(async () => { await api.setRunAt(`${once}:00Z`); setOnce(''); ctx.notify('One-time check scheduled'); })}>Schedule</button>
      </div>
      <p className="hint">
        {s.dailyUtc ? `Daily check at ${s.dailyUtc} UTC.` : 'Daily check is off.'}
        {s.runAt ? ` One-time check at ${when(s.runAt, false)}.` : ''}
      </p>
    </div>
  );
}

function WatcherRow({ w, ctx }: { w: Watcher; ctx: Ctx }) {
  const [tone, text] = watcherStatus(w, ctx.d.settings.running);
  const busy = ctx.d.settings.running.includes(w.id);
  const run = (force: boolean) => ctx.act(async () => { const p = api.run(w.id, force); setTimeout(() => void ctx.refresh(), 400); await p; });

  return (
    <div className="item"><div className="top">
      <div>
        <div className="name">{w.file_name ?? w.file_key}</div>
        <div className="st"><i className={`dot ${tone}`} />{text}</div>
        <div className="sub">Last checked {when(w.last_checked_at)}</div>
      </div>
      <div className="act">
        <button disabled={busy} onClick={() => run(true)}>Check now</button>
        <button disabled={busy} title="Capture everything again, even if Figma shows no edits" onClick={() => run(true)}>Recapture all</button>
        <button onClick={() => confirm('Stop watching this file? Its history is deleted.') && ctx.act(() => api.removeWatcher(w.id))}>Remove</button>
      </div>
    </div></div>
  );
}
