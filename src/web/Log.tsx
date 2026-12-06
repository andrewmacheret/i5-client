import type { ReactNode } from 'react';
import * as Format from '../core/format.ts';
import type { Snapshot } from '../core/snapshot.ts';
import type { Block, DiffRow, DocumentDiff, Line, LogPage, LogSummary, Span } from './log.ts';
import { wsdotCheck } from './Page.tsx';
import { Callout, Card } from './parts.tsx';

// The log page: what the server did on one Publish run, with links to the runs before and after.
// No data loading here, so tests can render it with any entry.

export interface LogViewProps {
  page: LogPage | null;
  error: string | null;
  /** For the server's last WSDOT check */
  snap: Snapshot;
  loaded: boolean;
  /** This page's path, for the Older and Newer links */
  path: string;
  pageUrl: string;
}

const at = (ms: number) => `${Format.shortDate(ms)} ${Format.clock(ms)}`;

export function LogView({ page, error, snap, loaded, path, pageUrl }: LogViewProps) {
  const check = wsdotCheck(snap, loaded);
  const link = (s: LogSummary) => `${path}?run=${s.id}`;
  return (
    <main className="app log">
      <header className="header">
        <div>
          <div className="title-row">
            <a className="home" href="https://andrewmacheret.com/">
              <img src="https://andrewmacheret.com/favicon.svg" alt="andrewmacheret.com" width="20" height="20" />
            </a>
            <span className="slash" aria-hidden="true">/</span>
            <a className="crumb" href={pageUrl}>
              I-5 Express Lanes
            </a>
            <span className="slash" aria-hidden="true">/</span>
            <h1>Log</h1>
          </div>
          <p>What the server read from WSDOT, and what changed for drivers, each time something happened.</p>
        </div>
      </header>

      <p className={`log-check ${check.warn ? 'warn-text' : ''}`}>{check.text}</p>

      {error && (
        <Callout tone="bad" icon="warning" title="Couldn't load the log">
          {error}
        </Callout>
      )}
      {!page && !error && <p className="hint">Loading…</p>}
      {page && (
        <>
          <LogNav page={page} link={link} path={path} />
          <Card className="log-entry">
            <h2 className="log-title">{page.entry.title}</h2>
            <p className="hint">
              {at(page.entry.at)}
              {page.entry.id !== page.latest.id && ' · not the latest'}
            </p>
            {page.entry.alarms.length > 0 && (
              <div className="log-alarms">
                <Callout tone="warn" icon="warning" title={page.entry.alarms.length === 1 ? 'Needs a look' : 'Need a look'}>
                  {page.entry.alarms.map((a) => (
                    <span key={a} className="log-alarm">
                      {a}
                    </span>
                  ))}
                </Callout>
              </div>
            )}
            <Blocks blocks={page.entry.blocks} />
          </Card>
          <LogNav page={page} link={link} path={path} />
        </>
      )}

      <footer className="footer">
        <a href={pageUrl}>Express lanes</a>
        <span aria-hidden="true">·</span>
        <a href="https://andrewmacheret.com/">More projects</a>
        <span aria-hidden="true">·</span>
        <a href="https://github.com/andrewmacheret/i5-server-lambdas">Source</a>
      </footer>
    </main>
  );
}

function LogNav({ page, link, path }: { page: LogPage; link: (s: LogSummary) => string; path: string }) {
  const { previous, next, latest, entry } = page;
  return (
    <nav className="log-nav">
      {previous ? (
        <a href={link(previous)} title={`${at(previous.at)}: ${previous.title}`}>
          ← Older
        </a>
      ) : (
        <span className="hint">Oldest</span>
      )}
      {entry.id !== latest.id && <a href={path}>Latest</a>}
      {next ? (
        <a href={link(next)} title={`${at(next.at)}: ${next.title}`}>
          Newer →
        </a>
      ) : (
        <span className="hint">Latest</span>
      )}
    </nav>
  );
}

// The review's blocks, drawn like the email's HTML but with the page's styles

