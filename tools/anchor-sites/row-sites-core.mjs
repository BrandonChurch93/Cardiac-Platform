// The rows and their sites: the pure part of the survey (row-sites.mjs). It judges nothing.
//
// A row is an entry of a list the page shows beside the heart (its words and its value as written). The config may name
// a site on the heart for it: by an entry's own "anchor", or by a site (cases.<case>.sites.list[]) whose "value" is the
// entry. The page may draw a line from the row to the heart (the row's data-hairline-source, and the hairline layer's
// line with the id "source:<that word>"). This file pairs the three and lists what does not pair. No near match is made:
// a row is found in the config by its words as written (letters' case and runs of blanks apart), and by nothing else.

/** The survey's exit code: nothing was judged (as the diagnoses of scar-truth.mjs leave with 4). */
export const SURVEY_CODE=4;
const HEAD='survey, nothing judged: ';
const flat=s=>String(s??'').replace(/\s+/g,' ').trim().toLowerCase(),tight=s=>flat(s).replace(/ /g,'');
const isObject=o=>o!==null&&typeof o==='object';

/** Every object under a case, with its path as the config would be read ("cases.wren.channels[0]"), in the config's order. */
function walk(node,path,visit){
  if(!isObject(node))return;
  if(!Array.isArray(node))visit(node,path);
  for(const [k,v] of Array.isArray(node)?node.entries():Object.entries(node))walk(v,Array.isArray(node)?`${path}[${k}]`:`${path}.${k}`,visit);
}

/** The config's key of the case a page names by its case number ("c-0417" is cases.wren); null when no case carries it. */
export function caseKeyOf(config,caseNumber){
  const want=flat(caseNumber);if(!want)return null;
  for(const [key,c] of Object.entries(config?.cases??{}))if(isObject(c)&&flat(c.patient?.caseNumber?.value)===want)return key;
  return null;
}

/** The entries of a case whose name or label is the row's words as written. */
export function entriesOf(config,caseKey,words){
  const want=flat(words),found=[];if(!want||!caseKey)return found;
  walk(config?.cases?.[caseKey],'cases.'+caseKey,(o,path)=>{
    const by=typeof o.name==='string'&&flat(o.name)===want?'name':typeof o.label==='string'&&flat(o.label)===want?'label':null;
    if(by)found.push({path,by,anchor:typeof o.anchor==='string'?o.anchor:null,values:Array.isArray(o.values)?o.values.filter(v=>typeof v==='string'):[]});});
  return found;
}

/** The entries of a case whose value, written with its unit, is the row's value as written (blanks apart). Kept apart from the words. */
export function valueEntriesOf(config,caseKey,value){
  const want=tight(value),found=[];if(!want||!caseKey)return found;
  walk(config?.cases?.[caseKey],'cases.'+caseKey,(o,path)=>{
    if((typeof o.value==='number'||typeof o.value==='string')&&tight(String(o.value)+(typeof o.unit==='string'?o.unit:''))===want)found.push({path});});
  return found;
}

/** The sites of a case, as the config lists them. */
export function sitesOf(config,caseKey){
  const list=config?.cases?.[caseKey]?.sites?.list;
  return Array.isArray(list)?list.map((s,i)=>({id:s.id,value:s.value,path:`cases.${caseKey}.sites.list[${i}]`})):[];
}

/**
 * Which site the config names for a row. named: by an entry's anchor, or by a site whose value is the entry (or one of the
 * entry's values). byValue: only for a row with no entry by its words; what carries the row's value, given apart, naming nothing.
 */
export function siteOfRow(config,caseKey,row){
  const entries=entriesOf(config,caseKey,row.words),sites=sitesOf(config,caseKey),named=[],add=n=>{if(!named.some(m=>m.id===n.id))named.push(n);};
  for(const e of entries){
    if(e.anchor)add({id:e.anchor,by:e.path+'.anchor',listed:sites.some(s=>s.id===e.anchor)});
    for(const s of sites)if(s.value===e.path||e.values.includes(s.value))add({id:s.id,by:`${s.path}.value = ${s.value}`,listed:true});
  }
  const byValue=entries.length?[]:valueEntriesOf(config,caseKey,row.value).map(e=>({path:e.path,sites:sites.filter(s=>s.value===e.path).map(s=>s.id)}));
  return {entries,named,byValue};
}

