// A list of planned observations, not evidence that any view was captured or judged.
import assert from 'node:assert/strict';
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

export function matchJudgedList(progress,expected){
  // Never normalize CRLF, spaces, Unicode or the block's separators. Read
  // Markdown context before the heading as a fence/comment can start earlier.
  const raw=Buffer.isBuffer(progress)?progress:Buffer.from(progress);
  const lines=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(raw).split('\n'),visible=[],offset=[];
  let fence=null,comment=false,at=0;
  for(const s of lines){
    offset.push(at);at+=Buffer.byteLength(s)+1;
    visible.push(!fence&&!comment);
    if(fence){const close=/^ {0,3}(`{3,}|~{3,})[ \t]*\r?$/.exec(s);
      if(close&&close[1][0]===fence[0]&&close[1].length>=fence.length)fence=null;
      continue;}
    if(!comment){const open=/^ {0,3}(`{3,}|~{3,})(.*)$/.exec(s);
      if(open&&!(open[1][0]==='`'&&open[2].includes('`'))){fence=open[1];continue;}}
    // Explicit begin/end markers are single-line HTML comments themselves.
    // An inner marker must not release an already-open outer HTML comment.
    if(comment&&(s===begin||s===end))continue;
    for(let i=0;i<s.length;){const mark=comment?'-->':'<!--',j=s.indexOf(mark,i);
      if(j<0)break;comment=!comment;i=j+mark.length;}
  }
  const heads=lines.flatMap((s,i)=>visible[i]&&s==='## Judged list'?[i]:[]),start=heads[0];
  assert.equal(heads.length,1,'Missing/duplicate Judged list section');
  const stop=lines.findIndex((s,i)=>i>start&&visible[i]&&/^#{1,2} /.test(s));
  assert(lines.filter(x=>x===begin).length===1&&lines.filter(x=>x===end).length===1,'Missing/duplicate Phase 2 ledger block');
  const a=lines.indexOf(begin),b=lines.indexOf(end);
  assert(a>start&&b>a&&(stop<0||b<stop)&&visible.slice(a,b+1).every(Boolean),'Phase 2 block must be visible inside Judged list, outside fences/comments');
  const bytes=raw.subarray(offset[a],offset[b]+Buffer.byteLength(end));
  if(bytes.equals(Buffer.from(expected)))return;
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
