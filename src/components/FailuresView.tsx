import { api } from '../api';
import { erroredWatchers, hint, lastResult, when } from '../util';
import type { Ctx, FailedFrame } from '../types';

export function FailuresView({ ctx }: { ctx: Ctx }) {
  const { d } = ctx;
  const now = erroredWatchers(d.watchers, d.settings.running);
  const retry = (id: string) => ctx.act(async () => { const p = api.run(id, true); setTimeout(() => void ctx.refresh(), 400); await p; });

  const byFile = new Map<string, { name: string; at: string; list: FailedFrame[] }>();
  d.failures.frames.forEach((f) => {
    const g = byFile.get(f.watcher_id) ?? { name: f.file_name, at: f.taken_at, list: [] };
    g.list.push(f);
    byFile.set(f.watcher_id, g);
  });

  return (
    <>
      <h1>Failures</h1>
      <p className="lead">Checks that did not finish and frames Figma could not render. Nothing here is counted as a design change.</p>

      <div className="panel">
        <h2>Needs attention now</h2>
        {now.length ? now.map((w) => {
          const r = lastResult(w);
          const msg = r?.status === 'error' ? r.message : '';
          return (
            <div className="item" key={w.id}>
              <div className="top">
                <div><div className="name">{w.file_name ?? w.file_key}</div><div className="sub">{when(r?.at)}</div></div>
                <div className="act"><button onClick={() => retry(w.id)}>Retry</button></div>
              </div>
              <div className="msg">{msg}</div>
              <p className="fix"><b>What to do:</b> {hint(msg)}</p>
            </div>
          );
        }) : <p className="ok-note">Every file’s latest check finished.</p>}
      </div>

      <div className="panel">
        <h2>Frames that could not be captured</h2>
        {byFile.size ? [...byFile].map(([id, g]) => (
          <div className="item" key={id}>
            <div className="top">
              <div><div className="name">{g.name}</div><div className="sub">{g.list.length} frame{g.list.length > 1 ? 's' : ''} · snapshot {when(g.at)}</div></div>
              <div className="act"><button onClick={() => retry(id)}>Recapture file</button></div>
            </div>
            <p className="fix">Figma returned no image. Very large or empty frames often do this. These frames are skipped, so changes in them are not detected until they render.</p>
            <div className="chips">{g.list.map((f) => <span key={f.node_id}>{f.page} / {f.name}</span>)}</div>
          </div>
        )) : <p className="ok-note">Every frame in the latest snapshots rendered.</p>}
      </div>

      <div className="panel">
        <h2>Failed check history</h2>
        {d.failures.runs.length ? d.failures.runs.map((r) => (
          <div className="item" key={r.id}>
            <div className="top"><span className="name">{r.file_name}</span><span className="sub">{when(r.taken_at)}</span></div>
            <div className="msg">{r.error}</div>
          </div>
        )) : <p className="empty">No failed checks recorded.</p>}
      </div>
    </>
  );
}
