import { useEffect, useState } from 'react';
import type { SyntheticEvent } from 'react';
import { api } from '../api';
import { authHeader } from '../auth';
import { fileUrl } from '../backend';
import { when } from '../util';
import type { Activity, Change, Ctx, Match } from '../types';

export function Changes({ ctx }: { ctx: Ctx }) {
  const { activity } = ctx.d;
  return (
    <>
      <h1>Changes</h1>
      <p className="lead">Every check, newest first. Open one to see flagged frames, and frames whose image still matched.</p>
      <div className="panel">
        {activity.length ? activity.map((a) => <Row key={a.id} a={a} />) : <p className="empty">Checks will be listed here with the time they ran.</p>}
      </div>
    </>
  );
}

function label(a: Activity): [string, string] {
  if (a.status === 'failed') return ['bad', 'Failed'];
  if (a.status === 'running') return ['run', 'In progress'];
  if (a.is_baseline) return ['ok', `Baseline saved, ${a.frames} frames`];
  if (a.added_count && a.added_count === a.change_count) {
    return ['chg', a.added_count === 1 ? 'A new design has been added' : `${a.added_count} new designs have been added`];
  }
  if (a.change_count) return ['chg', `${a.change_count} frame${a.change_count > 1 ? 's' : ''} changed`];
  if (a.match_count) return ['ok', `No visual changes · ${a.match_count} matched`];
  return ['ok', 'No visual changes'];
}

function Row({ a }: { a: Activity }) {
  const [rows, setRows] = useState<Change[] | null>(null);
  const [matched, setMatched] = useState<Match[] | null>(null);
  const [err, setErr] = useState('');
  const [tone, text] = label(a);
  const canOpen = a.status === 'complete' && !a.is_baseline && (a.change_count > 0 || a.match_count > 0);

  // Fetched only when opened; state survives polling because the row stays mounted.
  const onToggle = (e: SyntheticEvent<HTMLDetailsElement>) => {
    if (!e.currentTarget.open || !canOpen || rows || matched) return;
    Promise.all([
      a.change_count ? api.changes(a.watcher_id, a.id) : Promise.resolve([] as Change[]),
      a.match_count ? api.matches(a.watcher_id, a.id) : Promise.resolve([] as Match[]),
    ]).then(([c, m]) => { setRows(c); setMatched(m); }).catch((x: Error) => setErr(x.message));
  };

  return (
    <details className="item" onToggle={onToggle}>
      <summary><div className="top">
        <div><span className="name">{a.file_name}</span><div className="st"><i className={`dot ${tone}`} />{text}</div></div>
        <span className="sub">{when(a.taken_at)}{canOpen ? ' · show' : ''}</span>
      </div></summary>
      <div className="cards">
        {err && <div className="msg">{err}</div>}
        {canOpen && !rows && !matched && !err && <span className="sub">Loading…</span>}
        {rows?.map((c) => (
          <div className="card" key={c.id}>
            <b>{c.page} / {c.name}</b>
            <span className="sub"> {c.type === 'added' ? 'A new design has been added' : c.type}{c.diff_ratio != null ? `, ${(c.diff_ratio * 100).toFixed(2)}% of pixels` : ''}</span>
            <div className="imgs">
              {([['Before', fileUrl(c.before_url)], ['After', fileUrl(c.after_url)], ['Difference', fileUrl(c.diff_url)]] as const).map(([l, u]) => (
                <figure key={l}>
                  <figcaption>{l}</figcaption>
                  {u ? <Shot url={u} alt={`${l}: ${c.name ?? ''}`} /> : <span className="sub">–</span>}
                </figure>
              ))}
            </div>
          </div>
        ))}
        {matched?.map((m) => (
          <div className="card" key={m.node_id}>
            <b>{m.page} / {m.name}</b>
            <span className="sub"> {m.reason === 'identical' ? 'same image as last check, not flagged' : `under the noise floor (${((m.diff_ratio ?? 0) * 100).toFixed(2)}% of pixels), not flagged`}</span>
            <div className="imgs">
              {([['Before', fileUrl(m.before_url)], ['After', fileUrl(m.after_url)]] as const).map(([l, u]) => (
                <figure key={l}>
                  <figcaption>{l}</figcaption>
                  {u ? <Shot url={u} alt={`${l}: ${m.name ?? ''}`} /> : <span className="sub">–</span>}
                </figure>
              ))}
            </div>
          </div>
        ))}
      </div>
    </details>
  );
}

/** Cross-origin snapshot images need the dashboard password; same-origin pages load them directly. */
function Shot({ url, alt }: { url: string; alt: string }) {
  const [src, setSrc] = useState(url);
  useEffect(() => {
    const auth = authHeader();
    if (!auth) { setSrc(url); return; }
    let objectUrl = '';
    let gone = false;
    fetch(url, { headers: auth })
      .then((res) => (res.ok ? res.blob() : Promise.reject(new Error('image'))))
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        if (!gone) setSrc(objectUrl);
      })
      .catch(() => { if (!gone) setSrc(url); });
    return () => {
      gone = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);
  return <a href={src} target="_blank" rel="noopener noreferrer"><img loading="lazy" src={src} alt={alt} /></a>;
}
