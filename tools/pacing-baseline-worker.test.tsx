import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {Worker as Thread} from 'node:worker_threads';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {expect, it, vi} from 'vitest';
import {LocalStudy} from '../src/app/LocalStudy';
import {CaseContext, SessionPanel} from '../src/app/SessionPanels';
import {emptyBook} from '../src/app/caseSession';
import {byCode} from '../src/app/routes';
import {wallBookReducer as reduce, type WallAction, type WallBook} from '../src/app/wallPoint';

// Adapt only the event transport. The application supplies the worker URL, Run
// handler, reducer and panel. No solver or prerecorded reply is injected here.
class TestModuleWorker {
  private thread: Thread;
  onmessage?: (event: {data: unknown}) => void;
  onerror?: (error: Error) => void;
  constructor(url: URL, options: {type: string}) {
    expect(options.type).toBe('module');
    expect(fileURLToPath(url)).toBe(resolve('src/engine/worker.mjs'));
    this.thread = new Thread(`
      const {parentPort, workerData} = require('node:worker_threads');
      globalThis.self = {postMessage: (value, transfer) => parentPort.postMessage(value, transfer)};
      import(workerData).then(() => parentPort.on('message', data => self.onmessage({data})));
    `, {eval: true, workerData: url.href, execArgv: []});
    this.thread.on('message', data => this.onmessage?.({data}));
    this.thread.on('error', error => this.onerror?.(error));
  }
  postMessage(value: unknown) { this.thread.postMessage(value); }
  terminate() { void this.thread.terminate(); }
}

type Props = {
  children?: React.ReactNode, value?: string, 'data-guide-target'?: string,
  onChange?: (e: {target: {value: string}}) => void, onClick?: () => Promise<void>
};
function* elements(nodes: React.ReactNode): Generator<React.ReactElement<Props>> {
  for (const node of React.Children.toArray(nodes)) {
    if (!React.isValidElement<Props>(node)) continue;
    yield node;
    yield* elements(node.props.children);
  }
}

function run(book: WallBook, code: 'PL-1' | 'PL-3', value: string, dispatch: (a: WallAction) => void) {
  let activate: (() => Promise<void>) | undefined;
  function ReadControls() {
    const body = LocalStudy({session: book.current!, code, dispatch});
    const controls = [...elements(body)];
    if (code === 'PL-1') {
      const select = controls.find(el => el.type === 'select');
      expect(select?.props.onChange).toBeTypeOf('function');
      if (select!.props.value !== value) select!.props.onChange!({target: {value}});
    }
    activate = controls.find(el => el.props['data-guide-target'] === 'run-study')?.props.onClick;
    return body;
  }
  renderToStaticMarkup(<ReadControls/>);
  if (!activate) throw new Error('Missing Run local study action');
  return activate();
}

// Where the calculation stands. On PL-4 it is the pane's first block since 5 December 2026
// (the lead's orders of 12:13 and 12:36 AM MT: the answer stands first, the Before line
// directly above it); on PL-1 and PL-3 it is the last part of the study section. So the
// reader finds it by its own hooks wherever it stands: the Before line, then the result's
// card or the line that says none is saved. The record is the pane without those.
const calcParts=/<p data-guide-target="computed-before">[^<]*<\/p>|<div data-computed-study[^>]*>[\s\S]*?<\/p><\/div>|<p>No calculation saved for this selection\.[\s\S]*?<\/p>/g;
function calculation(html: string) {
  const found=html.match(calcParts)??[],results=found.filter(part=>!part.startsWith('<p data-guide-target='));
  // One result, the card or the line, never both; at most one Before line, and it stands directly above the result.
  expect(results.length).toBe(1);expect(found.length-results.length).toBeLessThanOrEqual(1);
  expect(html).toContain(found.join(''));
  const record=html.replace(calcParts,'');
  // The hooks took the calculation and nothing more: the record still holds the state line,
  // the plan select and the study section's own heading.
  expect(record).toMatch(/<div class="_state_[^"]*">[^<]+<b>\/<\/b>/);
  expect(record).toContain('data-guide-target="plan-version"');expect(record).toContain('aria-label="Local wall study"><h3>Local wall study</h3>');
  return {record,local:found.join('')};
}

function readPanel(book: WallBook, code: string) {
  const html = renderToStaticMarkup(<CaseContext.Provider value={{book, dispatch() { throw Error('Read only'); }}}>
    <SessionPanel screen={byCode(code)}/>
  </CaseContext.Provider>);
  const {record, local: study} = calculation(html);
  const rows = (s: string) => Object.fromEntries([...s.matchAll(/<dt>([^<]+)<\/dt><dd>([^<]+)<\/dd>/g)].map(m => [m[1], m[2]]));
  return {record: rows(record), study: rows(study), noSaved: study.includes('No calculation saved for this selection.'),
    before: study.match(/Before · [^<]+/)?.[0]};
}

it('keeps individual pacing, the completed full baseline and the recorded plan independent', async () => {
  vi.stubGlobal('Worker', TestModuleWorker);
  let book = reduce(emptyBook(), {type: 'enter', code: 'PL-1'});
  const dispatch = (a: WallAction) => { book = reduce(book, a); };
  try {
    for (const value of ['0', '25']) {
      await run(book, 'PL-1', value, dispatch);
      expect(readPanel(book, 'PL-1').study).toEqual({Pacing: `Site ${Number(value) + 1}`,
        'Sites tested': '1', 'Loops found': '3', Lines: '0', Length: '0 mm', Points: '0'});
      expect(book.current!.baseline).toBeNull();
    }
    await run(book, 'PL-1', 'all', dispatch);
    const baseline = book.current!.baseline;
    expect(baseline).toEqual(expect.objectContaining({tested: 26, siteId: null, lineCount: 0}));
    expect(baseline!.loops).toHaveLength(3);

    // Let a genuine Site 7 answer arrive after the visitor changes plans.
    // This tests rejected stale state, not browser unmount or cancellation.
    const late = run(book, 'PL-1', '6', dispatch);
    dispatch({type: 'choose', version: 'v2'});
    await late;
    dispatch({type: 'enter', code: 'PL-4'});
    const before = readPanel(book, 'PL-4');
    expect(before).toMatchObject({noSaved: true, study: {}, before: 'Before · 3 loops from 26 sites with no treatment lines.',
      record: {Lines: '2', Length: '46 mm', Points: '14', 'Recorded result': '0 loops'}});
    expect(book.current!.baseline).toBe(baseline);

    dispatch({type: 'enter', code: 'PL-3'});
    await run(book, 'PL-3', 'all', dispatch);
    dispatch({type: 'enter', code: 'PL-4'});
    expect(readPanel(book, 'PL-4')).toEqual({...before, noSaved: false, study: {
      Pacing: 'All sites', 'Sites tested': '26', 'Loops found': '0', Lines: '2', Length: '46 mm', Points: '14'
    }});
    expect(book.current!.baseline).toBe(baseline);
  } finally { vi.unstubAllGlobals(); }
}, 15000);