const pointOf=p=>Array.isArray(p)?[p[0],p[1]]:isObject(p)?[p.x,p.y]:null;
/**
 * The line the page draws from a row: the hairline layer's line whose id is "source:" and the row's own source word.
 * Its end at the heart is the end nearest the site's point in the scene's drawn event when the event carries the site;
 * otherwise the line's first point, and the words say which.
 */
export function lineOfRow(row,marks,anchors=[]){
  if(!row.source)return {marked:false,drawn:false};
  const line=(marks??[]).find(m=>m.id==='source:'+row.source&&m.part==='line'&&m.kind==='source');
  if(!line)return {marked:true,drawn:false};
  const a=[line.x1,line.y1],b=[line.x2,line.y2],site=pointOf((anchors??[]).find(x=>x.id===row.source)?.screen),far=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
  const swap=site!==null&&far(b,site)<far(a,site);
  return {marked:true,drawn:true,id:line.id,state:line.state,heartEnd:swap?b:a,rowEnd:swap?a:b,endBy:site!==null?'the end nearest the site\'s point in the drawn event':'the line\'s first point'};
}

/** Where a line's far end lies, in words: what the pixel under it is, and which layer's own cells the place belongs to. */
export function endWordsOf(at){
  if(!at?.px)return 'outside the picture';
  const px=`(pixel [${at.px.join(', ')}])`;
  if(!at.onHeart)return 'off the heart\'s own pixels '+px;
  if(!at.placed)return `on the heart's own pixels ${px}; its chart cell is not found: ${at.reason}; the layer is not said`;
  const layer=at.scar&&at.channels?'on the Scar layer\'s own cells and on the Channels layer\'s':at.scar?'on the Scar layer\'s own cells, not on the Channels layer\'s'
    :at.channels?'on the Channels layer\'s own cells, not on the Scar layer\'s':'on neither the Scar layer\'s own cells nor the Channels layer\'s';
  return `on the heart's own pixels ${px}; chart cell [${at.cell.join(', ')}], ${at.name}; ${layer}`;
}

/**
 * The scene's picture when a page was read, from the scene's own readout (src/core/scene-readout.ts): how many steps its
 * frame-rate fallback had taken (quality.fallbackStep), each step as the scene logs it (quality.log), the tier and the pixel
 * ratio it then drew with. read:false where the page gives no readout, or one that does not say, or one whose count and log
 * do not agree: that is never taken for "not stepped down".
 */
export function pictureOf(readout){
  const q=readout?.quality,log=q?.log;
  if(!isObject(q)||!Number.isInteger(q.fallbackStep)||q.fallbackStep<0||!Array.isArray(log)||log.length!==q.fallbackStep)return {read:false};
  return {read:true,steps:q.fallbackStep,log:log.map(e=>`${e.kind} ${e.from} to ${e.to} at frame ${e.atFrame}`),pixelRatio:readout.canvas?.pixelRatio??null,tier:q.tier??null};
}
const pictureWords=p=>!p.read?'not read (the page gave no readout that says)':`${p.steps} steps${p.steps?` (${p.log.join(', ')})`:''}, tier "${p.tier}", pixel ratio ${p.pixelRatio}`;

/** The three words for where a row drawn at rest lies. "Drawn" is the browser's word and does not mean "in view". */
export const VIEW={window:'in the window',box:'in a scrolling box but outside what that box shows at rest',outside:'outside the window',
  none:'none of the three: cut off by a box that does not scroll',notRead:'not read'};
