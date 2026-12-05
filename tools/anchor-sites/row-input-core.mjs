// The rows with input: the pure part of the second pass of the rows' survey (row-input.mjs). It judges nothing.
//
// A reading is what the page shows at one moment: the hairline layer's lines and dots by id and state, the sites
// the scene's last drawn event carries and their state, and the address. Nothing else is compared. For a press two
// more things are looked at, apart, to say whether the press changed the page: where the focus is, and how many
// things stand open.

/** The head of every line: the survey's name and the commit the judged dist was built from. */
export const headOf=built=>`survey with input, nothing judged, BUILT ${built}: `;

const markMap=r=>new Map((r.marks??[]).filter(m=>m.part==='line'||m.part==='dot').map(m=>[`${m.part} ${m.id}`,m.state??'no state']));
const siteMap=r=>new Map((r.anchors??[]).map(a=>[a.id,a.facing?'facing':'turned away']));
const sorted=m=>[...m].sort(([a],[b])=>a<b?-1:a>b?1:0);

/** What a reading holds, in a form that can be laid beside another: lines and dots by id and state, sites and their state, the address. */
export function keyOf(reading){
  return {address:reading.address,marks:sorted(markMap(reading)).map(([k,s])=>`${k}: ${s}`),sites:sorted(siteMap(reading)).map(([k,s])=>`${k}: ${s}`)};
}

/** What changed from one reading to the next, in words; an empty list when nothing did. */
export function changesOf(before,after){
  const out=[],pair=(a,b,name)=>{
    for(const k of [...new Set([...a.keys(),...b.keys()])].sort()){
      if(!a.has(k))out.push(`${name(k)} came (${b.get(k)})`);else if(!b.has(k))out.push(`${name(k)} went`);
      else if(a.get(k)!==b.get(k))out.push(`${name(k)}: ${a.get(k)}, then ${b.get(k)}`);}};
  pair(markMap(before),markMap(after),k=>k);
  pair(siteMap(before),siteMap(after),k=>`site ${k} in the drawn event`);
  if(before.address!==after.address)out.push(`the address: ${before.address}, then ${after.address}`);
  return out;
}

/** Whether a press changed the page: the address, where the focus is, how many things stand open. */
export function pageChangeOf(before,after){
  const out=[];
  if(before.address!==after.address)out.push('the address changed to '+after.address);
  if((before.focus??'')!==(after.focus??''))out.push(`the focus moved from ${before.focus} to ${after.focus}`);
  if((before.open??0)!==(after.open??0))out.push(`open things: ${before.open??0}, then ${after.open??0}`);
  return out;
}

/**
 * The reader's own control, for one screen: what the pass read at rest, counted. Marks by part (lines, dots, the rest),
 * the sites of the drawn event and how many of them face. It is the instrument's proof that it can read, not a reading of the rows.
 */
export const restWords=reading=>'at rest it read '+countWords(reading);

/** A reading, counted: the marks by part, the sites of the drawn event and how many face. */
function countWords(reading){
  const marks=reading?.marks??[],sites=reading?.anchors??[],n=part=>marks.filter(m=>m.part===part).length;
  return `${marks.length} marks`+(marks.length?` (${n('line')} lines, ${n('dot')} dots, ${marks.length-n('line')-n('dot')} others)`:'')+
    ` and ${sites.length} sites in the drawn event`+(sites.length?` (${sites.filter(a=>a.facing).length} facing)`:'');
}

const round=v=>Math.round(v),boxWords=b=>`[${b.map(round).join(', ')}]`;

/**
 * A row not reached at first, as it stood before any scroll: what lies on top at the row's middle (tag, class, first words),
 * the row's box, and its panel's box. The panel is the nearest box above the row that clips or scrolls up and down.
 * before: {mid,inside,top:{tag,cls,words}|null,rowBox,panel:{tag,cls,box,overflow,at,room}|null,closedIn:the closed disclosure's head|null,drawn}.
 */
