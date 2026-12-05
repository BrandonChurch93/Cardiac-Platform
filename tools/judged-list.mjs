// A list of planned observations, not evidence that any view was captured or judged.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {gitBytes} from './phase-two-witness.mjs';

export const begin='<!-- phase-2-judged-list:begin -->', end='<!-- phase-2-judged-list:end -->';
// git by absolute path with the gate's fixed child environment, never through the caller's PATH.
export const committedBytes=p=>gitBytes(['show','HEAD:'+p]);
export const committed=p=>committedBytes(p).toString('utf8');
const positive=n=>Number.isSafeInteger(n)&&n>0;
const one=(xs,why)=>{assert.equal(xs.length,1,why);return xs[0];};
const cell=x=>{assert.equal(typeof x,'string');assert(x.length&&!/[|\r\n]/.test(x),'Invalid ledger cell');return x;};
const row=(...values)=>'| '+values.map(cell).join(' | ')+' |';

export function judgedList(cfg,cut){
  const rows=[],nulls=[],seen=new Set();
  const addr=code=>cfg.routes.app+one(cfg.screens.filter(s=>s.code===code),'Unresolved screen '+code).address;
  const section=code=>{one(cfg.site.sections.filter(s=>s.code===code),'Unresolved section '+code);return cfg.routes.site+'#'+code.toLowerCase();};
  const key=id=>one(cfg.keys.filter(k=>k.id===id),'Unknown approved key '+id);
  const size=ref=>{
    const refKey=/^keys\[([\w-]+)\]$/.exec(ref);
    const v=refKey?key(refKey[1]):/^(?:formats\.\w+|layout\.sizes\.\w+|card\.web)$/.test(ref)?ref.split('.').reduce((p,k)=>p?.[k],cfg):null;
    assert(v&&positive(v.width)&&positive(v.height),'Unresolved size '+ref);
    return v.width+'×'+v.height;
  };
  const add=(unit,id,kind,what,where,px,frames,keys,pose='—',rate='—')=>{
    assert(!seen.has(unit+'/'+id),'Duplicate id '+unit+'/'+id);seen.add(unit+'/'+id);
    rows.push(row(unit,id,kind,what,where,px,frames,keys,pose,rate));
  };
  assert.deepEqual(cfg.units.map(u=>u.id).sort(),['film','findings','handoff','heart','loop','plan','site','twin']);
  assert(positive(cut.frames)&&cut.fps===cfg.film.fps);
  assert.equal(cut.shots[0].first,0);assert.equal(cut.shots.at(-1).out,cut.frames);
  cut.shots.forEach((s,i)=>assert(Number.isSafeInteger(s.first)&&positive(s.out)&&s.out>s.first&&(!i||s.first===cut.shots[i-1].out),'Invalid cut list'));
  for(const u of cfg.units){
    assert.equal(u.stills.length,4);assert(u.clip&&!Array.isArray(u.clip));u.keys.forEach(key);
    for(const [kind,x] of [...u.stills.map(x=>['still',x]),['clip',u.clip]]){
      const id=x.id??(kind==='clip'?'clip':null);assert(id);
      if(u.id==='film')assert(positive(x.landmark),'Missing film landmark for '+id);
      let where,projectedKeys=[],pose='—';
      if(Object.hasOwn(x,'pose')){
        if(x.pose===null){pose='not set';nulls.push(u.id+'/'+id+': pose');}
        else pose=JSON.stringify(x.pose);
      }
      if(Object.hasOwn(x,'landmark')){
        const lm=one(cfg.film.landmarks.filter(v=>v.n===x.landmark),'Unresolved landmark '+x.landmark+' for '+id);
        const shot=one(cut.shots.filter(v=>v.id===lm.shot),'Missing shot '+lm.shot), f=cut.landmarks[lm.id];
        assert(Number.isSafeInteger(f)&&f>=shot.first&&f<shot.out,'Unresolved/out-of-shot film landmark '+lm.id+' for '+id);
        where=lm.shot+' '+lm.id+' @ '+f;projectedKeys=cfg.film.shots[lm.shot].keys;
        if(kind==='clip'){
          const a=f-x.framesBefore,b=f+x.framesAfter;
          assert(positive(x.framesBefore)&&positive(x.framesAfter)&&b-a===x.frames&&a>=0&&b<=cut.frames,'Invalid landmark clip '+id);
          where+='; frames ['+a+','+b+')';
        }
      }else if(x.screen)where=addr(x.screen);
      else if(x.section)where=section(x.section);
      else if(u.id==='loop'){
        assert(positive(cfg.card.frames));
        if(kind==='clip'){assert(positive(x.plays)&&x.frames===x.plays*cfg.card.frames);where='loop [0,'+cfg.card.frames+') × '+x.plays;}
        else{assert(Number.isSafeInteger(x.frame)&&x.frame>=0&&x.frame<cfg.card.frames);where='loop frame '+x.frame;}
      }else if(u.id==='heart'&&kind==='still'&&Object.hasOwn(x,'pose'))where='heart study view';
      else if(kind==='clip'&&u.id!=='film')where='screen: not in config';
      assert(where,'Missing location for '+u.id+'/'+id);
      if(kind==='clip')assert(positive(x.frames),'Missing clip frame count: '+u.id);
      if(x.key)projectedKeys=[x.key];projectedKeys.forEach(key);
      const keys=[...projectedKeys,...(u.keys.length?['unit: '+u.keys.join(', ')]:[])].join('; ')||'—';
      add(u.id,id,kind,x.what,where,size(x.size),kind==='clip'?String(x.frames):'—',keys,pose);
    }
  }
  const unspecified='not specified by kit';
  add('whole-product','play-the-case','clip','one recording of "Play the case" from start to finish','whole application',unspecified,unspecified,'—','—',unspecified);
  add('whole-product','site-to-app','clip','one recording of the site scrolled from top to bottom and into the application','whole site into application',unspecified,unspecified,'—','—',unspecified);
  assert.equal(rows.length,42);
  const header=row('Unit','ID / config slot','Kind','What','Where','Pixels','Clip frames','Approved key (row / unit context)','Pose','Capture rate');
  return {rows,nulls,unspecifiedCount:rows.slice(-2).flatMap(r=>r.split(' | ')).filter(s=>s.replace(/ \|$/,'')===unspecified).length,
    block:[begin,header,row(...Array(10).fill('---')),...rows,end].join('\n')};
}