/**
 * Where a row drawn at rest lies, by the middle of its own box. at: {box:[x,y,w,h] (the row's words and its value together),
 * window:[w,h], clips:[{scrolls,box:[x,y,w,h],name}]}: the boxes round the row that cut what lies outside them, nearest first,
 * each as it stands at rest (nothing is moved). The nearest box that does not show the middle gives the word: a box that
 * scrolls, the second word; a box that does not, none of the three. Else the window gives it. cut: an edge shows a part
 * of the row and hides a part; the word is still that of the middle, and cuts lists, edge by edge (top, right, bottom,
 * left), the box that cuts (or "the window"), whether that box scrolls ("scrolls", "does not scroll", "not read"), the px
 * of the row hidden there and the row's own height or width.
 * What lies on top of the row is not asked.
 */
export function viewOf(at){
  const ok=b=>Array.isArray(b)&&b.every(Number.isFinite);
  if(!at||!ok(at.box)||at.box.length!==4||!(at.box[2]>0&&at.box[3]>0)||!ok(at.window)||at.window.length!==2)return {word:VIEW.notRead};
  const [x,y,w,h]=at.box,mid=[x+w/2,y+h/2],holds=b=>mid[0]>=b[0]&&mid[0]<b[0]+b[2]&&mid[1]>=b[1]&&mid[1]<b[1]+b[3];
  const clips=at.clips??[],win=[0,0,at.window[0],at.window[1]];
  // The part of the row that every box round it, and the window, lets through.
  let left=x,top=y,right=x+w,bottom=y+h;
  for(const b of [...clips.map(c=>c.box),win]){left=Math.max(left,b[0]);top=Math.max(top,b[1]);right=Math.min(right,b[0]+b[2]);bottom=Math.min(bottom,b[1]+b[3]);}
  const part=Math.max(0,right-left)*Math.max(0,bottom-top),cut=part>0&&part<w*h;
  // Where an edge cuts the row: for each of the row's four edges, how much of the row is hidden there and by what. Where
  // more than one box hides it at the same edge, the one that hides the most is named; of equals, the nearest to the row.
  const cuts=[];
  if(cut)for(const [edge,of,hidden] of [['top',h,b=>b[1]-y],['right',w,b=>x+w-(b[0]+b[2])],['bottom',h,b=>y+h-(b[1]+b[3])],['left',w,b=>b[0]-x]]){
    let most=0,by=null;
    for(const c of [...clips,{box:win,name:'the window'}]){const px=Math.min(of,hidden(c.box));if(px>most){most=px;by=c;}}
    // Whether the box that cuts scrolls: its own word when it gives one. The window's own scrolling is not read.
    if(by)cuts.push({edge,by:by.name,px:most,of,scrolls:by.scrolls===true?'scrolls':by.scrolls===false?'does not scroll':'not read'});
  }
  const more=cut?{cuts}:{},hider=clips.find(c=>!holds(c.box));
  if(hider)return {word:hider.scrolls?VIEW.box:VIEW.none,cut,by:hider.name,...more};
  return {word:holds(win)?VIEW.window:VIEW.outside,cut,...more};
}
const viewWords=v=>v.word+(v.by?` (the box: ${v.by})`:'')
  +(v.cut?`, cut at an edge (${v.cuts.map(c=>`the ${c.edge} edge of ${c.by} (${c.scrolls==='not read'?'scrolls: not read':c.scrolls}) hides ${c.px.toFixed(1)} px of its ${c.of.toFixed(1)} px ${c.edge==='top'||c.edge==='bottom'?'height':'width'}`).join('; ')})`:'');

/** The config's own name for a size (config.layout.sizes), by its width and height exactly; null where it names none. */
export function sizeNameOf(sizes,w,h){
  for(const [name,z] of Object.entries(sizes??{}))if(z?.width===w&&z?.height===h)return name;
  return null;
}

const plain=w=>String(w??'').trim().replace(/\s+/g,' ').toLowerCase();
export const OWED={row:'owes a row line',label:'its label owes the line',none:'owes none at this size',
  labelNotRuled:'owes none as a row; whether its label owes a line at this size is not ruled (the lead, owed)',
  noSize:'not said: the size is none of the config\'s sizes',noSource:'not said: the table\'s source is not the file this tree holds'};