export function beforeWords(b,lead='before any scroll: '){
  const at=boxWords(b.mid),t=b.top,p=b.panel,cls=c=>c?`class "${c}"`:'no class';
  return lead+(t?`on top at the row's middle ${at}: ${t.tag}, ${cls(t.cls)}, ${t.words?`"${t.words}"`:'no words'}`
      :`nothing is on top: the row's middle ${at} ${b.inside?'has nothing under it':'is outside the picture'}`)+
    `; the row's box ${boxWords(b.rowBox)}; its panel: `+(p?`${p.tag}, ${cls(p.cls)}, box ${boxWords(p.box)}, overflow-y ${p.overflow}, scrolled ${round(p.at)} of ${round(p.room)} px`
      :'none (nothing above the row clips or scrolls up and down)')+
    (b.drawn===false?(b.closedIn!=null?`; the row is not drawn: it sits inside a closed disclosure ("${b.closedIn}")`:'; the browser says the row is not drawn'):'');
}

/**
 * The scroll that brings a row into view inside its own panel: {by} in px, so that the row's middle comes to the middle of
 * the part of the panel that is in the picture, as far as the panel can go. Or {why}: the reason no scroll is made.
 * Only a panel that a person can scroll is scrolled (overflow-y auto or scroll). A row that is not drawn is not scrolled to.
 */
export function scrollPlan(b,[,vh]){
  const none=why=>({why:why+'; nothing was scrolled'}),p=b.panel;
  if(b.drawn===false)return none((b.closedIn!=null?`the row is not drawn: it sits inside a closed disclosure ("${b.closedIn}")`:'the browser says the row is not drawn')+'; no scroll can show it');
  if(!p)return none('nothing above the row scrolls up and down');
  if(p.overflow!=='auto'&&p.overflow!=='scroll')return none(`its panel clips and does not scroll for a person (overflow-y ${p.overflow})`);
  if(!(p.room>=1))return none('its panel has nothing to scroll');
  const top=Math.max(0,p.box[1]),bottom=Math.min(vh,p.box[1]+p.box[3]),want=b.mid[1]-(top+bottom)/2;
  const by=round(Math.min(p.room-p.at,Math.max(-p.at,want)));
  return by===0?none('its panel can scroll no further that way'):{by};
}

/**
 * The opening of a disclosure by a press on its head, as an observation of its own: what the page showed before and
 * after, what the opening alone did to the lines, dots, sites and address, where the focus went, how many things stand
 * open, and whether the head can take keyboard focus (a reading; no key is pressed). It is never a row's answer.
 * o: {name,tabIndex,unopened:the reading before the press,opened:the reading after it,open:whether the disclosure stood open after it,
 * headScroll:{by,at,room}|absent, when the head had first to be brought into view inside its panel}.
 */
export function openingWords(o){
  const h=o.headScroll;
  return (h?`its head was first brought into view: its panel scrolled by ${h.by} px (to ${round(h.at)} of ${round(h.room)} px) | `:'')+
    `before the press: closed; the page showed ${countWords(o.unopened)} | after the press: ${o.open?'open':'still closed'}; the page showed ${countWords(o.opened)} | `+
    `the opening alone: ${changesOf(o.unopened,o.opened).join('; ')||'no line or dot came or went, no site changed, the address stayed'} | `+
    `the focus after the press: ${o.opened.focus}; things standing open: ${o.unopened.open??0}, then ${o.opened.open??0} | `+
    `its head can take keyboard focus: ${o.tabIndex>=0?'yes':'no'} (the browser gives it tabIndex ${o.tabIndex}); no key was pressed`;
}