const spans = (line: Line): Span[] => (typeof line === 'string' ? [{ text: line }] : line.map((s) => (typeof s === 'string' ? { text: s } : s)));

function LineView({ line }: { line: Line }) {
  return (
    <>
      {spans(line).map((s, i) => {
        const cls = [s.tone ? `tone-${s.tone}` : '', s.bold ? 'strong' : '', s.code ? 'mono' : ''].filter(Boolean).join(' ');
        const inner: ReactNode = cls ? <span className={cls}>{s.text}</span> : s.text;
        return s.link ? (
          <a key={i} href={s.link}>
            {inner}
          </a>
        ) : (
          <span key={i}>{inner}</span>
        );
      })}
    </>
  );
}

/** Line numbers as short ranges, like "14-19, 22" */
function ranges(nums: number[]): string {
  const sorted = [...new Set(nums)].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < sorted.length; i++) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++;
    parts.push(i === j ? `${sorted[i]}` : `${sorted[i]}-${sorted[j]}`);
    i = j;
  }
  return parts.join(', ');
}

function DiffSummary({ diff }: { diff: DocumentDiff }) {
  const rows = [
    { label: 'Lines added', tone: 'good', text: diff.added.length ? ranges(diff.added) : 'none' },
    { label: 'Lines removed', tone: 'bad', text: diff.removed.length ? `${ranges(diff.removed)} (old line numbers)` : 'none' },
    {
      label: 'Lines modified',
      tone: 'warn',
      text: diff.modified.length ? diff.modified.map((m) => (m.old === m.new ? `${m.new}` : `${m.new} (was ${m.old})`)).join(', ') : 'none',
    },
  ];
  return (
    <p className="diff-summary">
      {rows.map((r) => (
        <span key={r.label}>
          <span className={`tone-${r.tone} strong`}>{r.label}:</span> {r.text}
        </span>
      ))}
    </p>
  );
}

function Row({ row, compared }: { row: DiffRow; compared: boolean }) {
  const cls = row.op === '+' ? 'added' : row.op === '-' ? 'removed' : '';
  return (
    <tr className={cls}>
      {compared && <td className="num">{row.old ?? ''}</td>}
      <td className="num">{row.new ?? ''}</td>
      {compared && <td className="op">{row.op === ' ' ? '' : row.op}</td>}
      <td className="text">
        {row.words ? row.words.map((p, i) => (p.changed ? <mark key={i}>{p.text}</mark> : <span key={i}>{p.text}</span>)) : row.text}
      </td>
    </tr>
  );
}

function BlockView({ block: b }: { block: Block }) {
  switch (b.kind) {
    case 'title':
      return <h3 className="log-doc">{b.text}</h3>;
    case 'heading':
      return <h4>{b.text}</h4>;
    case 'para':
      return (
        <p>
          <LineView line={b.line} />
        </p>
      );
    case 'label':
      return <p className="log-label">{b.text}</p>;
    case 'list':
      return (
        <ul>
          {b.items.map((item, i) => (
            <li key={i}>
              <LineView line={item.line} />
              {item.blocks && <Blocks blocks={item.blocks} />}
            </li>
          ))}
        </ul>
      );
    case 'quote':
      return (
        <blockquote>
          {b.lines.map((l, i) => (
            <div key={i}>{l}</div>
          ))}
        </blockquote>
      );
    case 'code':
      return <pre>{b.lines.join('\n')}</pre>;
    case 'details':
      return (
        <details>
          <summary>{b.summary}</summary>
          <Blocks blocks={b.blocks} />
        </details>
      );
    case 'diff':
      return (
        <>
          <div className="diff">
            <table>
              <tbody>
                {b.diff.rows.map((r, i) => (
                  <Row key={i} row={r} compared={b.compared} />
                ))}
              </tbody>
            </table>
          </div>
          {b.compared && <DiffSummary diff={b.diff} />}
        </>
      );
  }
}

export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="blocks">
      {blocks.map((b, i) => (
        <BlockView key={i} block={b} />
      ))}
    </div>
  );
}
