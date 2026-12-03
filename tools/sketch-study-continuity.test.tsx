import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {describe, expect, it} from 'vitest';
import {approvedPlan, emptyBook, exportBlock, type ResultSummary, type Session} from '../src/app/caseSession';
import {CaseContext, SessionPanel} from '../src/app/SessionPanels';
import {byCode, demo, resolveRoute, screenPath} from '../src/app/routes';
import {wallBookReducer as reduce, type WallBook} from '../src/app/wallPoint';
import {engine, fixturePaths} from '../src/engine/index.mjs';

// Reducer, solver and React markup only. This does not press Test or Run,
// mount a browser, measure layout, or exercise the browser's worker transport.
const recorded = () => fixturePaths(approvedPlan);
function copied() {
  const book = reduce(emptyBook(), {type: 'enter', code: 'PL-2'});
  return reduce(book, {type: 'editSketch', paths: recorded()});
}
function openStudy(book: WallBook) {
  const route = resolveRoute(screenPath('PL-3', demo));
  if (route.kind !== 'screen' || route.patient?.slug !== demo.slug) throw Error('Not the same case');
  return reduce(book, {type: 'enter', code: route.screen.code});
}
function markup(book: WallBook) {
  const dispatch = () => { throw Error('Unexpected render-time command'); };
  return renderToStaticMarkup(<CaseContext.Provider value={{book, dispatch, phoneChart: true}}>
    <SessionPanel screen={byCode('PL-3')}/>
  </CaseContext.Provider>);
}
function calculate(s: Session): ResultSummary {
  const r = engine(s.caseId, s.sketch!, {siteId: null});
  return {caseId: r.caseId, version: String(r.version), space: r.space, siteId: null,
    lineCount: r.lines.length, lengthMm: r.totalLengthMm, pointCount: r.pointCount,
    tested: r.tested.length, loops: r.loops.map(({name, ms}) => ({name, ms}))};
}
function resultRows(book: WallBook) {
  const table = markup(book).match(/<div data-computed-study[^>]*><h3>Last completed calculation<\/h3><dl>(.*?)<\/dl>/s);
  expect(table, 'read the computed table, not a row from the recorded plan').not.toBeNull();
  return Object.fromEntries([...table![1].matchAll(/<dt>([^<]+)<\/dt><dd>([^<]+)<\/dd>/g)].map(m => [m[1], m[2]]));
}
const finish = (book: WallBook, from: Session, result: ResultSummary) =>
  reduce(book, {type: 'engineResult', from, version: 'sketch', result});

describe('from a wall sketch to its local study', () => {
  it('carries the same unsignable drawing into the study with no saved calculation', () => {
    const drawing = copied(), study = openStudy(drawing);
    expect(study.wallScreen).toBe('PL-3');
    expect(study.current).toBe(drawing.current);
    expect(study.current).toMatchObject({selected: 'sketch', sketch: recorded(), result: null, signature: null});
    expect(exportBlock(study.current!)).toContain('cannot be signed or exported');
    const html = markup(study);
    expect(html).toContain('No recorded plan values apply.');
    expect(html).toContain('No calculation saved for this selection.');
    expect(html).toMatch(/<button[^>]*>Run local study<\/button>/);
    expect(html).not.toContain('data-computed-study');
  });

  it('clears the previous answer on edit and cannot apply a late result to the changed drawing', () => {
    const study = openStudy(copied()), first = study.current!, previous = calculate(first);
    const done = finish(study, first, previous);
    expect(resultRows(done)).toEqual({Pacing: 'All sites', 'Sites tested': '26', 'Loops found': '0',
      Lines: '2', Length: '46 mm', Points: '14'});
    const returning = reduce(done, {type: 'enter', code: 'PL-2'});
    const revised = openStudy(reduce(returning, {type: 'editSketch', paths: first.sketch!.slice(0, 1)}));
    expect(finish(revised, first, previous)).toBe(revised);
    expect(revised.current?.result).toBeNull();
    expect(markup(revised)).not.toContain('data-computed-study');
    const fresh = finish(revised, revised.current!, calculate(revised.current!));
    expect(resultRows(fresh)).toEqual({Pacing: 'All sites', 'Sites tested': '26', 'Loops found': '1',
      Lines: '1', Length: '28 mm', Points: '8'});
    expect(fresh.current?.selected).toBe('sketch');
    expect(first.sketch).toEqual(recorded());
  });
});
