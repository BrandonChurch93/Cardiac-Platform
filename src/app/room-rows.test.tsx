import React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {expect,it,vi} from 'vitest';
import {addresses} from './routes';
import {emptyBook} from './caseSession';
import {wallBookReducer} from './wallPoint';
import {Workspace} from './Workspace';
import {CaseContext} from './SessionPanels';

// The lead's rulings 50 to 53 of 4 December, at the medium breakpoint and wider (the
// band a render without a browser is in): the fixed rows are the top line and the
// bottom line. The view, the patient, the case number and the Demo data chip stand in
// the top line. The title is the heading of the open main panel's place and the
// previous and next links stand in its foot. Nothing stands in the main area but the
// room and the bottom line's row.
// Lead, 6 December 2026, 4:32 PM MT: on the demo case home (Wren, FI-1) the record stands bare as in its Round 6 draft and has no foot; its previous and next links, the scan link, Model limits and Working copy stand in one row of case actions immediately above the bottom line's row, and nowhere else. Every other screen as before.
// Lead, 6 December 2026, 4:57 PM MT: on the wide demo case home only, those adjacent case-action and beat sections share a single compact visual foot row.
vi.mock('react',async original=>{
  const react=await original<typeof import('react')>();
  return {...react,useSyncExternalStore:<T,>(subscribe:(cb:()=>void)=>()=>void,read:()=>T,server?:()=>T)=>
    react.useSyncExternalStore(subscribe,read,server??read)};
});
const text=(h:string)=>h.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
const count=(h:string,re:RegExp)=>[...h.matchAll(re)].length;
const routes=[...addresses].filter(([,r])=>r.kind==='screen');
it('has screens to read',()=>{expect(routes.length).toBeGreaterThan(30)});
it.each(routes.map(([path])=>path))('lays %s out as the top line, the room and the bottom line\'s row',path=>{
  const r=routes.find(([p])=>p===path)![1];if(r.kind!=='screen')throw Error('not a screen');
  const book=wallBookReducer(emptyBook(),{type:'enter',code:r.screen.code});
  const h=render(<CaseContext.Provider value={{book,dispatch:()=>{}}}><Workspace screen={r.screen} patient={r.patient}
    dockedTools={false} slot={()=>{}} open={()=>{}} play={()=>{}} previousStage=""/></CaseContext.Provider>);
  const top=h.match(/^<header\b[^>]*>.*?<\/header>/s)?.[0]??'',main=h.match(/<main\b[^>]*>.*<\/main>/s)?.[0]??'';
  expect(top).not.toBe('');expect(main).not.toBe('');
  // Between the top line and the main area there is no row.
  expect(h.slice(top.length)).toMatch(/^<main\b/);
  // The top line: the patient, the case number, the Demo data chip; the view on Findings.
  const line=text(top);
  if(r.patient){expect(line).toContain(r.patient.patient);expect(line).toContain('Case '+r.patient.id)}
  expect(top).toMatch(/<button[^>]*aria-haspopup="dialog"[^>]*><i[^>]*><\/i>Demo data<\/button>/);
  expect(count(h,/aria-label="Findings views"/g)).toBe(r.patient&&r.screen.group==='FI'?1:0);
  expect(count(top,/aria-label="Findings views"/g)).toBe(r.patient&&r.screen.group==='FI'?1:0);
  // One title, and it is the heading of a panel's place, on the case lists as on the 36 screens
  // (the lead's ruling of 6:22 PM MT, 5 December 2026: the case board is a panel in a place).
  expect(count(h,/<h1\b/g)).toBe(1);expect(count(top,/<h1\b/g)).toBe(0);
  const list=r.screen.code==='IN-2'||r.screen.code==='IN-3';
  const place=main.match(/<(?:div|aside)\b[^>]*data-panel-place="true"[^>]*>(.*)$/s)?.[1]??'';
  const wavePath=path==='/app/case/c-0417/findings/rhythm/wave/';
  const transport=main.match(/<section class="[^"]*_waveTransport_[^"]*"[^>]*>.*<\/section><\/main>$/s)?.[0]??'';
  const slabs=main.slice(main.indexOf('id="panel-layers"'),main.length-transport.length);
  if(wavePath){
    expect(place).toMatch(/^<section class="[^"]*_findings_[^"]*" aria-label="Wave findings">/);
    expect(slabs).toContain('id="panel-findings"');
    expect(slabs).not.toMatch(/_panelHead_|_panelFoot_|<h1\b/);
    expect(transport).toMatch(/<div class="[^"]*_workflow_[^"]*"><a href="\/app\/case\/c-0417\/findings\/rhythm\/channels\/">[^]*?Rhythm: channels<\/a><h1 tabindex="-1">Wave<\/h1><a href="\/app\/case\/c-0417\/findings\/rhythm\/wall\/">Rhythm: wall[^]*?<\/a><\/div>/);
  }else expect(place).toMatch(/^<div class="[^"]*_panelHead_[^"]*"><div class="[^"]*_eyebrow_[^"]*">.*?<\/div>\s*<h1\b/s);
  expect(count(main,/data-panel-place="true"/g)).toBe(1);
  // The links stand in that place's foot and nowhere else; the case lists have none.
  const foot=place.match(/<div class="[^"]*_panelFoot_[^"]*">.*$/s)?.[0]??'';
  expect(count(h,/class="[^"]*_workflow_[^"]*"/g)).toBe(list?0:1);
  if(wavePath){
    expect(count(transport,/class="[^"]*_workflow_[^"]*"/g)).toBe(1);
    expect(count(transport,/<summary>Working copy /g)).toBe(1);
    expect(slabs).not.toMatch(/_workflow_|<summary>Working copy |href="[^"]*\/findings\/rhythm\/(?:channels|wall)\/"/);
  }else if(path==='/app/case/c-0417/findings/'){
    const rail=main.match(/<section aria-label="Case actions" data-case-utilities="">(.*?)<\/section><div class="[^"]*_beatRow_/s)?.[1]??'';
    expect(count(main,/data-case-utilities=""/g)).toBe(1);
    expect(count(rail,/<(?:a|summary)\b/g)).toBe(5);
    for(const word of ['Review this case’s scan series','Twin review','Rhythm: scar','Model limits','Working copy'])expect(text(rail)).toContain(word);
    expect(count(rail,/class="[^"]*_workflow_[^"]*"/g)).toBe(1);
    for(const action of [/<a\b[^>]*\bhref="\/app\/case\/c-0417\/twin\/scan\/"[^>]*>Review this case’s scan series →<\/a>/g,/<summary\b[^>]*>Working copy /g]){
      expect(count(h,action)).toBe(1);expect(count(rail,action)).toBe(count(h,action));
    }
    expect(place.split('aria-label="Explore the case"')[0]).not.toMatch(/_panelFoot_|_workflow_|_limitsLink_|Review this case’s scan series|Working copy/);
  }else expect(count(foot,/class="[^"]*_workflow_[^"]*"/g)).toBe(list?0:1);
  if(wavePath){
    expect(count(h,/>Model limits<\/a>/g)).toBe(1);
    expect(place).toMatch(/^<section[^>]*aria-label="Wave findings"[^>]*>(?:(?!<\/section>).)*<footer><span>[^<]+<\/span><a href="[^"]+">Model limits<\/a><\/footer><\/section>/s);
  }else if(path==='/app/case/c-0417/findings/'){
    const rail=main.match(/<section aria-label="Case actions" data-case-utilities="">(.*?)<\/section><div class="[^"]*_beatRow_/s)?.[1]??'';
    expect(count(h,/>Model limits<\/a>/g)).toBe(1);expect(count(h,/>Model limits<\/a>/g)).toBe(count(rail,/>Model limits<\/a>/g));
  }else expect(count(h,/class="[^"]*_limitsLink_[^"]*"/g)).toBe(count(foot,/class="[^"]*_limitsLink_[^"]*"/g));
  // The main area ends with the bottom line's row: the wave screen's trace and scrubber,
  // or the one-row beat line in its row.
  expect(main).toMatch(/(?:<section class="[^"]*_waveTransport_[^"]*".*<\/section>|<div class="[^"]*_beatRow_[^"]*"><section class="[^"]*_beat_[^"]*" aria-label="Wave playback" data-beat-line="(?:paused|playing)"[^>]*>.*<\/section><\/div>)<\/main>$/s);
  expect(count(main,/_waveTransport_|_beatRow_/g)).toBe(1);
});
