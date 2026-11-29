import type { RunResult, Watcher } from './types';

/** SQLite gives "YYYY-MM-DD HH:MM:SS" in UTC; normalise to ISO. */
const toDate = (t: string) => new Date(t.includes('T') ? t : t.replace(' ', 'T') + 'Z');

export function when(t: string | null | undefined, withRel = true): string {
  if (!t) return 'never';
  const d = toDate(t);
  const s = Math.round((Date.now() - d.getTime()) / 1000);
  const rel = s < 0 ? 'soon' : s < 60 ? 'just now' : s < 3600 ? `${Math.floor(s / 60)} min ago` : s < 86400 ? `${Math.floor(s / 3600)} h ago` : `${Math.floor(s / 86400)} d ago`;
  const abs = `${d.toISOString().slice(0, 16).replace('T', ' ')} UTC`;
  return withRel ? `${abs} (${rel})` : abs;
}

export const within24h = (t: string) => Date.now() - toDate(t).getTime() < 864e5;

export const lastResult = (w: Watcher): RunResult | null => (w.last_result ? (JSON.parse(w.last_result) as RunResult) : null);

export const erroredWatchers = (ws: Watcher[], running: string[]) =>
  ws.filter((w) => lastResult(w)?.status === 'error' && !running.includes(w.id));

/** Turn a raw error into a next step. */
export function hint(m = ''): string {
  if (/\b(401|403)\b/.test(m)) return 'Figma refused access. Reconnect with a fresh token, and check you can open this file in Figma.';
  if (/\b404\b/.test(m)) return 'Figma cannot find this file. It may have been deleted or moved. Remove it here if so.';
  if (/\b429\b/.test(m)) return 'Figma rate limit reached. Wait a few minutes, then retry.';
  if (/\b5\d\d\b/.test(m)) return 'Figma had a server problem. Retry in a few minutes.';
  if (/fetch failed|ENOTFOUND|ETIMEDOUT|ECONN/i.test(m)) return 'This server could not reach Figma. Check its internet connection.';
  return 'Retry the check. If it keeps failing, the message above says why.';
}

export type Tone = 'ok' | 'chg' | 'bad' | 'warn' | 'run' | '';
export function watcherStatus(w: Watcher, running: string[]): [Tone, string] {
  if (running.includes(w.id)) return ['run', 'Checking now…'];
  const r = lastResult(w);
  if (!r) return ['', 'Not checked yet'];
  switch (r.status) {
    case 'error': return ['bad', 'Check failed'];
    case 'baseline': return ['ok', `Baseline saved (${r.nodes} frames)`];
    case 'compared': return r.changes
      ? ['chg', r.additionsOnly
        ? (r.changes === 1 ? 'A new design has been added' : `${r.changes} new designs have been added`)
        : `${r.changes} frame${r.changes > 1 ? 's' : ''} changed`]
      : ['ok', r.matches ? `No visual changes · ${r.matches} matched` : 'No visual changes'];
    case 'skipped': return ['ok', r.reason === 'No new designs' ? 'No new designs' : 'Not re-rendered (Figma reported no save)'];
    default: return ['warn', 'Another check was already running'];
  }
}
