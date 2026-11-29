export interface Settings {
  hasToken: boolean; tokenHint: string | null; user: string | null;
  dailyUtc: string | null; runAt: string | null; running: string[]; now: string;
}
export interface Watcher {
  id: string; file_key: string; file_name: string | null; url: string | null;
  last_checked_at: string | null; last_result: string | null; snapshots: number; total_changes: number;
}
export type RunResult =
  | { status: 'error'; message: string; at: string }
  | { status: 'baseline'; nodes: number; at: string }
  | { status: 'compared'; nodes: number; changes: number; matches?: number; additionsOnly?: boolean; at: string }
  | { status: 'skipped'; reason: string; at: string }
  | { status: 'busy'; at: string };

export interface Activity {
  id: number; watcher_id: string; file_name: string; status: 'running' | 'complete' | 'failed';
  error: string | null; taken_at: string; change_count: number; added_count: number; match_count: number;
  frames: number; is_baseline: number;
}
export interface Change {
  id: number; node_id: string; name: string | null; page: string | null;
  type: 'added' | 'removed' | 'modified' | 'resized'; diff_ratio: number | null;
  before_url: string | null; after_url: string | null; diff_url: string | null;
}
export interface Match {
  node_id: string; name: string | null; page: string | null;
  reason: 'identical' | 'below_threshold'; diff_ratio: number | null;
  before_url: string | null; after_url: string | null;
}
export interface FailedRun { id: number; watcher_id: string; file_name: string; error: string | null; taken_at: string }
export interface FailedFrame { watcher_id: string; file_name: string; node_id: string; name: string; page: string; taken_at: string }
export interface Failures { runs: FailedRun[]; frames: FailedFrame[] }

export interface Dashboard { settings: Settings; watchers: Watcher[]; activity: Activity[]; failures: Failures }
export type View = 'overview' | 'changes' | 'failures';
export interface Ctx {
  d: Dashboard;
  act: (fn: () => Promise<unknown>) => Promise<void>;
  notify: (msg: string) => void;
  refresh: () => Promise<void>;
}