// How the gate decides that the block will display as the table. It is decided
// for GitHub's view of the ledger (GitHub Flavored Markdown, then GitHub's HTML
// filter). The gate does not try to understand Markdown in general. It accepts
// one plain shape and refuses, with the line number, whatever it cannot place:
//  0. The whole ledger is UTF-8 with LF line ends only: no carriage-return
//     byte anywhere, no byte-order mark, no other control character except
//     TAB, no Unicode line or paragraph separator. GitHub ends a line at a
//     carriage return and skips a leading byte-order mark; the gate splits on
//     LF only, so with either in the file the two would not be reading the
//     same lines. The refusal names the byte and its offset in the file.
//  1. Up to the end of the block, outside code fences, no line may hold "<"
//     followed by a letter, "/", "!" or "?", except the two marker lines. That
//     rules out every raw HTML element, comment, declaration and literal
//     comment opener, whether it would hide the table or only looks as if it
//     might: details, a hidden div, script, style, template, pre, textarea.
//  2. A code fence counts only when it starts in the first column. An indented
//     fence line outside a fence is refused, because whether it opens a block
//     depends on the list around it. The heading and the block must be outside
//     every fence. A line that starts with "$$" (a math block) is refused.
//  3. There is exactly one line "## Judged list", and no other line anywhere
//     outside a fence that reads as a heading of that name (trailing blanks, a
//     different level, indented, closing "#", other letter case, or underlined).
//     The first line of the file is not "---". Between it and the block there
//     are empty lines only, and at least one: nothing at all can come between,
//     so nothing between can be read as a heading, a table, a quote or math.
//  4. After the block, "<" followed by a letter, "/", "!" or "?" is allowed only
//     inside a one-line code span.
//  5. The block's bytes equal the generated block exactly (LF only, no trailing
//     space), which fixes the header row, the delimiter row and all 42 rows.
//  6. By position, not by spelling: the block is the first table in the file.
//     Above the begin marker no line, inside a code fence or not, may be a
//     table delimiter row (cells of hyphens with optional colons, with a "|"
//     or a ":" somewhere) once quote marks, list marks and indentation are
//     stripped from its front, and none may hold a raw HTML table or heading
//     tag. So whatever a table above is called, and whatever it sits in, the
//     first table a reader meets is the block. Tables after the block are not
//     looked at.
//  7. Above the block and inside it, inside a code fence or not: no dollar
//     sign and no backslash before "(" or "[" (the three ways the page starts
//     math; whether math opened above the block can swallow it on the file
//     page is not known, so it is refused). Inside the block also no "<"
//     followed by a letter, "/", "!" or "?".
// What is accepted is reported from the ledger's own bytes: the block's
// SHA-256, its length in bytes and its number of rows.
const html=/<[A-Za-z\/!?]/;
// A heading line that holds the word "judged" in any letter case, however the
// rest of it is spelled: the "#" form at any level, read with indentation,
// quote marks and list marks taken off, or any line underlined with "=" or "-".
// Only one such line may stand in the file: the "## Judged list" directly above
// the block (the lead's ruling of December 4, 2026, 8:05 PM MT). A look-alike
// with a list or a table under it would be the one a reader finds.
const headingAlike=(lines,i)=>/judged/i.test(lines[i])&&(fronts(lines[i]).some(s=>/^#{1,6}(?:[ \t]|$)/.test(s))||
  lines[i].trim()!==''&&fronts(lines[i+1]??'').some(s=>/^(?:=+|-+)[ \t]*$/.test(s)));
// Rule 6. The front of a line with its containers taken off one at a time: the
// line itself, then without leading blanks, a quote mark or a list mark, and so
// on until nothing more comes off. A delimiter row at any of those stages counts.
const fronts=s=>{const out=[s];for(;;){const m=/^[ \t]*(?:>|[-+*](?=[ \t]|$)|\d{1,9}[.)](?=[ \t]|$))?[ \t]*/.exec(s);if(!m[0])return out;s=s.slice(m[0].length);out.push(s);}};
const delimiterRow=s=>/^\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/.test(s)&&/[|:]/.test(s);
const tableTag=/<\/?(?:table|thead|tbody|tfoot|caption|colgroup|col|tr|td|th|h[1-6])(?![A-Za-z0-9-])/i;
// Rule 0, on the bytes, before anything is decoded. Returns nothing or throws
// naming the first offending byte and its offset from the start of the file.
function refuseUnsureBytes(raw){
  const hex=n=>'0x'+n.toString(16).toUpperCase().padStart(2,'0');
  const no=(i,what)=>{throw Error('Cannot tell that the Phase 2 judged list displays as a table: ledger byte offset '+i+' is '+what+
    '; the ledger must be UTF-8 with LF line ends only, no byte-order mark and no other control character');};
  for(let i=0;i<raw.length;i++){
    const c=raw[i];
    if(c===0x0D)no(i,'a carriage return ('+hex(c)+')');
    if(c<0x20&&c!==0x0A&&c!==0x09||c===0x7F)no(i,'a control character ('+hex(c)+')');
    if(c===0xEF&&raw[i+1]===0xBB&&raw[i+2]===0xBF)no(i,'a byte-order mark (0xEF 0xBB 0xBF)');
    if(c===0xC2&&raw[i+1]>=0x80&&raw[i+1]<=0x9F)no(i,'a control character (0xC2 '+hex(raw[i+1])+')');
    if(c===0xE2&&raw[i+1]===0x80&&(raw[i+2]===0xA8||raw[i+2]===0xA9))no(i,'a line or paragraph separator (0xE2 0x80 '+hex(raw[i+2])+')');
  }
}
export function matchJudgedList(progress,expected){
  const raw=Buffer.isBuffer(progress)?progress:Buffer.from(progress);
  refuseUnsureBytes(raw);
  let text;try{text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(raw);}catch{throw Error('Cannot tell that the Phase 2 judged list displays as a table: the ledger is not valid UTF-8');}
  const lines=text.split('\n'),offset=[],heads=[],alike=[];
  const refuse=(i,why)=>{throw Error('Cannot tell that the Phase 2 judged list displays as a table: ledger line '+(i+1)+' '+why);};
  assert(lines.filter(x=>x===begin).length===1&&lines.filter(x=>x===end).length===1,'Missing/duplicate Phase 2 ledger block');
  const a=lines.indexOf(begin),b=lines.indexOf(end);assert(b>a,'Phase 2 ledger block markers are out of order');
  // GitHub's file page reads a file whose first line is "---" as a header block
  // (front matter) and shows it as a table of its own above the page.
  if(/^---[ \t]*$/.test(lines[0]))refuse(0,'is "---": the file page would read the top of the ledger as a header block, and the real ledger has none');
  let fence=null,opened=-1,at=0;
  for(const [i,s] of lines.entries()){
    offset.push(at);at+=Buffer.byteLength(s)+1;
    if(i<a){
      // Rule 6, before anything is known about fences: a fence the gate reads may not be one on the page.
      if(fronts(s).some(delimiterRow))refuse(i,'is a table delimiter row above the block (read with quote marks, list marks and indentation stripped); the judged list must be the first table in the file');
      if(tableTag.test(s))refuse(i,'holds a raw HTML table or heading tag above the block; the judged list must be the first table in the file');
    }
    if(i<b&&i!==a){
      const where=i<a?'is above the block':'is inside the block';
      if(s.includes('$'))refuse(i,where+' and holds a dollar sign; the page could read it as the start of math');
      if(/\\[(\[]/.test(s))refuse(i,where+' and holds a backslash before "(" or "["; the page could read it as the start of math');
      if(i>a&&html.test(s))refuse(i,where+' and holds raw HTML or a comment opener');
    }
    if(i>b){
      if(headingAlike(lines,i))alike.push(i);
      if(s==='## Judged list')heads.push(i);
      if(html.test(s.replace(/`[^`\n]*`/g,'')))refuse(i,'holds raw HTML after the block, outside a one-line code span');
      continue;
    }
    if(fence){
      if(i>=a)refuse(i,'is inside the code fence opened on line '+(opened+1));
      const close=/^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(s);
      if(close&&close[1][0]===fence[0]&&close[1].length>=fence.length)fence=null;
      continue;
    }
    if(i>=a)continue;
    const open=/^([ \t]*)(`{3,}|~{3,})(.*)$/.exec(s);
    if(open&&!(open[2][0]==='`'&&open[3].includes('`'))){
      if(open[1])refuse(i,'is an indented code fence; whether it opens a block depends on the list around it');
      fence=open[2];opened=i;continue;
    }
    if(html.test(s))refuse(i,'holds raw HTML or a comment opener before the block');
    if(/^[ \t]*\$\$/.test(s))refuse(i,'starts a math block before the block');
    if(headingAlike(lines,i))alike.push(i);
    if(s==='## Judged list')heads.push(i);
  }
  assert(heads.length===1,'Missing/duplicate Judged list section');
  // One heading of that name in the whole file, however it is spelled: a second
  // one with its own table above the real one would be the table a reader finds.
  for(const i of alike)if(i!==heads[0])refuse(i,'is a heading line that holds the word "judged"; line '+(heads[0]+1)+' is the one "## Judged list" and there must be no other such heading above or below the block');
  const start=heads[0];assert(start<a,'Phase 2 block must come after the Judged list heading');
  for(let i=start+1;i<a;i++)if(lines[i]!=='')refuse(i,'between the Judged list heading and the block is not empty; only empty lines may stand between them');
  if(a-start<2)refuse(a,'is the block marker directly under the Judged list heading; one empty line must stand between them');
  const bytes=raw.subarray(offset[a],offset[b]+Buffer.byteLength(end));
  // Reported from the ledger's own bytes, not from the generated text.
  if(bytes.equals(Buffer.from(expected)))return {sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,rows:b-a-3};
  const actual=lines.slice(a,b+1),wanted=expected.split('\n');
  for(let i=0;i<Math.max(actual.length,wanted.length);i++){
    if(actual[i]!==wanted[i]){
      const label=s=>s?.startsWith('| ')?s.split(' | ').slice(0,2).join('/').slice(2):s??'(absent)';
      throw Error('Phase 2 judged list differs on block line '+(i+1)+'; expected '+label(wanted[i])+', read '+label(actual[i])+'; rerun node tools/judged-list.mjs');
    }
  }
  throw Error('Phase 2 judged-list bytes differ');
}
export const currentList=()=>judgedList(JSON.parse(committed('config/showcase.json')),JSON.parse(committed('cut/DEFAULT-GRID.json')));
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)console.log(currentList().block);