/**
 * The ruling's word for one row, from the table (row-lines-owed.json). It holds the lead's ruling and rules nothing of its own.
 * A row is found by its screen and its words (letters' case and runs of blanks apart). "Lit" is not read on the page: the table
 * says which rows are the lit ones. named: the config names a site for the row. view: what viewOf gives. sizeName: what
 * sizeNameOf gives. sourcesOk: {<source>:false} where the tree's file is not the one the table names by its hash.
 * {ruled:false} where the table has no such row. A size that is none of the config's is "not said"; no word is guessed from a width.
 */
export function owedOf(table,{screen,words,named,view,sizeName,sourcesOk}){
  const row=(table?.rows??[]).find(r=>r.screen===screen&&plain(r.words)===plain(words));
  if(!row)return {ruled:false};
  const src=table.sources?.[row.source]??{};
  const source=`${row.source} (${src.standing==='approved picture'?'approved picture':`${src.standing}, ${src.file}`}, SHA-256 prefix ${src.sha256Prefix})`;
  if(sourcesOk?.[row.source]===false)return {ruled:true,word:OWED.noSource,source};
  if(sizeName===null||sizeName===undefined)return {ruled:true,word:OWED.noSize,source};
  // A label's row: ruled at the table's sizes only. At the config's other sizes the label is not ruled yet, and that is its word.
  if(row.owes==='label')return {ruled:true,word:(table.sizes??[]).includes(sizeName)?OWED.label:OWED.labelNotRuled,source};
  const why=[];
  if(!named)why.push('the config names no site for the row');
  if(view?.word!==VIEW.window)why.push('the row does not lie in the window at rest');
  if(!(table.sizes??[]).includes(sizeName))why.push(`the size is ${sizeName}, not ${(table.sizes??[]).join(' or ')}`);
  return why.length?{ruled:true,word:OWED.none,why:why.join('; '),source}:{ruled:true,word:OWED.row,source};
}

/**
 * The survey of the pages read. pages: [{code,address,case,state,ready,anchors:[{id,screen}],marks:[{id,part,kind,state,x1,y1,x2,y2}],
 * rows:[{words,value,source,at:{box,clips} (for viewOf; a row without it is "not read")}],window:[w,h],picture (what pictureOf gives; a page without it counts as not read),notDrawn:[{words,value,source,hiddenBy}] (rows in the page that are not drawn; absent when none),
 * ends:{<row's number>:words}}]. A row at rest is a row the page draws; a row that is not drawn is listed apart and counted apart.
 * It makes no verdict. owed: {table,sizeName,sourcesOk} (optional): the ruling on which rows owe a line at rest; with it each row
 * the table names carries the ruling's word, and the rows are counted. Without it nothing of the ruling is said.
 */
