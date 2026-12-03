import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect, it} from 'vitest';
import {CaseContext} from '../src/app/SessionPanels';
import {Workspace} from '../src/app/Workspace';
import {emptyBook} from '../src/app/caseSession';
import {byCode, demo} from '../src/app/routes';
import {wallBookReducer as reduce, type WallBook} from '../src/app/wallPoint';
import {engine, fixturePaths} from '../src/engine/index.mjs';

// Product state + panel text only. This never clicks a control, runs a Worker,
// paints a viewport, or claims that two passages fit in a phone screenshot.
const enter = (book: WallBook, code: string) => reduce(book, {type: 'enter', code});
const rowPairs = (s: string) => Object.fromEntries([...s.matchAll(/<dt>([^<]+)<\/dt><dd>([^<]+)<\/dd>/g)].map(m => [m[1], m[2]]));
function compare(book: WallBook, checkpoint: string) {
  const html = renderToStaticMarkup(<CaseContext.Provider value={{
    book: enter(book, 'PL-4'), dispatch: () => { throw Error('Static read dispatched an action'); }, phoneChart: true,
  }}><Workspace screen={byCode('PL-4')} patient={demo} dockedTools={false} slot={() => {}} open={() => {}} play={() => {}} previousStage="Plan"/></CaseContext.Provider>);
  const local = /<section\b[^>]*aria-label="Local wall study"[^>]*>([\s\S]*?)<\/section>/.exec(html);
  if (!local) throw Error('No local wall study on the comparison screen');
  const beforeLocal = html.slice(0, local.index);
  const option = /<option\b[^>]*\bselected=""[^>]*>([^<]+)<\/option>/.exec(beforeLocal);
  const view = {
    selection: option?.[1], recorded: rowPairs(beforeLocal), calculated: rowPairs(local[1]),
    recordedCaption: beforeLocal.includes('The plan details above are recorded values.'),
    sketchCaption: beforeLocal.includes('No recorded plan values apply.'),
    noSaved: local[1].includes('No calculation saved for this selection.'),
    // Read the result's own heading, not any heading elsewhere in the panel.
    calcHeading: /<div data-computed-study[^>]*>\s*<h3>([^<]+)<\/h3>/.exec(local[1])?.[1] ?? null,
    before: /data-guide-target="computed-before">([^<]+)<\/p>/.exec(local[1])?.[1] ?? null,
  };
  // Optional evidence output, from the panel under test, not the expected rows.
  // A rendered string is neither a browser visit nor evidence of visible fit.
  if (process.env.CARDIAC_COMPARE_ROWS === '1') {
    const note = /<p>(User sketch · [^<]+|The plan details above are recorded values\.)<\/p>/.exec(beforeLocal)?.[1] ?? null;
    console.info('CARDIAC_COMPARE_ROW ' + JSON.stringify({checkpoint, ...view, selectionNote: note}));
  }
  return view;
}
function solve(book: WallBook) {
  const s = book.current!;
  const paths = s.selected === 'sketch' ? s.sketch! : fixturePaths(s.selected === 'none' ? 'baseline' : s.selected);
  const r = engine(s.caseId, paths, {siteId: null});
  return {type: 'engineResult' as const, from: s, version: s.selected, result: {
    caseId: r.caseId, version: String(r.version), siteId: null, space: r.space,
    lineCount: r.lines.length, lengthMm: r.totalLengthMm, pointCount: r.pointCount,
    tested: r.tested.length, loops: r.loops.map(({name, ms}) => ({name, ms})),
  }};
}

it('keeps the recorded plan, the edited sketch calculation and an unrun comparison distinct', () => {
  const cold = enter(emptyBook(), 'PL-4');
  expect(compare(cold, 'Recorded v2 on entry')).toEqual({
    selection: 'Plan v2 — recorded approved version',
    recorded: {Lines: '2', Length: '46 mm', Points: '14', 'Recorded result': '0 loops'}, calculated: {},
    recordedCaption: true, sketchCaption: false, noSaved: true, calcHeading: null, before: null,
  });
  const draw = enter(cold, 'PL-2');
  const copy = reduce(draw, {type: 'editSketch', paths: fixturePaths('v2')});
  // The actual wall editor's Remove last line submits the shortened list.
  const trimmed = reduce(copy, {type: 'editSketch', paths: copy.current!.sketch!.slice(0, -1)});
  const run = enter(trimmed, 'PL-3');
  const completed = solve(run);
  const result = enter(reduce(run, completed), 'PL-4');
  expect(compare(result, 'One-line sketch after its own calculation')).toEqual({
    selection: 'Wall sketch — this sitting only', recorded: {},
    calculated: {Pacing: 'All sites', 'Sites tested': '26', 'Loops found': '1', Lines: '1', Length: '28 mm', Points: '8'},
    recordedCaption: false, sketchCaption: true, noSaved: false,
    calcHeading: expect.stringMatching(/^(?:Last completed calculation|After · Calculated for the applied sketch)$/), before: null,
  });
  const switched = reduce(result, {type: 'choose', version: 'v1'});
  expect(compare(switched, 'Recorded v1 selected after that calculation')).toEqual({
    selection: 'Plan v1 — recorded comparison',
    recorded: {Lines: '3', Length: '61 mm', Points: 'Not in record', 'Recorded result': 'Loop 2 still starts'}, calculated: {},
    recordedCaption: true, sketchCaption: false, noSaved: true, calcHeading: null, before: null,
  });
  expect(reduce(switched, completed)).toBe(switched);
  expect(switched.current!.sketch).toEqual(result.current!.sketch);
});

it('shows a real, separately computed before value even after a plan change', () => {
  const baseline = reduce(enter(emptyBook(), 'PL-1'), {type: 'choose', version: 'none'});
  expect(baseline.current!.baseline).toBeNull();
  const solved = reduce(baseline, solve(baseline));
  const switched = reduce(solved, {type: 'choose', version: 'v1'});
  const view = compare(switched, 'Separate control: v1 after a genuine no-cut calculation');
  expect(view.before).toBe('Before · 3 loops from 26 sites in the completed no-cut calculation.');
  expect(view.calculated).toEqual({});
  expect(view.noSaved).toBe(true);
});
