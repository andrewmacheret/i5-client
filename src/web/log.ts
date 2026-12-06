import { API_URL } from './api.ts';

// The server's log of Publish runs, from GET /log and /log/<id>. The shapes match
// i5-server-lambdas' src/lambda/log.ts and render.ts.

export type Tone = 'good' | 'bad' | 'warn' | 'muted';

export interface Span {
  text: string;
  tone?: Tone;
  bold?: boolean;
  link?: string;
  code?: boolean;
}

export type Line = string | (string | Span)[];

export interface DiffRow {
  op: ' ' | '-' | '+';
  text: string;
  old: number | null;
  new: number | null;
  words: { text: string; changed: boolean }[] | null;
}

export interface DocumentDiff {
  rows: DiffRow[];
  added: number[];
  removed: number[];
  modified: { old: number; new: number }[];
}

export type Block =
  | { kind: 'title'; text: string }
  | { kind: 'heading'; text: string }
  | { kind: 'para'; line: Line }
  | { kind: 'label'; text: string }
  | { kind: 'list'; items: { line: Line; blocks?: Block[] }[] }
  | { kind: 'quote'; lines: string[] }
  | { kind: 'code'; lines: string[] }
  | { kind: 'details'; summary: string; blocks: Block[] }
  | { kind: 'diff'; diff: DocumentDiff; compared: boolean };

export interface LogSummary {
  id: string;
  at: number;
  title: string;
  /** What needed a look, like "gemini-4-hydrogen and gpt-oss-120b disagree on WSDOT alert 727762" */
  alarms: string[];
}

export interface LogEntry extends LogSummary {
  emailed: boolean;
  blocks: Block[];
}

export interface LogPage {
  entry: LogEntry;
  previous: LogSummary | null;
  next: LogSummary | null;
  latest: LogSummary;
}

/** ?run=<id> shows that entry, otherwise the latest */
export const runParam = (search: string) => {
  const run = new URLSearchParams(search).get('run');
  return run && /^\d{13}$/.test(run) ? run : null;
};

export async function loadLog(run: string | null): Promise<LogPage> {
  const res = await fetch(`${API_URL}/log${run ? `/${run}` : ''}`, { cache: 'no-cache', signal: AbortSignal.timeout(20_000) });
  if (res.status === 404) throw new Error(run ? `There's no log entry ${run}.` : 'Nothing is logged yet.');
  if (!res.ok) throw new Error(`The server returned HTTP ${res.status}`);
  return (await res.json()) as LogPage;
}