export function surveyOf(config,pages,{owed}={}){
  const screens=pages.map(p=>{const caseKey=caseKeyOf(config,p.case);
    return {code:p.code,address:p.address,case:p.case||'',caseKey,state:p.state,ready:p.ready,carried:(p.anchors??[]).map(a=>a.id),picture:p.picture?.read?p.picture:{read:false},
      labelled:(p.marks??[]).filter(m=>m.part==='line'&&m.kind==='label').map(m=>m.id),
      rows:p.rows.map((row,i)=>({words:row.words,value:row.value,source:row.source??null,site:siteOfRow(config,caseKey,row),line:lineOfRow(row,p.marks,p.anchors),end:p.ends?.[i]??null,
        view:viewOf(row.at?{...row.at,window:p.window}:undefined)})),
      // A row that is in the page and not drawn (inside a closed disclosure, say): listed apart with what hides it. It is no row at rest.
      notDrawn:(p.notDrawn??[]).map(row=>({words:row.words,value:row.value,source:row.source??null,hiddenBy:row.hiddenBy,site:siteOfRow(config,caseKey,row)}))};});
  const all=screens.flatMap(s=>s.rows.map(r=>({s,r})));
  const lineNoSite=all.filter(({r})=>r.line.drawn&&!r.site.named.length).map(({s,r})=>({screen:s.code,words:r.words,source:r.source}));
  // Every site the config names: each case's list of sites, and every "anchor" under the case.
  const sites=[];
  for(const [key,c] of Object.entries(config?.cases??{})){if(!isObject(c))continue;
    const add=id=>{if(!sites.some(x=>x.id===id&&x.case===key))sites.push({id,case:key});};
    for(const s of sitesOf(config,key))add(s.id);
    walk(c,'cases.'+key,o=>{if(typeof o.anchor==='string')add(o.anchor);});}
  const sitesNoRow=sites.filter(x=>!all.some(({s,r})=>r.line.drawn&&r.source===x.id&&(s.caseKey===x.case||s.caseKey===null)))
    .map(x=>({...x,carried:screens.filter(s=>s.carried.includes(x.id)).map(s=>s.code),labelled:screens.filter(s=>s.labelled.includes(x.id)).map(s=>s.code)}));
  const notReadAtRest=all.filter(({r})=>r.site.named.length&&!r.line.drawn).map(({s,r})=>({screen:s.code,words:r.words,sites:r.site.named.map(n=>n.id)}));
  const notDrawn=screens.flatMap(s=>s.notDrawn.map(r=>({screen:s.code,words:r.words,hiddenBy:r.hiddenBy,sites:r.site.named.map(n=>n.id)})));
  // The scene's picture when each screen was read: which screens had stepped down, which had not, which do not say.
  const picture={read:screens.filter(s=>s.picture.read).length,
    stepped:screens.filter(s=>s.picture.read&&s.picture.steps>0).map(s=>({screen:s.code,steps:s.picture.steps,log:s.picture.log,pixelRatio:s.picture.pixelRatio})),
    notStepped:screens.filter(s=>s.picture.read&&s.picture.steps===0).map(s=>s.code),notRead:screens.filter(s=>!s.picture.read).map(s=>s.code)};
  // Where the rows drawn at rest lie. It moves no other count.
  const lies=word=>all.filter(({r})=>r.view.word===word).length;
  const view={rows:all.length,inWindow:lies(VIEW.window),inBox:lies(VIEW.box),outside:lies(VIEW.outside),none:lies(VIEW.none),notRead:lies(VIEW.notRead),cut:all.filter(({r})=>r.view.cut).length};
  // The ruling on which rows owe a line at rest: its word beside each row, and the counts. It moves no other count.
  let ruling;
  if(owed){
    for(const {s,r} of all){
      r.owed=owedOf(owed.table,{screen:s.code,words:r.words,named:r.site.named.length>0,view:r.view,sizeName:owed.sizeName,sourcesOk:owed.sourcesOk});
      if(r.owed.ruled&&(r.owed.word===OWED.label||r.owed.word===OWED.labelNotRuled)){const id=r.site.named[0]?.id??null;r.owed.label={site:id,drawn:id!==null&&s.labelled.includes(id)};}
    }
    const of=f=>all.filter(({r})=>r.owed.ruled&&f(r)),name=({s,r})=>({screen:s.code,words:r.words});
    const oweRow=of(r=>r.owed.word===OWED.row),byLabel=of(r=>r.owed.word===OWED.label),bySize=of(r=>r.owed.word===OWED.none),labelNotRuled=of(r=>r.owed.word===OWED.labelNotRuled),
      oweNone=of(r=>r.owed.word===OWED.label||r.owed.word===OWED.none||r.owed.word===OWED.labelNotRuled);
    const read=new Set(screens.map(s=>s.code));
    ruling={sizeName:owed.sizeName,ruledBy:owed.table.ruledBy,oweRow:oweRow.length,oweRowDrawNone:oweRow.filter(({r})=>!r.line.drawn).map(name),
      oweNone:oweNone.length,byLabel:byLabel.length,bySize:bySize.length,labelNotRuled:labelNotRuled.length,oweNoneDrawOne:oweNone.filter(({r})=>r.line.drawn).map(name),
      // Of the rows whose label owes the line: those with no label's line drawn to the row's site at rest.
      labelNoLine:byLabel.filter(({r})=>!r.owed.label.drawn).map(name),
      notSaid:of(r=>r.owed.word.startsWith('not said')).map(name),noRuling:all.filter(({r})=>!r.owed.ruled&&r.site.named.length).map(name),
      notAtRest:(owed.table.rows??[]).filter(t=>read.has(t.screen)&&!all.some(({s,r})=>s.code===t.screen&&plain(r.words)===plain(t.words))).map(t=>({screen:t.screen,words:t.words}))};
  }
  return {screens,lineNoSite,sitesNoRow,notReadAtRest,notDrawn,picture,view,...(ruling?{owed:ruling}:{}),
    counts:{screens:screens.length,rows:all.length,notDrawn:notDrawn.length,lines:all.filter(({r})=>r.line.drawn).length,named:all.filter(({r})=>r.site.named.length).length,notReadAtRest:notReadAtRest.length}};
}

