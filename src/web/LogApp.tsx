import { useEffect, useMemo, useState } from 'react';
import type { ServerStatus } from '../core/models.ts';
import { makeSnapshot } from '../core/snapshot.ts';
import { loadStatus, PAGE_URL, savedStatus } from './api.ts';
import { LogView } from './Log.tsx';
import { type LogPage, loadLog, runParam } from './log.ts';

const EMPTY: ServerStatus = { published: null, fetchedAt: null, checkedAt: null, error: null, live: null };

export default function LogApp() {
  const [page, setPage] = useState<LogPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<ServerStatus | null>(savedStatus);

  useEffect(() => {
    loadLog(runParam(location.search)).then(setPage, (e) => setError(e instanceof Error ? e.message : String(e)));
    loadStatus().then(setStatus, () => {});
  }, []);

  useEffect(() => {
    if (page) document.title = `${page.entry.title} · I-5 Express Lanes log`;
  }, [page]);

  const snap = useMemo(() => makeSnapshot(status ?? EMPTY, Date.now()), [status]);
  return <LogView page={page} error={error} snap={snap} loaded={status !== null} path={location.pathname} pageUrl={PAGE_URL} />;
}