/** What one row did under input, step by step, and whether it answered in any way. */
function rowOf(row){
  const s=row.steps,did=[];let answered=false,pagePress=false;
  // A row not reached at first: what stood there before any scroll, then the scroll, then what the scroll alone did.
  // What the scroll alone did is not the row answering: the row's steps are laid beside the reading after the scroll.
  // A row inside a closed disclosure: the disclosure is opened by a press on its head, and the row is tried after that. The opening is
  // an observation of its own (openingWords) and never the row's answer: the row's steps are laid beside the page as it stood open.
  const o=row.opening,fresh=o?['the screen was loaded fresh after it']:[];
  if(row.before)did.push(beforeWords(row.before));
  if(o?.open)did.push(`its disclosure "${o.name}" was opened by a press on its head (pointer down and up)${o.headScroll?', the head first brought into view inside its panel':''}; the row was tried after that`);
  if(row.after)did.push(beforeWords(row.after,'after the opening, before any scroll: '));
  if(row.scroll){const c=row.scroll;
    did.push(`brought into view: its panel scrolled by ${c.by} px (to ${round(c.at)} of ${round(c.room)} px); the row's middle now ${boxWords(c.mid)}`);
    if(s)did.push('the scroll alone: '+(changesOf(c.unscrolled,s.rest).join('; ')||'nothing'));}
  if(!s){if(row.before)did.push(row.reach,...fresh);return {did,answered,pagePress,tried:false};}
  const asWas=o?'as it stood with the disclosure open':'as at rest';
  const back=(name,r)=>{const c=changesOf(s.rest,r);if(c.length)answered=true;did.push(`${name}: ${c.length?'not '+asWas+': '+c.join('; '):asWas}`);};
  const over=changesOf(s.rest,s.over);if(over.length)answered=true;
  did.push('pointer over: '+(over.join('; ')||'nothing'));
  back('pointer away',s.away);
  // The press on the head leaves the focus on the head, and the next press on any thing that takes no focus takes it from
  // whatever held it (it goes to the body). That is neither the row's answer nor the opening's, and is said apart.
  // Ruled by the lead, 5 December 2026, 8:26 AM MT.
  const left=!!o&&s.rest.focus!=='body'&&s.rest.focus===o.opened.focus&&s.press.focus==='body';
  const press=changesOf(s.rest,s.press),page=pageChangeOf(s.rest,s.press).filter(x=>!(left&&x.startsWith('the focus moved')));
  if(press.length||page.length)answered=true;pagePress=page.length>0;
  did.push('press: '+(press.join('; ')||(page.length?'nothing in the lines, dots, sites or address':'nothing'))+(page.length?`; the page changed: ${page.join(', ')}; the screen was loaded fresh after it`:'')+
    (left?'; the press took the focus the opening had left on the head, as a press on any thing that takes no focus does; not the row\'s answer':''));
  if(s.pressAway)back('pointer away after the press',s.pressAway);
  if(s.focus){const f=changesOf(s.rest,s.focus);if(f.length)answered=true;did.push(`focus on ${row.takesFocus}: ${f.join('; ')||'nothing'}`);}
  did.push(...fresh);
  return {did,answered,pagePress,tried:true};
}

/**
 * The pass, sorted. pages: [{code,atRest:the screen's reading at rest,rows:[{words,value,named:[site ids],lineAtRest,reach,takesFocus,steps:{rest,over,away,press,pressAway?,focus?}|null,
 * and for a row not reached at first: before (see beforeWords), opening (see openingWords)|absent, after (as before, read after the
 * opening when the row was still not reached)|absent, scroll:{by,at,room,mid,unscrolled:the reading before the scroll}|absent}]}].
 * It makes no verdict.
 */