/** The ruling's words at the end of a row's line: none where no table was given, or where the table has no such row and the config names no site for it. */
const owedWords=r=>{const o=r.owed;
  if(!o)return '';
  if(!o.ruled)return r.site.named.length?'; the ruling: none for this row':'';
  return `; the ruling: ${o.word} (${o.why?o.why+'; ':''}source: ${o.source})`
    +(o.label?(o.label.site===null?'; a label\'s line at rest: not asked (the config names no site for the row)':`; a label's line to ${o.label.site} at rest: ${o.label.drawn?'yes':'no'}`):'');};
const xy=p=>`[${p.map(v=>v.toFixed(2)).join(', ')}]`,on=list=>list.length?'on '+list.join(', '):'on no screen';
/** The survey's lines, every one headed "survey, nothing judged". The first names the limits; the last counts, and says no verdict is made. */
export function surveyLines(s,{limits}){
  const out=['limits: '+limits];
  for(const sc of s.screens){
    out.push(`${sc.code}, state "${sc.state}", ${sc.case?`case ${sc.case} (${sc.caseKey?'cases.'+sc.caseKey:'not in the config'})`:'no case'}: ${sc.rows.length} rows${sc.notDrawn.length?` drawn at rest and ${sc.notDrawn.length} not drawn`:''}; the drawn event carries: ${sc.carried.join(', ')||'none'}`);
    out.push('  the scene\'s picture when this screen was read: '+pictureWords(sc.picture));
    for(const r of sc.rows){
      const config=r.site.entries.length?r.site.entries.map(e=>`${e.path} (by ${e.by})`).join(', ')
        :'no entry by these words'+(r.site.byValue.length?'; by its value only: '+r.site.byValue.map(v=>`${v.path} (${v.sites.length?'site '+v.sites.join(', '):'no site'})`).join(', '):'');
      const named=r.site.named.map(n=>`${n.id} (${n.by}${n.listed?'':'; not in the list of sites'})`).join(', ')||'none';
      const line=r.line.drawn?`yes, from ${xy(r.line.heartEnd)} at the heart to ${xy(r.line.rowEnd)} at the row (${r.line.endBy}); the heart's end: ${r.end??'not read'}`
        :'no'+(r.line.marked?' (the row carries the source "'+r.source+'")':'')+(r.site.named.length?'; NOT READ AT REST':'');
      out.push(`  row "${r.words}" = "${r.value}": config: ${config}; site named: ${named}; line at rest: ${line}; where it lies at rest: ${viewWords(r.view)}${owedWords(r)}`);
    }
    for(const r of sc.notDrawn)out.push(`  not drawn, and not counted as a row at rest: "${r.words}" = "${r.value}": hidden by${r.hiddenBy.startsWith('not found')?': ':' '}${r.hiddenBy}; site named: ${r.site.named.map(n=>n.id).join(', ')||'none'}`);
  }
  const list=(head,items,show)=>out.push(`${head}: ${items.length}${items.length?': '+items.map(show).join('; '):''}`);
  list('rows that draw a line with no site named in the config',s.lineNoSite,x=>`${x.screen} "${x.words}" (source ${x.source})`);
  list('sites named in the config that no row draws to',s.sitesNoRow,x=>`${x.id} (cases.${x.case}; drawn event ${on(x.carried)}; a label's line ${on(x.labelled)})`);
  list('NOT READ AT REST (the config names a site, the page at rest draws no line; nothing was pressed and no pointer moved)',s.notReadAtRest,x=>`${x.screen} "${x.words}" (${x.sites.join(', ')})`);
  list('rows in the page that are not drawn at rest (listed apart; not counted as rows at rest)',s.notDrawn,x=>`${x.screen} "${x.words}" (${x.hiddenBy}${x.sites.length?'; site named: '+x.sites.join(', '):''})`);
  const pic=s.picture,codes=list=>list.length?': '+list.join(', '):'';
  out.push(`the scene's picture when each screen was read (the scene's own readout, the steps of its frame-rate fallback): stepped down on ${pic.stepped.length} of ${s.screens.length} screens`
    +(pic.stepped.length?': '+pic.stepped.map(x=>`${x.screen} (${x.steps} steps: ${x.log.join(', ')}; pixel ratio then ${x.pixelRatio})`).join(', '):'')
    +`; not stepped down on ${pic.notStepped.length}${codes(pic.notStepped)}; not read on ${pic.notRead.length}${pic.notRead.length?' (the page gave no readout that says)':''}${codes(pic.notRead)}`);
  const v=s.view;
  out.push(`where the ${v.rows} rows drawn at rest lie (each row's own box, its words and its value together, by its middle; what lies on top of it is not asked): ${v.inWindow} ${VIEW.window}; ${v.inBox} ${VIEW.box}; ${v.outside} ${VIEW.outside}; ${v.none} none of the three; ${v.notRead} not read; an edge cuts ${v.cut} of the ${v.rows}`);
  if(s.owed){const o=s.owed,rows=list=>list.length?': '+list.map(x=>`${x.screen} "${x.words}"`).join(', '):'',draw=n=>n===1?'draws':'draw';
    out.push(`the ruling on which rows owe a line at rest (row-lines-owed.json: ${o.ruledBy}; which row is the lit one is taken from that table and is not read on the page), `
      +`${o.sizeName===null||o.sizeName===undefined?'at a size that is none of the config\'s sizes':`at the size "${o.sizeName}"`}: `
      +`${o.oweRow} rows owe a row line and ${o.oweRowDrawNone.length} of them ${draw(o.oweRowDrawNone.length)} none${rows(o.oweRowDrawNone)}; `
      +`${o.oweNone} rows owe none as rows (${o.byLabel} by "${OWED.label}", ${o.bySize} by "${OWED.none}", ${o.labelNotRuled} by "whether its label owes a line at this size is not ruled") and ${o.oweNoneDrawOne.length} of them ${draw(o.oweNoneDrawOne.length)} one${rows(o.oweNoneDrawOne)}; `
      +`of the ${o.byLabel} rows whose label owes the line, ${o.labelNoLine.length} ${o.labelNoLine.length===1?'has':'have'} no label's line drawn${rows(o.labelNoLine)}; `
      +`${o.notSaid.length} not said${rows(o.notSaid)}; ${o.noRuling.length} rows with a site named and no ruling${rows(o.noRuling)}; `
      +`${o.notAtRest.length} of the table's rows are not rows at rest on the screens read${rows(o.notAtRest)}`);}
  const c=s.counts;
  out.push(`${c.screens} screens, ${c.rows} rows drawn at rest and ${c.notDrawn} not drawn (${c.rows+c.notDrawn} in the page), ${c.lines} lines from a row at rest, ${c.named} rows with a site named, ${c.notReadAtRest} NOT READ AT REST. No verdict is made and no check hangs on this`);
  return out.map(l=>HEAD+l);
}
