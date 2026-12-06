import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { ServerStatus } from '../src/core/models.ts';
import { makeSnapshot } from '../src/core/snapshot.ts';
import { LogView } from '../src/web/Log.tsx';
import type { LogPage } from '../src/web/log.ts';
import { Page } from '../src/web/Page.tsx';

// Renders the log page from a real /log response, made by i5-server-lambdas' code when two
// models read WSDOT's Nov. 27 page differently.

const { page }: { page: LogPage } = JSON.parse(readFileSync(new URL('./fixtures/log-disagree.json', import.meta.url), 'utf8'));
const confident: { at: number; status: ServerStatus } = JSON.parse(readFileSync(new URL('./fixtures/confident.json', import.meta.url), 'utf8'));
const PAGE_URL = 'https://andrewmacheret.com/projects/i5';

function render(p: LogPage) {
  const html = renderToStaticMarkup(
    <LogView page={p} error={null} snap={makeSnapshot(confident.status, confident.at)} loaded path="/projects/i5/log" pageUrl={PAGE_URL} />,
  );
  const text = html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');
  return { html, text };
}

describe('the log page', () => {
  it('shows the entry, what needs a look, and the diff', () => {
    const { html, text } = render(page);
    expect(text).toContain('The models disagree');
    expect(text).toContain('Needs a look');
    expect(text).toContain("gemini-4-hydrogen and gpt-oss-120b disagree on WSDOT's page (version");
    expect(text).toContain('Two readings of WSDOT disagree');
    expect(text).toMatch(/Lines added: [\d, -]+/);
    expect(html).toContain('<tr class="added">');
    expect(html).toContain('<mark>');
    expect(text).toContain('Checked WSDOT at');
    expect(text).not.toMatch(/undefined|NaN|null/);
  });

  it('links to the runs before and after it, and to the latest', () => {
    const older = { ...page.previous!, id: '1796000000000' };
    const newer = { id: '1796200000000', at: 1796200000000, title: 'No change for drivers', alarms: [] };
    const { html } = render({ ...page, previous: older, next: newer, latest: newer });
    expect(html).toContain('href="/projects/i5/log?run=1796000000000"');
    expect(html).toContain('href="/projects/i5/log?run=1796200000000"');
    expect(html).toContain('href="/projects/i5/log">Latest</a>');
    // The latest has no Latest link, and the first has no Older one
    const first = render({ ...page, previous: null }).html;
    expect(first).not.toContain('Older');
    expect(first).not.toContain('>Latest</a>');
  });
});

it("links the page's last WSDOT check to the log", () => {
  const html = renderToStaticMarkup(
    <Page
      snap={makeSnapshot(confident.status, confident.at)}
      loaded={confident.status}
      loadError={null}
      refreshing={false}
      preview={false}
      onRefresh={() => {}}
      apiUrl="https://i5.andrewmacheret.com"
      pageUrl={PAGE_URL}
    />,
  );
  expect(html).toMatch(/<a class="log-link" href="log"[^>]*>Checked WSDOT at /);
});