export function inputOf(pages){
  const all=pages.flatMap(p=>p.rows.map(row=>({screen:p.code,words:row.words,sites:row.named??[],lineAtRest:!!row.lineAtRest,reach:row.reach,atFirst:!row.before,drawn:row.before?.drawn!==false,
    scrolled:!!row.scroll,opening:row.opening??null,focused:!!row.steps?.focus,...rowOf(row)})));
  // The openings, one entry for each disclosure of a screen; under it, the presses that showed the same are laid together.
  const openings=[];
  for(const x of all.filter(x=>x.opening)){
    let d=openings.find(d=>d.screen===x.screen&&d.name===x.opening.name);if(!d)openings.push(d={screen:x.screen,name:x.opening.name,presses:0,seen:[]});
    const words=openingWords(x.opening);let w=d.seen.find(w=>w.words===words);if(!w)d.seen.push(w={words,rows:[]});
    d.presses++;w.rows.push(x.words);}
  const tried=all.filter(r=>r.tried),answered=tried.filter(r=>r.answered);
  const kept=pages.filter(p=>p.atRest),sum=f=>kept.reduce((n,p)=>n+f(p.atRest),0),nMarks=r=>(r.marks??[]).length,nSites=r=>(r.anchors??[]).length;
  return {rows:all,answered,openings,notReached:all.filter(r=>!r.tried),notReachedAtFirst:all.filter(r=>!r.atFirst),notReadAtRest:all.filter(r=>r.sites.length&&!r.lineAtRest),
    control:kept.length===pages.length?{screens:pages.length,withMarks:kept.filter(p=>nMarks(p.atRest)).length,marks:sum(nMarks),withSites:kept.filter(p=>nSites(p.atRest)).length,sites:sum(nSites)}
      :{screens:pages.length,notKept:pages.length-kept.length},
    counts:{screens:pages.length,rows:all.length,notDrawn:all.filter(r=>!r.drawn).length,tried:tried.length,answered:answered.length,nothing:tried.length-answered.length,notReached:all.length-tried.length,afterScroll:tried.filter(r=>r.scrolled).length,
      afterOpening:tried.filter(r=>r.opening).length,openings:openings.reduce((n,d)=>n+d.presses,0),
      pressesChangedPage:tried.filter(r=>r.pagePress).length,focused:all.filter(r=>r.focused).length}};
}

/** The pass's lines, every one headed with the survey's name and the build. The first names the limits, the second is the reader's own control; the last counts, and says no verdict is made. */
export function inputLines(r,{built,limits}){
  const out=['limits: '+limits],show=x=>x.tried?x.did.join(' | '):x.reach;
  const k=r.control;
  out.push('the reader\'s own control: '+(k.notKept?`no rest reading was kept for ${k.notKept} of ${k.screens} screens`
    :`at rest it read marks on ${k.withMarks} of ${k.screens} screens (${k.marks} marks in all) and sites in the drawn event on ${k.withSites} of ${k.screens} (${k.sites} in all). This is the instrument's proof that it can read, not a reading of the rows`));
  out.push('rows that answered input in any way: '+r.answered.length);
  for(const x of r.answered)out.push(`  ${x.screen} "${x.words}": ${show(x)}`);
  out.push('the rows NOT READ AT REST in the first pass (a site named, no line at rest): '+r.notReadAtRest.length);
  for(const x of r.notReadAtRest)out.push(`  ${x.screen} "${x.words}" (${x.sites.join(', ')}): ${show(x)}`);
  if(r.notReachedAtFirst.length){
    out.push(`rows not reached at first: ${r.notReachedAtFirst.length}. For each: what stood there before any scroll, then what was done`);
    for(const x of r.notReachedAtFirst)out.push(`  ${x.screen} "${x.words}": ${x.did.join(' | ')}`);}
  if(r.openings.length){
    out.push(`disclosures opened by a press on their head: ${r.openings.length}, by ${r.counts.openings} presses, each on a fresh load, one for each row inside. `+
      'An observation of its own: never counted as a row\'s answer, and nothing read after it is carried to a row at rest');
    for(const d of r.openings)for(const w of d.seen)out.push(`  ${d.screen} "${d.name}", `+
      (d.seen.length===1&&d.presses>1?`${d.presses} presses, the same each time`:`the press made for ${w.rows.map(n=>`"${n}"`).join(', ')}`)+': '+w.words);}
  out.push('rows not reached, and not tried: '+r.notReached.length);
  for(const x of r.notReached)out.push(`  ${x.screen} "${x.words}": ${x.reach}`);
  const c=r.counts;
  out.push(`${c.screens} screens, ${c.rows} rows (${c.rows-c.notDrawn} drawn at rest, ${c.notDrawn} not drawn): ${c.tried} tried, ${c.answered} answered, ${c.nothing} did nothing, ${c.notReached} not reached; ${c.afterOpening} tried only after their disclosure was opened by a press; ${c.afterScroll} tried only after a scroll inside their own panel; ${c.pressesChangedPage} presses on a row changed the page; ${c.focused} rows took focus. No verdict is made and no check hangs on this`);
  return out.map(l=>headOf(built)+l);
}
