import {describe,it,expect,vi} from 'vitest';
import {parseSync} from 'vite';
import {execFileSync} from 'node:child_process';
import {chmodSync,linkSync,lstatSync,mkdirSync,readFileSync,readdirSync,mkdtempSync,renameSync,symlinkSync,utimesSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {types} from 'node:util';
import {begin,committedBytes,end,judgedList,matchJudgedList} from './judged-list.mjs';
import {addendaPins,checkPhaseTwo,fixtureNames,importClosure,judgeFiles,judgePin,judgeTestNames,layoutCells,layoutNeeds,layoutRecord,readLayoutPass,refuseCarriedCounts,disposition,expectedProcesses,freeDiskBytes,layoutDiskBytes,layoutLimitMinutes,layoutPassBytes,limitMinutes,publication,refuseCallerNodeSettings,refuseChangedSuite,refuseShortDisk,skippedLimit,skippedRecord,suiteFiles,suiteRecord,validatePartRoster,verifyCpuOutput} from './phase-two-check.mjs';
import {films,checkFilmIdentities,checkFilmProbe,checkPrivateFilm,readFilmPayloads,Unavailable} from './phase-two-blockout.mjs';
import {captureOutputs,distFingerprint,notProven,prepareBuild,prepareJudgeOutput,readJudgeOutput,producerFiles,readBuild,prepareObservation,prepareReceipts,readObservation,readReceipts,newOutputReader,verifyObservation,timeWindow,writtenInRun} from './phase-two-witness.mjs';
import {staticFingerprint} from './static-fingerprint.mjs';
// A stand-in for the gate's suite record (Job 6b), so that short stand-in outputs are read by the same rules.
const standInSuite=Object.freeze([Object.freeze({skipped:93,ran:1,script:'vitest run',config:Object.freeze({'vite.config.ts':'a'.repeat(64),'vitest.config.ts':'b'.repeat(64)}),reason:'a stand-in record for the tests of the gate'})]);

// A time limit is not what these tests are about. One of them, which only writes and reads small files, took 6.3 s on a
// busy four-core machine and failed the 5 s default. One minute per test; no test sleeps and none is retried.
vi.setConfig({testTimeout:60000});
const json=p=>JSON.parse(readFileSync(p)),cfg=()=>json('config/showcase.json'),cut=()=>json('cut/DEFAULT-GRID.json');
const list=()=>judgedList(cfg(),cut()),ledger=b=>'## Judged list\n\n'+b+'\n\nPhase 1 / heart test 01.\n\n## Look lock\n\nnone\n';
const privateLedger=readFileSync('kit/PROGRESS.md','utf8');
const gFixturePrelude=readFileSync('tools/phase-two-test-data/g-fixture-preamble.txt','utf8');
const oldFixtureList=rows=>gFixturePrelude+'export const fixtures = [\n'+rows.join('\n')+'\n];\n';
// Literal coordinates in these test sources, not calculated by the reader under test.
const fixtureFile='tools/layoutcheck/fixtures/index.mjs';
const oldRowAt=n=>'Line '+n+' of '+fixtureFile+' is not a plain fixture row';
const rowAt=(n,why)=>'Line '+n+' of '+fixtureFile+': '+why;
const declarationsAt=n=>'Unrecognised fixture declarations before line '+n+' in '+fixtureFile;
const endOfList='The list of fixture pages in '+fixtureFile+' is not one the gate can read to its end';
const duplicateOrEmpty='A fixture page is listed twice, or none is listed, in '+fixtureFile;
const nonPlain=fixtureFile+' contains a non-plain character';
// An independent cross-check on the real source: both reviewed lists put each
// constructor at a row's start. Not the gate reader: this check cannot establish
// that all other text is safe and must not be used to approve an unknown form.
const rowStarts=text=>Array.from(text.matchAll(/^  (?:\{\.\.\.)?(?:fx\('([^']+)', '([^']+)'|fxAt\('([^']+)', (\d+), (\d+))/gm),
  m=>m[1]===undefined?m[3]+'-'+m[4]+'x'+m[5]:m[1]+'-'+m[2]);
describe('judged list is a reproducible Phase 2 record, not a judgment',()=>{
  it('resolves all 42 views, pixel sizes, shot containment, loop and nulls',()=>{
    const r=list();expect(r.rows).toHaveLength(42);expect(r.nulls).toEqual(['heart/whole: pose','heart/fat-close: pose','heart/wave-close: pose']);
    expect(r.unspecifiedCount).toBe(6);expect(r.rows.filter(x=>x.includes('screen: not in config'))).toHaveLength(5);
    for(const text of ['1666×2182','1672×941','390×844','landing @ 839; frames [779,899)','loop [0,250) × 2','wave-stops @ 2100','last-frame @ 2699'])expect(r.block).toContain(text);
    expect(r.block).toBe(list().block);expect(()=>matchJudgedList(ledger(r.block),r.block)).not.toThrow();
  });
  it('does not silently invent a landmark, pose, clip frame or reference size',()=>{
    const a=cfg(),c=cut();delete c.landmarks.landing;expect(()=>judgedList(a,c)).toThrow(/landmark/);
    c.landmarks.landing=840;expect(()=>judgedList(a,c)).toThrow(/out-of-shot/);
    const f=a.units.find(x=>x.id==='film');delete f.stills[0].landmark;expect(()=>judgedList(a,cut())).toThrow(/Missing film landmark/);
    const b=cfg();b.units[0].stills[0].size='keys[unknown]';expect(()=>judgedList(b,cut())).toThrow(/Unknown approved key/);
    const d=cfg();d.units[1].clip.frames=null;expect(()=>judgedList(d,cut())).toThrow(/frame count/);
  });
  it('changes when source addresses/frames change and rejects the previous ledger',()=>{
    const a=cfg();a.screens.find(s=>s.code==='FI-4').address='changed/';
    const c=cut();c.landmarks.landing=838;const next=judgedList(a,c).block;
    expect(next).toContain('/app/changed/');expect(next).toContain('frames [778,898)');
    expect(()=>matchJudgedList(ledger(list().block),next)).toThrow();
  });
  it('rejects Phase 1 only, moved, duplicated, reordered, extra, absent or altered rows',()=>{
    const {block,rows}=list();for(const bad of [
      ledger('Phase 1 / repair 03.'),'## Other\n'+block,ledger(block+'\n'+block),ledger(block.replace(rows[0],'')),
      ledger(block.replace(rows[1],rows[0])),ledger(block.replace(rows[1],rows[1]+'\n'+rows[1])),
      ledger(block.replace(rows[0]+'\n'+rows[1],rows[1]+'\n'+rows[0])),ledger(block.replace('1666×2182','1920×1080')),
      ledger(block.replace(end,''))+'## Later\n'+end,ledger(block)+'\n'+begin
    ])expect(()=>matchJudgedList(bad,block)).toThrow();
  });
  it('requires exact LF bytes in visible Markdown, not a quoted example or commented plan',()=>{
    const {block}=list(),ok=ledger(block);
    for(const bad of [ok.replaceAll('\n','\r\n'),ledger(block.replaceAll('\n','\r\n')),
      ledger(block.replace('\n|','\r\n|')),ledger('```markdown\n'+block+'\n```'),
      ledger(' ~~~~\n'+block+'\n ~~~~'),ledger('<!-- draft\n'+block+'\n-->'),
      '```\n'+ok+'\n```','<!-- hidden\n'+ok+'\n-->']){
      expect(()=>matchJudgedList(Buffer.from(bad),block)).toThrow();
    }
    // A first-column fence left open above the heading swallows the block, and the message names the fence.
    expect(()=>matchJudgedList(Buffer.from('```\n'+ok),block)).toThrow(/^Cannot tell that the Phase 2 judged list displays as a table: ledger line \d+ is inside the code fence opened on line 1$/);
    // A closed fence in the first column, before the heading, hides nothing.
    expect(()=>matchJudgedList(Buffer.from('```\nexample\n```\n\n'+ok),block)).not.toThrow();
    // A comment before the block is refused even when it is closed on its own line.
    expect(()=>matchJudgedList(Buffer.from(ledger('<!--closed-->\n\n'+block)),block)).toThrow(/Cannot tell that the Phase 2 judged list displays as a table: ledger line 3 /);
  });
  // Reviewer's return of 5:17 PM: eight ledgers accepted at 7665da6. GitHub ends a line at a carriage return and skips a
  // leading byte-order mark; the gate split on LF only, so a fence or a heading after a bare carriage return was not seen.
  it('refuses a carriage return, any other control character, a line separator or a byte-order mark anywhere in the ledger',()=>{
    const {block}=list(),ok=ledger(block),h=ok.indexOf('## Judged list\n'),a=ok.indexOf(begin);
    const top=s=>s+ok,beforeHeading=s=>ok.slice(0,h)+s+ok.slice(h),between=s=>ok.slice(0,a)+s+ok.slice(a),after=s=>ok+s;
    expect(()=>matchJudgedList(Buffer.from(ok),block)).not.toThrow();
    const CR='a carriage return (0x0D)',BOM='a byte-order mark (0xEF 0xBB 0xBF)',control=h=>'a control character ('+h+')';
    // [ledger, the first offending bytes, how the refusal names them]
    const cases={
      'k02 byte-order mark, then a fence as line 1':[top('\uFEFF```\n'),'\uFEFF',BOM],
      'k03 Note<CR>``` as line 1':[top('Note\r```\n\n'),'\r',CR],
      'k04 a fence closed by ```<CR>, then details, then a fence':[top('```\n```\r\n<details>\n```\n\n'),'\r',CR],
      'k07 Note<CR>``` between the heading and the block':[between('Note\r```\n\n'),'\r',CR],
      'k24 <CR>``` inside line 1':[ok.replace('\n','\r```\n'),'\r',CR],
      'k06 a tilde fence closed by ~~~<CR>, then a hidden div':[beforeHeading('~~~\n~~~\r\n<div hidden>\n~~~\n\n'),'\r',CR],
      'k08 a second heading after a bare carriage return':[between('Note\r## Other plans\n\n'),'\r',CR],
      'k29 a fence closed by ```<CR>, then an unclosed comment':[beforeHeading('```\n```\r\n<!--\n```\n\n'),'\r',CR],
      'a byte-order mark alone':[top('\uFEFF'),'\uFEFF',BOM],'a byte-order mark after the block':[after('\uFEFFLater\n'),'\uFEFF',BOM],
      'a bare carriage return after the block':[after('Later\rtext\n'),'\r',CR],'CRLF on the last line only':[ok.slice(0,-1)+'\r\n','\r',CR],
      'a carriage return inside a closed first-column fence':[top('```\nx\r\n```\n\n'),'\r',CR],
      'form feed':[top('Note\f```\n\n'),'\f',control('0x0C')],'vertical tab':[top('Note\v```\n\n'),'\v',control('0x0B')],'NUL':[top('Note\0\n\n'),'\0',control('0x00')],
      'escape':[top('\x1b[8m\n\n'),'\x1b',control('0x1B')],'delete':[top('Note\x7f\n\n'),'\x7f',control('0x7F')],
      'next line U+0085':[top('Note\u0085```\n\n'),'\u0085',control('0xC2 0x85')],
      'line separator U+2028':[top('Note\u2028```\n\n'),'\u2028','a line or paragraph separator (0xE2 0x80 0xA8)'],
      'paragraph separator U+2029':[between('Note\u2029## Other\n\n'),'\u2029','a line or paragraph separator (0xE2 0x80 0xA9)']
    };
    for(const [label,[bad,bytes,what]] of Object.entries(cases)){
      const raw=Buffer.from(bad),offset=raw.indexOf(Buffer.from(bytes));expect(offset,label).toBeGreaterThanOrEqual(0);
      const refusal='Cannot tell that the Phase 2 judged list displays as a table: ledger byte offset '+offset+' is '+what+
        '; the ledger must be UTF-8 with LF line ends only, no byte-order mark and no other control character';
      expect(()=>matchJudgedList(raw,block),label).toThrow(refusal);
      // Through the gate: the line is a HOLD that carries the byte and its offset, and the run does not pass.
      const r=fakeRun({changeIO:io=>{io.ledger=()=>raw;}});
      expect(r.ok,label).toBe(false);expect(r.line('judged list written'),label).toBe('HOLD: judged list written — '+refusal);
    }
    // The same ledger without the added bytes passes the line, so the HOLDs above are the bytes' doing.
    expect(fakeRun({changeIO:io=>{io.ledger=()=>Buffer.from(ok);}}).line('judged list written')).toMatch(/^VERIFIED: judged list written — /);
    expect(()=>matchJudgedList(Buffer.concat([Buffer.from(ok),Buffer.from([0xC3])]),block)).toThrow('Cannot tell that the Phase 2 judged list displays as a table: the ledger is not valid UTF-8');
    // A TAB is not refused by this rule, and plain text with one stays accepted.
    expect(()=>matchJudgedList(Buffer.from(top('Plan\twith a tab.\n\n')),block)).not.toThrow();
  });
  // Reviewer's recheck of 5db70e9 (6:27 PM): ledgers with line feeds only that were accepted. Ruling 5a.
  it('refuses a ledger whose first line is "---", and any second line that reads as a Judged list heading',()=>{
    const {block}=list(),ok=ledger(block),h=ok.indexOf('## Judged list\n'),other='| View | Size |\n| --- | --- |\n| stand-in | 1 |\n';
    expect(()=>matchJudgedList(Buffer.from(ok),block)).not.toThrow();
    const cannot='Cannot tell that the Phase 2 judged list displays as a table: ledger line ';
    const header=n=>cannot+n+' is "---": the file page would read the top of the ledger as a header block, and the real ledger has none';
    const second=(n,real)=>cannot+n+' is a heading line that holds the word "judged"; line '+real+' is the one "## Judged list" and there must be no other such heading above or below the block';
    // Job 6a: a table above the block is refused first, at its delimiter row, whatever the heading over it is called.
    const first=n=>cannot+n+' is a table delimiter row above the block (read with quote marks, list marks and indentation stripped); the judged list must be the first table in the file';
    // [ledger, the refusal]
    const cases={
      'a header block on top':['---\ntitle: Ledger\n---\n\n'+ok,header(1)],
      'a header block on top that is never closed':['---\n'+ok,header(1)],
      'a header block whose first line has trailing blanks':['--- \t\ntitle: Ledger\n---\n\n'+ok,header(1)],
      'a second heading with a trailing space and its own table, above the real one':['## Judged list \n\n'+other+'\n'+ok,first(4)],
      'a second heading with a trailing space and text, above the real one':['## Judged list \n\nOlder plan.\n\n'+ok,second(1,5)],
      'the same with two trailing spaces and a tab':['## Judged list  \t\n\nOlder plan.\n\n'+ok,second(1,5)],
      'a second heading with a trailing space below the block':[ok+'\n## Judged list \n\n'+other,second(ok.split('\n').length+1,1)],
      'a second heading at another level':['# Judged list\n\nOlder plan.\n\n'+ok,second(1,5)],
      'a second heading, indented':['  ## Judged list\n\nOlder plan.\n\n'+ok,second(1,5)],
      'a second heading with closing marks':['## Judged list ##\n\nOlder plan.\n\n'+ok,second(1,5)],
      'a second heading in other letter case':['## JUDGED LIST\n\nOlder plan.\n\n'+ok,second(1,5)],
      'a second heading, underlined':['Judged list\n-----------\n\nOlder plan.\n\n'+ok,second(1,6)],
      'a second heading, underlined, with its own table':['Judged list\n-----------\n\n'+other+'\n'+ok,first(5)],
      'the real heading given a trailing space':[ok.slice(0,h)+'## Judged list \n'+ok.slice(h+'## Judged list\n'.length),'Missing/duplicate Judged list section'],
      // The lead's ruling of 8:05 PM: any heading line with the word "judged" in it, in any letter case, above or below.
      'a look-alike above the block with a list under it':['## Judged views\n\n- wide\n- phone\n\n'+ok,second(1,6)],
      'a look-alike below the block':[ok+'\n## Views judged so far\n\n- none\n',second(ok.split('\n').length+1,1)],
      'a look-alike below the block with its own table':[ok+'\n### The JUDGED list, older\n\n'+other,second(ok.split('\n').length+1,1)],
      'a look-alike in other letter case with other words':['# jUdGeD\n\nOlder plan.\n\n'+ok,second(1,5)],
      'the word inside a longer word':['## Prejudged views\n\nOlder plan.\n\n'+ok,second(1,5)],
      'a look-alike with no blank after the marks':['##\tJudged\n\nOlder plan.\n\n'+ok,second(1,5)],
      'a look-alike in a quote':['> ## Judged list\n\nOlder plan.\n\n'+ok,second(1,5)],
      'a look-alike in a list item':['- ## Judged list\n\nOlder plan.\n\n'+ok,second(1,5)],
      'a look-alike in a numbered item inside a quote':['> 1. ### judged\n\nOlder plan.\n\n'+ok,second(1,5)],
      'a look-alike underlined with "="':['Views judged\n===\n\nOlder plan.\n\n'+ok,second(1,6)],
      'a look-alike underlined inside a quote':['> The judged ones\n> ---\n\nOlder plan.\n\n'+ok,second(1,6)],
      'a look-alike underlined, below the block':[ok+'\nJudged, second list\n-------\n\n- none\n',second(ok.split('\n').length+1,1)]
    };
    for(const [label,[bad,refusal]] of Object.entries(cases)){
      expect(()=>matchJudgedList(Buffer.from(bad),block),label).toThrow(refusal);
      const r=fakeRun({changeIO:io=>{io.ledger=()=>Buffer.from(bad);}});
      expect(r.ok,label).toBe(false);expect(r.line('judged list written'),label).toBe('HOLD: judged list written — '+refusal);
    }
    // Not refused: "---" as a rule lower in the file, the words in running text, and a heading of that name inside a closed fence.
    for(const fine of ['Ledger of the build.\n\n---\n\n'+ok,'The Judged list is below.\n\n'+ok,'```\n## Judged list \n```\n\n'+ok,
      // The real heading alone; other headings without the word; the word in running text, in a list and under a rule that follows a blank line.
      ok,'## Phases\n\n### Views\n\n'+ok,ok+'\n## Phases\n\nThe judged list is above.\n\n- judged: none yet\n\n---\n','#judged is not a heading.\n\n'+ok])
      expect(()=>matchJudgedList(Buffer.from(fine),block),fine.slice(0,30)).not.toThrow();
    // The committed ledger has neither.
    expect(privateLedger.split('\n')[0]).not.toMatch(/^---/);
    expect(privateLedger.split('\n').filter(s=>/^[ \t]*#{1,6}[ \t]+judged list[ \t]*#*[ \t]*$/i.test(s))).toEqual(['## Judged list']);
    // No other heading line of the committed ledger holds the word, in "#" form or underlined.
    expect(privateLedger.split('\n').filter((s,i,all)=>/judged/i.test(s)&&(/^[ \t>*+-]*(?:\d+[.)][ \t]*)?#{1,6}(?:[ \t]|$)/.test(s)||/^[ \t>]*(?:=+|-+)[ \t]*$/.test(all[i+1]??'')&&s.trim()!==''))).toEqual(['## Judged list']);
  });
  // Job 6a (7:18 PM), from the reviewer's findings on 6caaa58: seven ledgers with a decoy table under a heading spelled
  // almost like the real one were accepted (two blanks, bold, an entity, in a quote, in a list, a colon, underlined in a
  // quote). The rule is now by position: the block is the first table in the file, whatever stands over a table above it.
  it('by position, not by spelling: the block is the first table in the file, only empty lines stand under the heading, and no math stands above or in the block',()=>{
    const {block,rows}=list(),cannot='Cannot tell that the Phase 2 judged list displays as a table: ledger line ';
    const lineOf=(text,needle)=>{const i=text.indexOf(needle);expect(i,needle).toBeGreaterThanOrEqual(0);return text.slice(0,i).split('\n').length;};
    const first=n=>cannot+n+' is a table delimiter row above the block (read with quote marks, list marks and indentation stripped); the judged list must be the first table in the file';
    const tag=n=>cannot+n+' holds a raw HTML table or heading tag above the block; the judged list must be the first table in the file';
    const dollar=(n,where='above')=>cannot+n+' is '+where+' the block and holds a dollar sign; the page could read it as the start of math';
    const slash=(n,where='above')=>cannot+n+' is '+where+' the block and holds a backslash before "(" or "["; the page could read it as the start of math';
    const between=n=>cannot+n+' between the Judged list heading and the block is not empty; only empty lines may stand between them';
    const read=text=>{try{return matchJudgedList(Buffer.from(text),block);}catch(e){return e.message;}};
    const accepted={sha256:createHash('sha256').update(block).digest('hex'),bytes:Buffer.byteLength(block),rows:rows.length};
    // The committed ledger with the layout the lead gives it on main (Status 160): the section moved above the first other
    // table, to stand before the heading over that table, and the notes that stood under the heading moved below the block.
    const real=privateLedger,h0=real.indexOf('\n## Judged list\n')+1,a0=real.indexOf(begin),e0=real.indexOf(end)+end.length;
    expect(h0>0&&a0>h0&&e0>a0).toBe(true);expect(real.slice(a0,e0)).toBe(block);
    const notes=real.slice(h0+'## Judged list\n'.length,a0).trim(),without=real.slice(0,h0)+real.slice(e0).replace(/^\n+/,''),lines=without.split('\n');
    const d=lines.findIndex(x=>/^\|( --- \|)+$/.test(x));let at=0;
    if(d>=0){let k=d;while(k>0&&!/^#{1,6} /.test(lines[k]))k--;at=lines.slice(0,k).join('\n').length+(k?1:0);}
    const moved=without.slice(0,at)+'## Judged list\n\n'+block+'\n\n'+(notes?notes+'\n\n':'')+without.slice(at);
    expect(Buffer.byteLength(moved)).toBeGreaterThan(900000);
    expect(read(moved)).toEqual(accepted);
    // The committed ledger itself: accepted once main carries that move; until then it is refused at the first table above the block.
    const now=read(real);
    if(typeof now==='string')expect(now).toBe(first(lineOf(real,'\n| --- |')+1));else expect(now).toEqual(accepted);
    // The reviewer's generator (7:24 PM), on that base: text put straight before the heading line, straight before the begin marker, or after the end marker.
    const h=moved.indexOf('\n## Judged list\n')+1,a=moved.indexOf(begin),T='\n\n| view | judged |\n| --- | --- |\n| decoy | yes |\n\n';
    const bh=x=>moved.slice(0,h)+x+moved.slice(h),bb=x=>moved.slice(0,a)+x+moved.slice(a),tail=(r,x)=>r.replace(end+'\n',()=>end+'\n\n'+x+'\n');
    const decoys={m01:'## Judged  list',m02:'## **Judged list**',m03:'## Judged&#32;list',m04:'> ## Judged list',m05:'- ## Judged list',m06:'## Judged list:',m08:'> Judged list\n> ==='};
    const cases={};
    for(const [k,head] of Object.entries(decoys)){const text=bh(head+T);cases[k]=[text,first(lineOf(text,'| --- | --- |\n| decoy'))];}
    {const text=bh(T.slice(2));cases.mdtable=[text,first(lineOf(text,'| --- | --- |\n| decoy'))];}
    // The math ledgers, as the reviewer ran them (one dollar sign after the block) and as it meant them.
    for(const [k,after] of [['n03run','End $'],['n03meant','End $$']]){const text=tail(bh('Note $$\n\n'),after);cases[k]=[text,dollar(lineOf(text,'Note $$'))];}
    for(const [k,after] of [['n04run','End $'],['n04meant','End $$']]){const text=tail(bb('Note $$\n\n'),after);cases[k]=[text,dollar(lineOf(text,'Note $$'))];}
    {const text=tail(bh('Note \\\\[\n\n'),'End \\\\]');cases.n06run=[text,slash(lineOf(text,'Note \\\\['))];}
    {const text=tail(bh('Note \\[\n\n'),'End \\]');cases.n06meant=[text,slash(lineOf(text,'Note \\['))];}
    {const text=bh('Note \\(x\\)\n\n');cases['inline math marks above']=[text,slash(lineOf(text,'Note \\('))];}
    {const text=bh('Costs $5 and $6.\n\n');cases['two dollar signs in a sentence above']=[text,dollar(lineOf(text,'Costs $5'))];}
    // The two HTML cases of the ruling.
    {const text=bh('<h2>Judged list</h2>\n<table><tr><td>decoy</td><td>yes</td></tr></table>\n\n');cases.h2table=[text,tag(lineOf(text,'<h2>Judged list</h2>'))];}
    {const text=bh('<table><tr><td>decoy</td><td>yes</td></tr></table>\n\n');cases.tablealone=[text,tag(lineOf(text,'<table><tr>'))];}
    // A table in a container, and a tag or a table inside a code fence: the gate does not judge whether the fence is one on the page.
    const delims={'in a quote':'> | a | b |\n> | --- | --- |','in a list':'- | a | b |\n  | --- | --- |','in a numbered list':'1. | a |\n   | - |',
      'in a numbered list with a bracket':'2) | a |\n   |:-:|','indented four':'    | a | b |\n    | --- | --- |','indented with a tab':'\t| a | b |\n\t| --- | --- |',
      'in a quote in a list in a quote':'> - > | a | b |\n> - > |:--|--:|','without outer pipes':'a | b\n--- | ---','one column with a colon':'a\n:--',
      'one column with a pipe':'| a |\n| - |','in a code fence':'```\n| a | b |\n| --- | --- |\n```','in a tilde fence':'~~~\n| a | b |\n|---|---|\n~~~'};
    for(const [k,x] of Object.entries(delims)){const text=bh(x+'\n\n'),second=x.split('\n').find(l=>/-/.test(l)&&!/[a-z]/.test(l));cases['a table '+k]=[text,first(lineOf(text,x)+x.split('\n').indexOf(second))];}
    for(const x of ['<TABLE>','</table>','<h1>Plan</h1>','<H6 id="x">','<thead>','<tr>','<td>','<th scope="col">','<caption>','<colgroup>']){
      const text=bh('```\n'+x+'\n```\n\n');cases['in a code fence: '+x]=[text,tag(lineOf(text,x))];}
    {const text=moved.replace('## Judged list\n\n'+begin,()=>'## Judged list\n\nPhase 2 / planned views.\n\n'+begin);cases['a note under the heading']=[text,between(lineOf(text,'Phase 2 / planned views.\n\n'+begin))];}
    for(const [label,[text,refusal]] of Object.entries(cases))expect(read(text),label).toBe(refusal);
    expect(Object.keys(cases)).toHaveLength(41);
    // Through the gate: the line is a HOLD with the same words.
    for(const k of ['m01','m03','m04','n03run','tablealone']){
      const r=fakeRun({changeIO:io=>{io.ledger=()=>Buffer.from(cases[k][0]);}});
      expect(r.ok,k).toBe(false);expect(r.line('judged list written'),k).toBe('HOLD: judged list written — '+cases[k][1]);
    }
    const good=fakeRun({changeIO:io=>{io.ledger=()=>Buffer.from(moved);}});
    expect(good.ok).toBe(true);expect(good.line('judged list written')).toContain('SHA-256 '+accepted.sha256+', '+accepted.bytes+' bytes, '+accepted.rows+' rows ');
    // Not refused above the block: a rule, a list, an underlined heading, a row of cells with no delimiter row under it, a tag that is not a table or heading tag inside a fence.
    for(const fine of ['---','- one\n- two','Older plans\n-----------','Older plans\n===','| a | b |','a | b','- --','```\n<thread>\n```','> quoted words'])
      expect(read(bh(fine+'\n\n')),fine).toEqual(accepted);
    // Tables and math after the block are not looked at.
    expect(read(tail(moved,'| a | b |\n| --- | --- |\n| c | d |\n\nCosts $5.'))).toEqual(accepted);
    // Inside the block: refused by rule before the bytes are compared, even when they equal the generated block.
    const short=b=>'## Judged list\n\n'+b+'\n',put=x=>block.replace(rows[0],()=>rows[0].replace(/ \|$/,x+' |'));
    for(const [x,refusal] of [['$',dollar(6,'inside')],['\\(',slash(6,'inside')],['\\[',slash(6,'inside')],['<b>',cannot+'6 is inside the block and holds raw HTML or a comment opener']]){
      expect(()=>matchJudgedList(Buffer.from(short(put(x))),put(x)),x).toThrow(refusal);
      expect(()=>matchJudgedList(Buffer.from(short(put(x))),block),x).toThrow(refusal);
    }
    expect(matchJudgedList(Buffer.from(short(put('x'))),put('x'))).toEqual({sha256:createHash('sha256').update(put('x')).digest('hex'),bytes:Buffer.byteLength(block)+1,rows:rows.length});
  });
  // Finding 3 of 4:05 PM: 24 altered ledgers were accepted although the table no longer displays.
  it('is accepted only where it will display as the table: raw HTML, a hidden fence or another heading before it is refused',()=>{
    const {block}=list(),ok=ledger(block),cannot=/^Cannot tell that the Phase 2 judged list displays as a table: ledger line \d+ /;
    expect(()=>matchJudgedList(Buffer.from(ok),block)).not.toThrow();
    const wrap=(open,close)=>ledger(open+'\n\n'+block+'\n\n'+close);
    const cases={
      details:wrap('<details>','</details>'),'details with summary':wrap('<details><summary>plan</summary>','</details>'),
      'hidden div':wrap('<div hidden>','</div>'),'styled div':wrap('<div style="display:none">','</div>'),
      script:wrap('<script type="text/plain">','</script>'),style:wrap('<style>','</style>'),template:wrap('<template>','</template>'),
      pre:wrap('<pre>','</pre>'),textarea:wrap('<textarea>','</textarea>'),noscript:wrap('<noscript>','</noscript>'),
      'table cell':wrap('<table><tr><td>','</td></tr></table>'),'inline span left open':ledger('Plan <span hidden>\n\n'+block),
      'html before the heading':'<details>\n\n'+ok+'\n</details>\n','declaration':ledger('<!DOCTYPE x\n\n'+block+'\n>'),
      'processing instruction':ledger('<?x\n\n'+block+'\n?>'),'cdata':ledger('<![CDATA[\n\n'+block+'\n]]>'),
      // A comment opener in running text is not a comment, so the fence after it is real and swallows the block.
      'fence behind a literal comment opener':ledger('Write <!-- to open a comment.\n\n```\n-->\n\n'+block+'\n```'),
      'the same, before the heading':'Write <!-- to open a comment.\n\n```\n-->\n\n'+ok+'\n```\n',
      'fence inside a list item':'- item\n\n  ```\n  x\n\n```\n\n'+ok+'\n```\n','indented fence':'   ```\n\n'+ok,
      'underlined heading =':ledger('Other plans\n===========\n\n'+block),'underlined heading -':ledger('Other plans\n---\n\n'+block),
      'indented underline':ledger('Other plans\n   ===\n\n'+block),'indented heading':ledger('   ## Other plans\n\n'+block),
      'one-space heading':ledger(' # Other plans\n\n'+block),'heading level 3':ledger('### Other plans\n\n'+block),
      'heading in a quote':ledger('> ## Other plans\n\n'+block),'heading in a list':ledger('- ## Other plans\n\n'+block),
      'heading in a numbered list':ledger('1. ## Other plans\n\n'+block),'a second level-2 heading':ledger('## Other plans\n\n'+block),
      'a level-1 heading':ledger('# Other plans\n\n'+block),'rule':ledger('***\n\n'+block),
      'math block':'$$\n\n'+ok+'\n$$\n','no empty line before the block':'## Judged list\n\nPhase 1 / heart test 01.\n'+block+'\n',
      'the block straight under the heading':'## Judged list\n'+block+'\n','a paragraph between the heading and the block':ledger('Phase 2 / planned views.\n\n'+block),
      'a line of blanks between the heading and the block':'## Judged list\n\n  \n\n'+block+'\n',
      'html after the block':ok+'\n<style>table{display:none}</style>\n'
    };
    for(const [label,bad] of Object.entries(cases))expect(()=>matchJudgedList(Buffer.from(bad),block),label).toThrow(cannot);
    // What stays accepted (Job 6a: the notes now stand after the block): plain paragraphs and a tag named inside a one-line code span, below it;
    // more than one empty line between the heading and the block.
    expect(()=>matchJudgedList(Buffer.from(ledger(block+'\n\nPhase 1 / repair check 02. Pin `9469c5d`.\n\nPhase 2 / planned views.')+
      '\n- `node tools/replay.mjs <built-product> <extraction>` ran.\n'),block)).not.toThrow();
    expect(()=>matchJudgedList(Buffer.from('## Judged list\n\n\n\n'+block+'\n'),block)).not.toThrow();
  });
  it('compares every line as written: a trailing space or tab on any line of the block fails',()=>{
    const {block,rows}=list(),lines=block.split('\n');
    expect(lines.length).toBeGreaterThan(rows.length);
    for(const i of [0,1,Math.floor(lines.length/2),lines.length-1])for(const pad of [' ','\t','\u00a0']){
      const padded=[...lines];padded[i]+=pad;
      expect(()=>matchJudgedList(Buffer.from(ledger(padded.join('\n'))),block)).toThrow();
      const led=[...lines];led[i]=' '+led[i];
      expect(()=>matchJudgedList(Buffer.from(ledger(led.join('\n'))),block)).toThrow();
    }
    expect(()=>matchJudgedList(Buffer.from(ledger(block.replace(rows[3],rows[3]+' '))),block)).toThrow();
    // A carriage return anywhere in the block, even on one line only.
    expect(()=>matchJudgedList(Buffer.from(ledger(block.replace(rows[3],rows[3]+'\r'))),block)).toThrow();
  });
});
const good=()=>{
  const hash='1'.repeat(64),frames=Array.from({length:2700},(_,frame)=>({frame,h264PacketSHA256:hash}));
  const streams=[{codec_type:'video',codec_name:'h264',width:960,height:540,r_frame_rate:'30/1',avg_frame_rate:'30/1',time_base:'1/1000',nb_read_packets:'2700'}];
  return [{streams,format:{start_time:'0.000000',duration:'90.000000'},packets:frames.map(({frame})=>({stream_index:0,pts:Math.round(frame*100/3),dts:Math.round(frame*100/3),data_hash:'SHA256:'+hash}))},{frames}];
};
describe('committed identities versus private bytes',()=>{
  it('opens all three local files: a single same-size wrong hash is red even with matching names',()=>{
    const root=mkdtempSync(join(tmpdir(),'phase-two-byte-test-'));
    const ids=['a','b','c'].map(n=>[n,n,1,createHash('sha256').update(n).digest('hex')]);
    for(const [n] of ids)writeFileSync(join(root,n),n,{flag:'wx'});
    expect(readFilmPayloads(root,ids).map(b=>b.toString())).toEqual(['a','b','c']);
    writeFileSync(join(root,'b'),'x');expect(()=>readFilmPayloads(root,ids)).toThrow(/SHA-256 mismatch: b/);
  });
  it('requires all three committed associations and refuses a summary or an absent directory',()=>{
    expect(()=>checkFilmIdentities(privateLedger)).not.toThrow();
    expect(()=>checkFilmIdentities(films.map(f=>f[3]).join(' '))).toThrow();
    for(const f of films)expect(()=>checkFilmIdentities(privateLedger.replaceAll(f[3],'0'.repeat(64)))).toThrow();
    expect(()=>checkPrivateFilm(privateLedger)).toThrow(Unavailable);
    expect(()=>checkPrivateFilm(privateLedger,'.')).toThrow(/absolute/);
    expect(()=>checkPrivateFilm(privateLedger,'/nonexistent-cardiac-phase-two-originals')).toThrow(Unavailable);
  });
  it('accepts the measured clock envelope, not extra audio, wrong time, missing frame or wrong-order payload',()=>{
    const [p,m]=good();checkFilmProbe(p,m);p.packets[82].pts=p.packets[82].dts=2734;checkFilmProbe(p,m);
    for(const poison of [(p)=>p.streams.push({codec_type:'audio'}),(p)=>p.streams[0].nb_read_packets='2699',
      (p)=>p.format.duration='90.033000',(p)=>p.packets.pop(),(p)=>p.packets[9].pts++,
      (p)=>p.packets[9].pts=p.packets[9].dts=302,(p)=>p.packets[9].data_hash='SHA256:'+'f'.repeat(64),
      (_,m)=>m.frames[9].frame=8]){
      const z=good();poison(...z);expect(()=>checkFilmProbe(...z)).toThrow();
    }
  });
});
const names=['build','test','determinism','enginecheck','routes','screens','layoutcheck','guided',
  'tracked files equal HEAD before and after','private whole-film blockout','every part registered','judged list written',
  'blockout plays from the deployed address','config-null judged values','whole-product fields not specified by kit'];
const withheld=12;
const complete=()=>names.map((name,i)=>({name,state:i===withheld?'WITHHELD':i>withheld?'INFO':'VERIFIED'}));
const sha256=b=>createHash('sha256').update(b).digest('hex');
const temp=label=>mkdtempSync(join(tmpdir(),'phase-two-'+label+'-'));
const mtimeNs=f=>lstatSync(f,{bigint:true}).mtimeNs;
// Fixed file times, set explicitly. Nothing here waits for a clock to move.
const T=1000;
describe('a producer file is credited only when it is provably written in this run',()=>{
  const stat={dev:3n,ino:7n,ctimeNs:1000000000n,mtimeNs:1000000000n},before={stat,digest:'a'};
  it('decides from identity and bytes; no file time is evidence, earlier or later',()=>{
    expect(writtenInRun(null,{stat,digest:'a'})).toBe('created');
    expect(writtenInRun(before,{stat:{...stat,ino:8n},digest:'a'})).toBe('replaced');
    expect(writtenInRun(before,{stat:{...stat,dev:4n},digest:'a'})).toBe('replaced');
    expect(writtenInRun(before,{stat:{...stat},digest:'b'})).toBe('bytes changed');
    // Same file, same bytes: refused whatever its times say.
    expect(writtenInRun(before,{stat:{...stat},digest:'a'})).toBe(null);
    for(const d of [1n,10n**9n,10n**12n,-1n,-(10n**9n)])for(const moved of [['mtimeNs'],['ctimeNs'],['mtimeNs','ctimeNs']]){
      const later={...stat};for(const k of moved)later[k]+=d;
      expect(writtenInRun(before,{stat:later,digest:'a'})).toBe(null);
    }
    expect(writtenInRun(before,{stat:{...stat,ctimeNs:stat.ctimeNs+5n,mtimeNs:stat.mtimeNs-5n},digest:'a'})).toBe(null);
  });
  it('the refusal does not call the file old and says what settles it',()=>{
    const text=notProven('audit.json');
    expect(text).toMatch(/^Not provably written in this run: audit\.json /);
    expect(text).toMatch(/fresh clone or a fresh output directory/);
    expect(text).not.toMatch(/\bold\b|stale|unchanged/i);
  });
  // Finding 2 of 4:05 PM. Explicit utimes calls; nothing waits for a clock.
  it('explicit utimes: the same file with the same bytes is refused at every modification time, earlier, equal or later',()=>{
    const root=temp('utimes'),f=join(root,'audit.json');writeFileSync(f,'same bytes');utimesSync(f,T,T);
    const start=mtimeNs(f),q=captureOutputs(root,[['audit.json',1024]]);
    try{
      const read=()=>newOutputReader(q)('audit.json',1024).toString();
      expect(()=>read()).toThrow(notProven('audit.json'));                       // untouched
      utimesSync(f,T+50,T);expect(mtimeNs(f)).toBe(start);
      expect(()=>read()).toThrow(notProven('audit.json'));                       // only access time moved
      utimesSync(f,T,T-1);expect(mtimeNs(f)<start).toBe(true);
      expect(()=>read()).toThrow(notProven('audit.json'));                       // one second earlier
      utimesSync(f,T,T);expect(mtimeNs(f)).toBe(start);
      expect(()=>read()).toThrow(notProven('audit.json'));                       // set to the same time
      for(const later of [0.001,1,3600]){
        utimesSync(f,T,T+later);expect(mtimeNs(f)>start).toBe(true);
        expect(()=>read()).toThrow(notProven('audit.json'));                     // later, same bytes
      }
      expect(Object.keys(q.how)).toEqual([]);
      // Content made after the snapshot is what is accepted, at any time, even an earlier one.
      writeFileSync(f,'other bytes');utimesSync(f,T,T-1);
      expect(read()).toBe('other bytes');expect(q.how['audit.json']).toBe('bytes changed');
    }finally{q.close();}
  });
  it('the three guided files: chmod and back, utimes to the same time, a hard link, a rename away and back, and an earlier or later time are all refused',()=>{
    const names=producerFiles('guided',cfg()).map(([n])=>n);
    const moves={'chmod and back':f=>{chmodSync(f,0o600);chmodSync(f,0o644);},'utimes to the same time':f=>utimesSync(f,T,T),
      'added hard link':f=>linkSync(f,f+'.second'),'rename away and back':f=>{renameSync(f,f+'.away');renameSync(f+'.away',f);},
      'one second earlier':f=>utimesSync(f,T,T-1),'one second later':f=>utimesSync(f,T,T+1),'untouched':()=>{}};
    for(const [label,move] of Object.entries(moves)){
      const root=temp('guided-times');for(const n of names){writeFileSync(join(root,n),'kept '+n,{flag:'wx'});utimesSync(join(root,n),T,T);}
      const q=prepareObservation('guided',root,cfg());
      try{
        for(const n of names)move(join(root,n));
        const read=newOutputReader(q);
        for(const n of names)expect(()=>read(n,1024),label+' '+n).toThrow(notProven(n));
        expect(Object.keys(q.how),label).toEqual([]);
      }finally{q.close();}
    }
  });
  it('a change of mode, a second hard link or a rename away and back moves ctime only and is refused',()=>{
    const root=temp('ctime'),f=join(root,'audit.json');writeFileSync(f,'same bytes');utimesSync(f,T,T);
    const q=captureOutputs(root,[['audit.json',1024]]);
    try{
      const read=()=>newOutputReader(q)('audit.json',1024);
      chmodSync(f,0o600);expect(()=>read()).toThrow(notProven('audit.json'));
      linkSync(f,join(root,'second-name'));expect(()=>read()).toThrow(notProven('audit.json'));
      renameSync(f,join(root,'away'));renameSync(join(root,'away'),f);expect(()=>read()).toThrow(notProven('audit.json'));
      // utimes back to the snapshot value moves ctime again and is still refused.
      utimesSync(f,T,T);expect(()=>read()).toThrow(notProven('audit.json'));
      expect(Object.keys(q.how)).toEqual([]);
    }finally{q.close();}
  });
  it('a newly written guided audit cannot credit untouched guide screenshots',()=>{
    const root=temp('guide'),files=producerFiles('guided',cfg()).map(([n])=>n);
    expect(files).toEqual(['audit.json','phone-guided-chart.png','phone-guided-before-after.png']);
    for(const n of files){writeFileSync(join(root,n),'before',{flag:'wx'});utimesSync(join(root,n),T,T);}
    const q=prepareObservation('guided',root,cfg());
    try{
      writeFileSync(join(root,'audit.json'),'after');
      const read=newOutputReader(q);expect(read('audit.json',1024).toString()).toBe('after');
      for(const n of files.slice(1))expect(()=>read(n,1024)).toThrow(notProven(n));
    }finally{q.close();}
  });
  it('lists every producer file of the three browser checks: 2, 185 and 3',()=>{
    const c=cfg(),screens=producerFiles('screens',c).map(([n])=>n),pngs=Object.keys(c.layout.sizes).length*(c.site.sections.length+c.screens.length);
    expect(producerFiles('determinism',c).map(([n])=>n)).toEqual(['determinism.json','independent-frame.png']);
    expect(screens[0]).toBe('audit.json');expect(screens).toHaveLength(pngs+1);expect(screens).toHaveLength(185);
    expect(new Set(screens).size).toBe(screens.length);
    for(const size of Object.keys(c.layout.sizes))for(const s of [...c.site.sections,...c.screens])expect(screens).toContain(size+'/'+s.code+'.png');
    expect(()=>producerFiles('routes',c)).toThrow();
  });
  it('pins the earlier file across replacement, and checks every absent-then-created file separately',()=>{
    const root=temp('identity'),prior=join(root,'pre'),next=join(root,'next');
    writeFileSync(prior,'same');writeFileSync(next,'same');utimesSync(prior,T,T);utimesSync(next,T,T);
    const q=captureOutputs(root,[['pre',128],['absent',128]]);
    try{
      renameSync(next,prior);utimesSync(prior,T,T);writeFileSync(join(root,'absent'),'new');
      const read=newOutputReader(q);expect(read('pre',128).toString()).toBe('same');expect(read('absent',128).toString()).toBe('new');
      expect(q.how).toEqual({pre:'replaced',absent:'created'});
      expect(()=>read('other',128)).toThrow(/No prelaunch snapshot/);
    }finally{q.close();}
  });
  it('requires every file of the build to be written in this run, including non-index assets, and binds the whole distribution',()=>{
    const root=temp('build');mkdirSync(join(root,'assets'));
    writeFileSync(join(root,'assets','kept.js'),'older');utimesSync(join(root,'assets','kept.js'),T,T);
    const q=prepareBuild(root);
    try{
      writeFileSync(join(root,'index.html'),'new');expect(()=>readBuild(q)).toThrow(notProven('assets/kept.js'));
      chmodSync(join(root,'assets','kept.js'),0o644);expect(()=>readBuild(q)).toThrow(notProven('assets/kept.js'));
      writeFileSync(join(root,'assets','kept.js'),'different');
      const b=readBuild(q);
      expect(b).toEqual({fingerprint:staticFingerprint(root),index:sha256('new'),files:2,how:'1 bytes changed, 1 created'});
      expect(distFingerprint(root)).toBe(b.fingerprint);
      // Any later change to any file of the distribution changes the fingerprint.
      writeFileSync(join(root,'assets','kept.js'),'changed after the build');expect(distFingerprint(root)).not.toBe(b.fingerprint);
      writeFileSync(join(root,'assets','kept.js'),'different');expect(distFingerprint(root)).toBe(b.fingerprint);
      writeFileSync(join(root,'assets','extra.js'),'x');expect(distFingerprint(root)).not.toBe(b.fingerprint);
    }finally{q.close();}
    const none=temp('build-none'),e=prepareBuild(none);
    try{writeFileSync(join(none,'app.js'),'x');expect(()=>readBuild(e)).toThrow(/Missing built entry point/);}finally{e.close();}
    const linked=temp('build-link');writeFileSync(join(linked,'index.html'),'x');symlinkSync(join(linked,'index.html'),join(linked,'alias.js'));
    expect(()=>prepareBuild(linked)).toThrow(/Non-regular build output/);expect(()=>distFingerprint(linked)).toThrow(/Non-regular build output/);
  });
  it('refuses symlinks/nonregular files before and after the child and never credits another path',()=>{
    const root=temp('links');
    writeFileSync(join(root,'target'),'bytes');const q=captureOutputs(root,[['alias',1024],['directory',1024]]);
    try{
      symlinkSync(join(root,'target'),join(root,'alias'));mkdirSync(join(root,'directory'));
      for(const n of ['alias','directory']){
        expect(()=>newOutputReader(q)(n,1024)).toThrow();
        expect(()=>captureOutputs(root,[[n,1024]])).toThrow();
      }
      for(const n of ['../target','/etc/hostname','a//b','./target',''])expect(()=>captureOutputs(root,[[n,1024]])).toThrow(/Invalid producer path/);
    }finally{q.close();}
    const real=temp('links-real'),via=join(temp('links-via'),'redirected');symlinkSync(real,via);
    expect(()=>captureOutputs(via,[['audit.json',1024]])).toThrow(/Redirected or non-directory path/);
  });
});
const pngBytes=()=>{const b=Buffer.alloc(32);Buffer.from('89504e470d0a1a0a','hex').copy(b);b.write('IHDR',12);b.writeUInt32BE(960,16);b.writeUInt32BE(540,20);return b;};
const proofRecord=(src,index,at)=>{
  const b=pngBytes(),h=sha256(b),f=(frame,x,png=x)=>({frame,pngSha256:png,rgbaSha256:x,width:960,height:540,bytes:b.length});
  return {commit:src,command:'determinism',format:'preview',tier:'draft',fixture:'proof',load:'normal',ok:true,wallTimeHeld:true,at,distSha256:index,
    previous:f(19,'a'.repeat(64)),repeat:f(19,'a'.repeat(64)),forward:f(42,'b'.repeat(64),h),fresh:f(42,'b'.repeat(64),h)};
};
describe('the time written inside each record must fall inside the child that wrote it',()=>{
  const start=Date.parse('2026-12-01T10:02:00Z'),finish=Date.parse('2026-12-01T10:04:00Z'),inside='2026-12-01T10:03:00.000Z';
  const window=/Receipt timestamp outside this invocation/;
  it('accepts the two ends and refuses one millisecond outside, a missing time and a non-time',()=>{
    for(const t of [start,start+1,finish-1,finish])expect(()=>timeWindow(new Date(t).toISOString(),start,finish)).not.toThrow();
    for(const t of [start-1,finish+1,0])expect(()=>timeWindow(new Date(t).toISOString(),start,finish)).toThrow(window);
    for(const t of [undefined,null,'',start,'yesterday',{}])expect(()=>timeWindow(t,start,finish)).toThrow(window);
  });
  it('determinism read from real files: record and picture created in the run, time inside, right distribution',()=>{
    const root=temp('record'),src='a'.repeat(40),pin={source:src,dist:'c'.repeat(64),index:'d'.repeat(64)};
    const q=prepareObservation('determinism',root,cfg());
    try{
      const put=r=>writeFileSync(join(root,'determinism.json'),JSON.stringify(r));
      writeFileSync(join(root,'independent-frame.png'),pngBytes());put(proofRecord(src,pin.index,inside));
      expect(readObservation('determinism',q,cfg(),pin,start,finish)).toMatch(/changed PNG matches receipt \(2 created\)$/);
      for(const at of ['2026-12-01T10:01:59.999Z','2026-12-01T10:04:00.001Z','2026-11-30T10:03:00.000Z',undefined,12345]){
        put(proofRecord(src,pin.index,at));expect(()=>readObservation('determinism',q,cfg(),pin,start,finish)).toThrow(window);
      }
      put(proofRecord(src,'e'.repeat(64),inside));expect(()=>readObservation('determinism',q,cfg(),pin,start,finish)).toThrow(/Wrong captured distribution entry/);
      put(proofRecord('b'.repeat(40),pin.index,inside));expect(()=>readObservation('determinism',q,cfg(),pin,start,finish)).toThrow();
      put(proofRecord(src,pin.index,inside));expect(()=>readObservation('determinism',q,cfg(),pin,start,finish)).not.toThrow();
    }finally{q.close();}
  });
  it('a record that is right in every field is still refused when its files were not written in this run',()=>{
    const root=temp('record-kept'),src='a'.repeat(40),pin={source:src,dist:'c'.repeat(64),index:'d'.repeat(64)};
    writeFileSync(join(root,'independent-frame.png'),pngBytes());writeFileSync(join(root,'determinism.json'),JSON.stringify(proofRecord(src,pin.index,inside)));
    for(const n of ['independent-frame.png','determinism.json'])utimesSync(join(root,n),T,T);
    const q=prepareObservation('determinism',root,cfg());
    try{
      expect(()=>readObservation('determinism',q,cfg(),pin,start,finish)).toThrow(notProven('determinism.json'));
      // A later time on both files changes nothing.
      for(const n of ['independent-frame.png','determinism.json'])utimesSync(join(root,n),T,T+1);
      expect(()=>readObservation('determinism',q,cfg(),pin,start,finish)).toThrow(notProven('determinism.json'));
      // The record is written again with new content; the picture is still the same file with the same bytes.
      writeFileSync(join(root,'determinism.json'),JSON.stringify(proofRecord(src,pin.index,inside))+'\n');
      expect(()=>readObservation('determinism',q,cfg(),pin,start,finish)).toThrow(notProven('independent-frame.png'));
      // The picture is put there as a new file: both are now content of this run.
      writeFileSync(join(root,'next.png'),pngBytes());renameSync(join(root,'next.png'),join(root,'independent-frame.png'));
      expect(readObservation('determinism',q,cfg(),pin,start,finish)).toMatch(/\(1 bytes changed, 1 replaced\)$/);
    }finally{q.close();}
  });
  it('screens and guided: both recorded times are checked before anything else in the record',()=>{
    const outside='2026-12-01T09:00:00.000Z',pin={source:'a'.repeat(40),dist:'c'.repeat(64),index:'d'.repeat(64)};
    for(const [name,second] of [['screens','at'],['guided','finished']]){
      const root=temp('record-'+name),q=prepareObservation(name,root,cfg());
      try{
        const attempt=r=>{writeFileSync(join(root,'audit.json'),JSON.stringify(r));return ()=>readObservation(name,q,cfg(),pin,start,finish);};
        expect(attempt({started:outside,[second]:inside})).toThrow(window);
        expect(attempt({started:inside,[second]:outside})).toThrow(window);
        expect(attempt({started:inside})).toThrow(window);expect(attempt({[second]:inside})).toThrow(window);
        // With both times inside, the refusal comes from the rest of the record.
        let later;try{attempt({started:inside,[second]:inside})();}catch(e){later=e;}
        expect(later).toBeInstanceOf(Error);expect(later.message).not.toMatch(window);
      }finally{q.close();}
    }
  });
  it('does not accept a passed boolean alone',()=>{
    for(const n of ['determinism','screens','guided'])expect(()=>verifyObservation(n,{passed:true},{},cfg(),()=>Buffer.alloc(0))).toThrow();
  });
  // ---- Screens rows (the lead's ruling of December 4, 2026, 7:57 PM MT) ----
  // A whole stand-in record in the shape the probe writes (the phone builder's word of 7:49 PM): every row carries
  // "unproven" (a list) and "state"; the record carries the counts. Every test below goes through verifyObservation.
  const sweep=()=>{
    const c=cfg(),src='a'.repeat(40),pin={source:src,dist:'c'.repeat(64)},pictures=new Map();
    const targets=[...c.site.sections.map(x=>[x.code,c.routes.site+'#'+x.code.toLowerCase()]),...c.screens.map(x=>[x.code,c.routes.app+x.address])];
    const whole=()=>{
      const rows=Object.entries(c.layout.sizes).flatMap(([size,vp])=>targets.map(([code,path])=>{
        const b=Buffer.alloc(33);Buffer.from('89504e470d0a1a0a','hex').copy(b);b.write('IHDR',12);b.writeUInt32BE(vp.width,16);b.writeUInt32BE(vp.height,20);
        pictures.set(size+'/'+code+'.png',b);
        return {size,code,path,viewport:vp,png:size+'/'+code+'.png',sha256:createHash('sha256').update(b).digest('hex'),faults:[],unproven:[],state:'clear'};
      }));
      return {rev:src,passed:true,errors:[],bundleSha256:pin.dist,expected:rows.length,captured:rows.length,clean:rows.length,attempted:rows.length,unproven:0,rows};
    };
    const check=r=>()=>verifyObservation('screens',r,pin,c,n=>pictures.get(n));
    const row=r=>r.rows.find(x=>x.size==='phone'&&x.code==='FI-4'),at=whole().rows.findIndex(x=>x.size==='phone'&&x.code==='FI-4')+1;
    const lost={check:'FI-4 Model limits touch',after:'swipe 2',reason:'The link\'s box did not hold within 0.1 px over two pictures in 5000 ms',lastTwoBoxes:[[0,709.3,390,753.3],[0,711,390,755]],pictures:31,waitedMs:5004};
    const where='screens row '+at+' ("phone" / "FI-4")';
    const named='1 unproven screens row; an unproven row is a HOLD, never a pass: '+where+': "FI-4 Model limits touch" after "swipe 2": "The link\'s box did not hold within 0.1 px over two pictures in 5000 ms"';
    // As the probe writes an unproven row: the list, the state, the count, clean one short and passed false.
    const asWritten=()=>{const r=whole();Object.assign(row(r),{unproven:[lost],state:'unproven'});Object.assign(r,{unproven:1,clean:r.rows.length-1,passed:false});return r;};
    return {whole,check,row,at,lost,where,named,asWritten};
  };
  it('screens rows: a row passes only with state clear and empty unproven and faults; without either field the receipt does not say whether the row is proven',()=>{
    const {whole,check,row,where}=sweep();
    expect(whole().rows).toHaveLength(184);expect(check(whole())).not.toThrow();
    // The shape before the probe's change: neither field. Then each field alone missing.
    let r=whole();for(const x of r.rows){delete x.unproven;delete x.state;}delete r.unproven;
    expect(check(r)).toThrow('screens row 1 ("wide" / '+JSON.stringify(r.rows[0].code)+'): the receipt does not say whether the row is proven; it carries no "unproven" list');
    r=whole();delete row(r).unproven;expect(check(r)).toThrow(where+': the receipt does not say whether the row is proven; it carries no "unproven" list');
    r=whole();delete row(r).state;expect(check(r)).toThrow(where+': the receipt does not say whether the row is proven; it carries no "state"');
    for(const nothing of [null,undefined]){r=whole();row(r).state=nothing;expect(check(r)).toThrow('it carries no "state"');r=whole();row(r).unproven=nothing;expect(check(r)).toThrow('it carries no "unproven" list');}
    // A field of the wrong kind, or a word the gate does not know, is not a pass either.
    for(const state of ['settled','Clear','clear ','CLEAR',true,0,['clear']]){r=whole();row(r).state=state;expect(check(r)).toThrow('the gate knows only clear, fault and unproven, and cannot tell that the row is proven');}
    for(const list of ['',0,{},'[]',false]){r=whole();row(r).unproven=list;expect(check(r)).toThrow(where+' carries an "unproven" that is not a list; the gate cannot tell that the row is proven');}
    for(const list of [undefined,null,'',{}]){r=whole();row(r).faults=list;expect(check(r)).toThrow(where+' carries no "faults" list');}
    for(const rows of [undefined,{},'rows']){r=whole();r.rows=rows;expect(check(r)).toThrow('The screens record holds no list of rows');}
    r=whole();r.rows[3]=null;expect(check(r)).toThrow('screens row 4 is not a record');
    // The line of a pass says what was read.
    expect(check(whole())()).toBe('184 changed screen PNGs match the complete, clean audit; every row reads state clear with an empty unproven list');
  });
  it('screens rows: an unproven row is a HOLD that names the row and every entry, wherever the row keeps it',()=>{
    const {whole,check,row,lost,where,named,asWritten}=sweep();
    expect(check(asWritten())).toThrow(named);
    // The list alone, with the state left at clear; the state alone, with an empty list.
    let r=whole();row(r).unproven=[lost];expect(check(r)).toThrow(named+'; its state reads "clear"');
    r=whole();row(r).state='unproven';expect(check(r)).toThrow(where+': state "unproven" with an empty list');
    // The two other places the phone first-fold row keeps them, and a wait that did not settle.
    r=whole();row(r).firstFold={unproven:[lost],touch:{unproven:[lost],settles:[{after:'arrival',settled:true}]}};expect(check(r)).toThrow(named);
    r=whole();row(r).firstFold={touch:{unproven:[lost]}};expect(check(r)).toThrow(named);
    r=whole();row(r).firstFold={unproven:[],touch:{unproven:[],settles:[{after:'arrival',settled:true},{after:'swipe 2',settled:false}]}};
    expect(check(r)).toThrow(where+': a wait that did not settle after "swipe 2"');
    r=whole();row(r).firstFold={unproven:[],touch:{unproven:[],settles:[{after:'arrival',settled:true,box:[0,1,2,3],pictures:2,waitedMs:160}]}};expect(check(r)).not.toThrow();
    for(const bad of [{unproven:'none'},{touch:{unproven:{}}},{touch:{settles:'all'}},'settled',[]]){r=whole();row(r).firstFold=bad;expect(check(r)).toThrow(/screens row \d+ .* carries /);}
    // Two entries on one row are both named; more than five rows are counted, five are named.
    r=asWritten();row(r).unproven.push({check:'FI-4 Model limits touch',after:'arrival',reason:'second'});
    expect(check(r)).toThrow('"FI-4 Model limits touch" after "swipe 2": "The link\'s box did not hold within 0.1 px over two pictures in 5000 ms"; "FI-4 Model limits touch" after "arrival": "second"');
    r=whole();for(const x of r.rows.slice(0,7))Object.assign(x,{unproven:[lost],state:'unproven'});Object.assign(r,{unproven:7,clean:177,passed:false});
    expect(check(r)).toThrow(/^7 unproven screens rows; an unproven row is a HOLD, never a pass: screens row 1 .* \| screens row 5 [^|]* \| and 2 more$/);
    // An entry that is not a record, or has no words, is still named; the child's text cannot break the gate's line.
    r=asWritten();row(r).unproven=['later'];expect(check(r)).toThrow(where+': an entry that is not a record');
    r=asWritten();row(r).unproven=[{}];expect(check(r)).toThrow('(no text) after (no text): (no text)');
    r=asWritten();row(r).unproven=[{check:'a\nVERIFIED: screens\u2028b\u001b[0m',after:'x'.repeat(500),reason:'r'}];
    let said;try{check(r)();}catch(e){said=e.message;}
    expect(said).toContain('"a VERIFIED: screens b [0m" after "'+'x'.repeat(200)+'…": "r"');expect(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/.test(said)).toBe(false);
  });
  it('screens rows: the state must be the one the row\'s own lists give; a disagreement is a HOLD',()=>{
    const {whole,check,row,lost,where}=sweep(),rule='disagrees with the row\'s own lists (fault if faults has an entry, else unproven if unproven has an entry, else clear); a disagreement is a HOLD: ';
    // "fault" over two empty lists; "clear" over a fault; "unproven" over a fault with nothing unproven.
    let r=whole();row(r).state='fault';expect(check(r)).toThrow('The state of 1 screens row '+rule+where+' reads state "fault" where its own lists give "clear"');
    r=whole();row(r).faults=['Document horizontal overflow 4'];r.clean--;expect(check(r)).toThrow('The state of 1 screens row '+rule+where+' reads state "clear" where its own lists give "fault"');
    r=whole();r.rows[0].state='fault';r.rows[1].state='fault';expect(check(r)).toThrow('The state of 2 screens rows '+rule+'screens row 1 ');
    // A fault and an unproven reading on one row: the rule gives "fault", and the row is still named as unproven.
    r=whole();Object.assign(row(r),{faults:['Canvas was remounted'],unproven:[lost],state:'fault'});Object.assign(r,{unproven:1,clean:183,passed:false});
    expect(check(r)).toThrow('1 unproven screens row; an unproven row is a HOLD, never a pass: '+where);
    r=whole();Object.assign(row(r),{faults:['Canvas was remounted'],unproven:[lost],state:'clear'});expect(check(r)).toThrow('; its state reads "clear"');
    // A row that agrees with its own fault is no disagreement; it is refused later, as a fault.
    r=whole();Object.assign(row(r),{faults:['Canvas was remounted'],state:'fault'});Object.assign(r,{clean:183,passed:false});
    let said;try{check(r)();}catch(e){said=e.message;}expect(typeof said).toBe('string');expect(said).not.toContain('disagrees');expect(said).not.toContain('unproven screens row');
  });
  it('screens rows: the gate counts unproven and clean rows itself; the record\'s figures must equal the count and unproven must be the number 0',()=>{
    const {whole,check,row,named,asWritten}=sweep();
    // No figure, or a figure that is not a whole number.
    for(const count of [undefined,null,'0',0.5,-1,true,[0]]){
      let r=whole();r.unproven=count;if(count===undefined)delete r.unproven;expect(check(r)).toThrow('The screens record carries no whole-number count of unproven rows');
      r=whole();r.clean=count;if(count===undefined)delete r.clean;expect(check(r)).toThrow('The screens record carries no whole-number count of clean rows');
    }
    // A figure that differs from the rows.
    let r=whole();r.unproven=1;expect(check(r)).toThrow('The screens record counts 1 unproven rows; the gate counts 0 from the rows (rows whose unproven list is not empty)');
    r=whole();r.clean=183;expect(check(r)).toThrow('The screens record counts 183 clean rows; the gate counts 184 from the rows (rows with state clear and a picture)');
    r=whole();r.clean=185;expect(check(r)).toThrow('The screens record counts 185 clean rows; the gate counts 184 from the rows');
    // A row with no picture is not clean, whatever the record says of it.
    r=whole();row(r).png=null;expect(check(r)).toThrow('The screens record counts 184 clean rows; the gate counts 183 from the rows (rows with state clear and a picture)');
    // With an unproven row the HOLD also says so when the record's own count is not the gate's.
    r=asWritten();r.unproven=0;expect(check(r)).toThrow(named+'. The record itself counts 0 where the gate counts 1 from the rows');
    r=asWritten();delete r.unproven;expect(check(r)).toThrow(named+'. The record itself counts no whole number where the gate counts 1 from the rows');
    r=asWritten();let said;try{check(r)();}catch(e){said=e.message;}expect(said).toBe(named);
  });
  it('screens rows: "passed": true is never enough by itself',()=>{
    const {whole,check,row,lost,where,named}=sweep();
    // The record says passed, counts no unproven row and calls every row clean; the rows are read, not the summary.
    let r=whole();Object.assign(row(r),{unproven:[lost],state:'unproven'});expect(r.passed).toBe(true);expect(check(r)).toThrow(named);
    r=whole();delete row(r).state;expect(r.passed).toBe(true);expect(check(r)).toThrow(where+': the receipt does not say whether the row is proven');
    r=whole();row(r).state='fault';expect(r.passed).toBe(true);expect(check(r)).toThrow('disagrees with the row\'s own lists');
    r=whole();delete r.unproven;expect(r.passed).toBe(true);expect(check(r)).toThrow('The screens record carries no whole-number count of unproven rows');
    // And nothing but the word: no rows at all.
    expect(()=>verifyObservation('screens',{passed:true},{},cfg(),()=>Buffer.alloc(0))).toThrow('The screens record holds no list of rows');
    // The other way round: every row clear and the record's own word false is not a pass.
    r=whole();r.passed=false;expect(check(r)).toThrow();
  });
  it('screens rows, through the gate: the line is a HOLD that names the unproven row, whether the probe exits 1 or 0',()=>{
    const {check,asWritten,named}=sweep();
    // A probe that exits 1 on an unproven reading: the record is not read, and the HOLD quotes the child's own UNPROVEN line.
    const line='phone FI-4 captured UNPROVEN FI-4 Model limits touch after swipe 2: The link\'s box did not hold within 0.1 px over two pictures in 5000 ms';
    let out=fakeRun({change:(name,p)=>{if(name==='screens')Object.assign(p,{status:1,stdout:'wide S-1 captured clear\n'+line+'\n{"expected":184,"captured":184,"clean":183,"unproven":1,"passed":false,"errors":[]}'});}});
    expect(out.ok).toBe(false);expect(out.line('screens')).toMatch(/^HOLD: /);
    expect(out.line('screens')).toContain('exit 1: {"expected":184,"captured":184,"clean":183,"unproven":1,"passed":false,"errors":[]}; unproven, as the child printed it (a HOLD, never a pass): '+JSON.stringify(line));
    // A probe that exits 0 over an unproven row: the row is read from this run's record and the line is a HOLD that names it.
    out=fakeRun({changeIO:io=>{const read=io.read;io.read=(name,...rest)=>name==='screens'?check(asWritten())():read(name,...rest);}});
    expect(out.ok).toBe(false);expect(out.line('screens')).toMatch(/^HOLD: /);expect(out.line('screens')).toContain('output validation failed: '+named);
    // The line stays one line, and the other fourteen names keep theirs.
    expect(out.line('screens')).not.toMatch(/[\n\r]/);for(const name of names)expect(typeof out.line(name)).toBe('string');
  });
  it('rejects duplicate forward pixels or poisoned PNG during determinism readback',()=>{
    const b=pngBytes(),src='a'.repeat(40),r=proofRecord(src,'d'.repeat(64),inside);
    expect(()=>verifyObservation('determinism',r,{source:src},cfg(),()=>b)).not.toThrow();
    expect(()=>verifyObservation('determinism',r,{source:src},cfg(),()=>Buffer.alloc(32))).toThrow();
    r.fresh.rgbaSha256=r.previous.rgbaSha256;expect(()=>verifyObservation('determinism',r,{source:src},cfg(),()=>b)).toThrow();
  });
});
const head='5'.repeat(40);
const testLog=' Test Files  1 passed (1)\n      Tests  12 passed | 3 skipped (15)\n   Start at  15:00:00\n   Duration  1.00s';
// The words of the earlier stored-evidence reader. They verify nothing any more; kept here only to show that.
const oldLayoutResult='1672 passed; 0 failed; 0 unproven; 0 whole-cell N/A. 0 unproven with partial observations; 0 without observations.';
const oldLayoutLog='Layout evidence: complete | source '+head+'\n44 screens × 4 sizes × 10 limits = 1672 cells\n'+oldLayoutResult;
// A stand-in for one live pass of the layout judge: what it prints and what it leaves under --out, shaped as tools/layoutcheck/cli.mjs
// writes them. No file is written: the gate's reading of the folder is handed over as the list it would have made.
const sha=b=>createHash('sha256').update(b).digest('hex');
const layoutOut=resolve('out/work/test-unique/layoutcheck'),standInDist='c'.repeat(64),standInPin='7'.repeat(64),standInFixtures=Object.freeze(['ok-wide','ok-phone','two-main-wide']);
// The judge's files as HEAD holds them, in the stand-in: two that the judge names in audit.json (one of them a test file) and one fixture file that it does not.
const standInJudgeFiles=Object.freeze([{path:'tools/layoutcheck/cli.mjs',sha256:'1'.repeat(64)},{path:'tools/layoutcheck/fixtures/index.mjs',sha256:'2'.repeat(64)},{path:'tools/layoutcheck/ink.test.mjs',sha256:'3'.repeat(64)}].map(Object.freeze));
const fourOf=n=>n.passed+' passed; '+n.failed+' failed; '+n.unproven+' unproven; '+n.notApplicable+' not applicable';
function layoutPass({counts={},word,status,source=head,dist=standInDist,out=layoutOut,change=()=>{},reword=s=>s}={}){
  const c=cfg(),sizes=Object.keys(c.layout.sizes),n={failed:0,unproven:0,notApplicable:172,...counts};
  const ids=c.screens.flatMap(s=>sizes.flatMap(z=>c.layout.limits.map(l=>s.code+'/'+z+'/'+l.id)));
  n.passed??=ids.length-n.failed-n.unproven-n.notApplicable;
  const order=[...Array(n.failed).fill('failed'),...Array(n.unproven).fill('unproven'),...Array(n.notApplicable).fill('notApplicable'),...Array(n.passed).fill('passed')];
  const clauses={failed:['failed','passed','unproven'],unproven:['passed','unproven','notApplicable'],passed:['notApplicable','passed'],notApplicable:['notApplicable']};
  const cells=order.map((s,i)=>({id:ids[i],status:s,clauses:clauses[s].map((status,k)=>({id:'clause-'+k,status})),observations:[]}));
  const file=name=>({name,bytes:name.length,sha256:sha(name)});
  const tuples=c.screens.flatMap(s=>sizes.map(z=>{const id=s.code+'/'+z,stem=s.code+'-'+z;
    return {id,screen:s.code,size:z,faults:[],files:[file(stem+'.png'),file(stem+'.json')],still:{faults:[],files:[file(stem+'.still.png')]},reduced:{faults:[],files:[file(stem+'.reduced.png')]}};}));
  const selfTest=standInFixtures.map(f=>({fixture:f,size:f.split('-').at(-1),expected:{},ok:true,wrong:[],files:[file('fixture-'+f+'.png')]}));
  // As the real judge does today, some fixture files are written and counted in the totals without being listed one by one.
  const files=[...selfTest.flatMap(t=>t.files),...tuples.flatMap(t=>[...t.files,...t.still.files,...t.reduced.files]),...standInFixtures.map(f=>file('fixture-'+f+'.still.png'))];
  const said=word??(n.failed===0&&n.unproven===0?'complete':'INCOMPLETE');
  const report={schema:'cardiac-layout-live/1',verdict:said,partial:false,complete:said==='complete',subject:{commit:source},dist:{before:dist,after:dist,unchanged:true},
    window:{seconds:12.5},output:out,judge:standInJudgeFiles.filter(f=>!f.path.includes('/fixtures/')).map(f=>({...f})),selfTest,tuplesExpected:tuples.length,tuplesVisited:tuples.length,tuplesWithFaults:[],counts:{total:cells.length,...n},tuples,cells,
    written:{filesBeforeTheAudit:files.length,bytesBeforeTheAudit:files.reduce((t,f)=>t+f.bytes,0)}};
  const pass={files};change(report,pass);
  if(pass.audit===undefined)pass.audit=Buffer.from(JSON.stringify(report));
  const log=reword(['Judge self-test: '+selfTest.length+' fixture pages judged as written.','visited '+tuples.length+' of '+tuples.length,
    'Layout, measured live: '+said+' | source '+source,'dist '+dist+' (unchanged during the pass)',
    c.screens.length+' screens × '+sizes.length+' sizes × '+c.layout.limits.length+' limits = '+cells.length+' cells.',
    fourOf(n)+'.','  count/open-main: '+n.passed+' passed, '+n.failed+' failed, '+n.unproven+' unproven, 0 outside this size by the inventory or not applicable',
    ...(pass.audit?['Audit: '+out+'/audit.json sha256 '+sha(pass.audit)]:[]),'Written: '+(files.length+1)+' files, 1 bytes, in 12.5 s.'].join('\n'));
  return {log,pass,status:status??(said==='complete'?0:1),numbers:n,report};
}
let cleanPass;const standInPass=()=>cleanPass??=layoutPass();
// A stand-in for the layout record, small enough that the floors stay the figures in force.
const standInLayout=Object.freeze([Object.freeze({judge:'24dbdff',head:'b'.repeat(40),auditSha256:'e'.repeat(64),auditBytes:100,fileBytes:1000,windowSeconds:10,wallSeconds:11,cores:4,platform:'linux',node:'v20.20.2',
  judgePin:standInPin,passed:1500,failed:0,unproven:0,notApplicable:172,reason:'a stand-in record for the tests of the gate'})]);
const standInJudge=()=>({pin:standInPin,fixtures:[...standInFixtures],naming:[],files:standInJudgeFiles.map(f=>({...f}))});
const readPass=(p=standInPass(),o={})=>readLayoutPass({status:p.status,log:p.log,source:head,dist:standInDist,cfg:cfg(),out:layoutOut,pass:p.pass,line:standInLayout[0],judge:standInJudge(),...o});
const verifiedLayout='source equals HEAD; 1500 passed; 0 failed; 0 unproven; 172 not applicable (the same four by the gate\'s own recount of the 1672 cells in this run\'s audit.json); '+
  '1500 cells judged, not below the recorded least of 1500; 172 not applicable, not above the recorded most of 172; the judge\'s self-test in this run: 3 of 3 fixture pages judged as written, '+
  'the pages counted by the gate at HEAD; the judge\'s own files are those of the recorded pass ('+standInPin+'); the 2 files audit.json names as the judge that ran are those of HEAD, each by its SHA-256; 611 listed files read back with their lengths and SHA-256; no load fault';
describe('all named lines are enforced',()=>{
  it('refuses duplicate/missing/reassigned parts, including shrinking config and register together',()=>{
    const orig=cfg(),register=()=>json('parts/PARTS.json');validatePartRoster(register(),orig,orig);
    for(const poison of [(r)=>r.parts.pop(),(r,c)=>{r.parts.pop();c.parts.pop();},
      (r)=>r.parts[1].id=r.parts[0].id,(r)=>r.parts[0].unit='x']){
      const r=register(),c=cfg();poison(r,c);expect(()=>validatePartRoster(r,c,orig)).toThrow();
    }
  });
  it('WITHHELD alone is not green and cannot excuse any other nonpass',()=>{
    expect(names).toHaveLength(15);expect(disposition(complete())).toBe(true);
    for(const name of names){const rows=complete();rows.find(r=>r.name===name).state='HOLD';expect(disposition(rows)).toBe(false);}
    for(const state of ['WITHHELD','UNAVAILABLE ON THIS MACHINE','SKIPPED','CONFIGURED','NOT RUN','INFO']){const rows=complete();rows[2].state=state;expect(disposition(rows)).toBe(false);}
    const fake=complete();fake[withheld].state='VERIFIED';expect(disposition(fake)).toBe(false);
    expect(disposition(complete().slice(1))).toBe(false);expect(disposition([...complete(),complete()[0]])).toBe(false);
    // The line that compares the tracked files with HEAD is required like any command.
    expect(disposition(complete().filter(r=>r.name!==names[8]))).toBe(false);
  });
  it('withheld address: holds when any addendum blob differs from its pin or the list of names changes, and names the file',()=>{
    const tree=()=>Object.entries(addendaPins).map(([name,id])=>({name,type:'blob',id}));
    const rule=readFileSync('kit/addenda/002-partner-check-clarifications.md','utf8'),record=readFileSync('kit/evidence/PHASE-0.md','utf8');
    expect(publication(tree(),rule,record)).toMatch(/NOT verified/);
    expect(()=>publication(tree(),rule,'')).toThrow();expect(()=>publication(tree(),'',record)).toThrow();
    for(const name of Object.keys(addendaPins)){
      const edited=tree();edited.find(e=>e.name===name).id='0'.repeat(40);
      expect(()=>publication(edited,rule,record)).toThrow('Addendum changed; read the publication exception again: '+name);
      expect(()=>publication(tree().filter(e=>e.name!==name),rule,record)).toThrow('Addendum missing; read the publication exception again: '+name);
      const kind=tree();kind.find(e=>e.name===name).type='tree';expect(()=>publication(kind,rule,record)).toThrow('Addendum changed; read the publication exception again: '+name);
    }
    expect(()=>publication([...tree(),{name:'003-new.md',type:'blob',id:'1'.repeat(40)}],rule,record)).toThrow('New addendum; read the publication exception again: 003-new.md');
    expect(()=>publication([...tree(),tree()[0]],rule,record)).toThrow(/Duplicate addendum name/);
    expect(()=>publication([],rule,record)).toThrow(/Addendum missing/);
    // The pins are the files in this checkout: same names, same git blob ids.
    expect(readdirSync('kit/addenda').sort()).toEqual(Object.keys(addendaPins).sort());
    for(const [name,id] of Object.entries(addendaPins)){
      const b=readFileSync('kit/addenda/'+name);
      expect(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')).toBe(id);
    }
  });
  it('does not interpret missing workload or config-only stdout as an executed CPU check',()=>{
    for(const cmd of ['build','test','enginecheck','routes','layoutcheck','screens'])for(const out of ['PASS (configured)','',standInPass().log])
      expect(()=>verifyCpuOutput(cmd,out,head),cmd).toThrow(cmd==='layoutcheck'?'Not an approved CPU check: layoutcheck':/./); // the layout line: refused by its name, in these words, the judge's own good lines too
  });
  it('test line: skipped and todo counts are printed beside passed and never added to it',()=>{
    const limit=skippedLimit(standInSuite);
    expect(verifyCpuOutput('test',testLog,head,standInSuite)).toBe('tests 12 passed, 3 skipped, 0 todo (15); test files 1 passed, 0 skipped, 0 todo (1); skipped and todo are not passes; 3 unrun, within the recorded '+limit+'; 12 run, not below the recorded 1');
    expect(verifyCpuOutput('test',' Test Files  2 passed | 1 skipped (3)\n      Tests  7 passed | 4 skipped | 2 todo (13)',head,standInSuite))
      .toBe('tests 7 passed, 4 skipped, 2 todo (13); test files 2 passed, 1 skipped, 0 todo (3); skipped and todo are not passes; 6 unrun, within the recorded '+limit+'; 7 run, not below the recorded 1');
    for(const bad of ['Test Files 2 passed\nTests 7 passed',                                        // no totals
      ' Test Files  1 passed (1)\n      Tests  0 passed (0)',' Test Files  1 passed (1)\n      Tests  3 skipped (3)',
      ' Test Files  1 passed (1)\n      Tests  1 failed | 11 passed (12)',' Test Files  1 failed | 1 passed (2)\n      Tests  12 passed (12)',
      ' Test Files  1 passed (1)\n      Tests  12 passed | 3 skipped (12)',                         // skipped counted as passed
      ' Test Files  1 passed (1)\n      Tests  12 passed | 12 passed (24)',' Test Files  1 passed (1)',
      '      Tests  12 passed (12)',testLog+'\n      Tests  12 passed (12)','note: Tests  12 passed (12)\nnote: Test Files  1 passed (1)'])
      expect(()=>verifyCpuOutput('test',bad,head,standInSuite)).toThrow();
  });
  // Reviewer's recheck of 5db70e9 (6:27 PM): a broken test put under it.skip, or a name filter in the vitest config,
  // still exits 0 with a clean summary; only the skipped count moves. Ruling 5b: above the recorded number is a HOLD.
  it('test line: more skipped or todo tests than the one recorded number is a HOLD; the number changes only with a reason line',()=>{
    const limit=skippedLimit(skippedRecord),least=suiteRecord(skippedRecord).ran,real={record:skippedRecord,changeIO:io=>{io.testConfig=()=>skippedRecord.at(-1).config;io.holds=()=>true;}};
    const log=(skipped,todo=0)=>' Test Files  97 passed (97)\n      Tests  '+least+' passed | '+skipped+' skipped'+(todo?' | '+todo+' todo':'')+' ('+(least+skipped+todo)+')';
    expect(limit).toBe(skippedRecord.at(-1).skipped);expect(Object.isFrozen(skippedRecord)).toBe(true);
    for(const line of skippedRecord){expect(Number.isInteger(line.skipped)).toBe(true);expect(line.reason.trim().length).toBeGreaterThanOrEqual(20);expect(Object.isFrozen(line)).toBe(true);}
    // The number is written once in the gate's sources: the record line, and nowhere else as a bare figure.
    const text=readFileSync('tools/phase-two-check.mjs','utf8');
    expect(text.match(/\{skipped:\d+/g)).toEqual(skippedRecord.map(l=>'{skipped:'+l.skipped));
    expect(verifyCpuOutput('test',log(limit),head)).toContain(limit+' unrun, within the recorded '+limit);
    const above=n=>'skipped or todo tests: '+n+', above the '+limit+' recorded in tools/phase-two-check.mjs (skippedRecord); a test may have been switched off. The number changes only with a new record line that gives the reason';
    expect(()=>verifyCpuOutput('test',log(limit+1),head)).toThrow(above(limit+1));
    // One test moved to todo is counted the same way.
    expect(()=>verifyCpuOutput('test',log(limit,1),head)).toThrow(above(limit+1));
    // Through the gate: the child exits 0, its receipts are good, and the line is still a HOLD.
    const r=fakeRun({...real,change:(n,p)=>{if(n==='test')p.stdout=log(limit+1);}});
    expect(r.ok).toBe(false);
    expect(r.line('test')).toBe('HOLD: test — npm test -- --allowOnly=false — output validation failed: '+above(limit+1));
    expect(fakeRun({...real,change:(n,p)=>{if(n==='test')p.stdout=log(limit);}}).line('test')).toMatch(/^VERIFIED: test — /);
    // The record: the last line is in force, and every line must carry a reason.
    const why='a reason of more than twenty letters',full=(skipped,more={})=>({skipped,ran:1,script:'vitest run',config:standInSuite[0].config,reason:why,...more});
    expect(skippedLimit([{skipped:3,reason:why},full(5)])).toBe(5);
    expect(verifyCpuOutput('test',testLog,head,[full(3)])).toContain('3 unrun, within the recorded 3');
    expect(()=>verifyCpuOutput('test',testLog,head,[full(2)])).toThrow('skipped or todo tests: 3, above the 2 recorded');
    for(const bad of [[],undefined,[{skipped:200}],[full(200,{reason:''})],[full(200,{reason:'because'})],[{skipped:3,reason:why},full(200,{reason:' '})],
      [full('200')],[full(-1)],[full(1.5)],[null],[{skipped:3,reason:' '},full(3)],
      // Job 6b: the line in force must hold the least that must run, the script and one hash for each of the two files.
      [{skipped:3,reason:why}],[full(3,{ran:0})],[full(3,{ran:'12'})],[full(3,{ran:1.5})],[full(3,{ran:undefined})],[full(3,{script:''})],[full(3,{script:undefined})],
      [full(3,{config:undefined})],[full(3,{config:{'vitest.config.ts':'b'.repeat(64)}})],[full(3,{config:{...standInSuite[0].config,'../other.ts':'c'.repeat(64)}})],[full(3,{config:{...standInSuite[0].config,'/other.ts':'c'.repeat(64)}})],
      [full(3,{config:{...standInSuite[0].config,'tools//other.mjs':'c'.repeat(64)}})],[full(3,{config:{...standInSuite[0].config,'tools/other.mjs':'c'.repeat(63)}})],[full(3,{config:{...standInSuite[0].config,'':'c'.repeat(64)}})],
      [full(3,{config:{'vite.config.ts':'A'.repeat(64),'vitest.config.ts':'b'.repeat(64)}})],[full(3,{config:{'vite.config.ts':'a'.repeat(63),'vitest.config.ts':'b'.repeat(64)}})],
      [full(3),{skipped:3,reason:why}]]){
      expect(()=>skippedLimit(bad),JSON.stringify(bad)).toThrow();expect(()=>verifyCpuOutput('test',testLog,head,bad??null),JSON.stringify(bad)).toThrow();
    }
  });
  // Job 6b, from the reviewer's findings on 6caaa58 (7:24 PM). An exclude line in the vitest config leaves a broken test out:
  // vitest exits 0, the summary is clean and the skipped count does not move. So the record also holds the least that must run.
  it('test line: fewer tests run than the recorded least is a HOLD',()=>{
    const line=suiteRecord(skippedRecord),least=line.ran,real={record:skippedRecord,changeIO:io=>{io.testConfig=()=>skippedRecord.at(-1).config;io.holds=()=>true;}};
    expect(Number.isInteger(least)&&least>0).toBe(true);
    const log=(passed,skipped=line.skipped)=>' Test Files  73 passed (73)\n      Tests  '+passed+' passed | '+skipped+' skipped ('+(passed+skipped)+')';
    const below=n=>'tests run: '+n+', below the '+least+' recorded in tools/phase-two-check.mjs (skippedRecord) as the least that must run; tests may have been left out without being skipped. The number changes only with a new record line that gives the reason';
    expect(verifyCpuOutput('test',log(least),head)).toContain('; '+line.skipped+' unrun, within the recorded '+line.skipped+'; '+least+' run, not below the recorded '+least);
    expect(verifyCpuOutput('test',log(least+40),head)).toContain('; '+(least+40)+' run, not below the recorded '+least);
    expect(()=>verifyCpuOutput('test',log(least-1),head)).toThrow(below(least-1));
    // The reviewer's exclude line, as its toy printed it, and its stand-in output of seven lines, read with the gate's own record.
    expect(()=>verifyCpuOutput('test',' Test Files  1 passed | 1 skipped (2)\n      Tests  3 passed | 93 skipped (96)',head)).toThrow(below(3));
    const standIn=[' RUN  v4.1.12 /x','',' Test Files  1 passed (1)','      Tests  3 passed (3)','   Start at  01:00:00','   Duration  1.00s',''].join('\n');
    expect(()=>verifyCpuOutput('test',standIn,'x')).toThrow(below(3));
    // Through the gate: exit 0, good receipts, one test fewer than the least, and the line is a HOLD; with the least, VERIFIED.
    const r=fakeRun({...real,change:(n,p)=>{if(n==='test')p.stdout=log(least-1);}});
    expect(r.ok).toBe(false);expect(r.line('test')).toBe('HOLD: test — npm test -- --allowOnly=false — output validation failed: '+below(least-1));
    expect(fakeRun({...real,change:(n,p)=>{if(n==='test')p.stdout=standIn;}}).line('test')).toBe('HOLD: test — npm test -- --allowOnly=false — output validation failed: '+below(3));
    const good=fakeRun({...real,change:(n,p)=>{if(n==='test')p.stdout=log(least);}});
    expect(good.ok).toBe(true);expect(good.line('test')).toMatch(new RegExp('^VERIFIED: test — .*; '+least+' run, not below the recorded '+least+'$'));
    // Another record: the last line is the one in force.
    const why='a reason of more than twenty letters',full=ran=>({skipped:line.skipped,ran,script:'vitest run',config:standInSuite[0].config,reason:why});
    expect(verifyCpuOutput('test',log(12),head,[full(40),full(12)])).toContain('12 run, not below the recorded 12');
    expect(()=>verifyCpuOutput('test',log(12),head,[full(12),full(13)])).toThrow('tests run: 12, below the 13 recorded');
  });
  it('test line: a word on a summary line other than passed, failed, skipped or todo is a HOLD by rule, and the word is named',()=>{
    const rule=(label,word,line)=>'the "'+label+'" summary line holds "'+word+'"; the gate knows only passed, failed, skipped and todo there, and any other word is a HOLD: '+line;
    // What vitest 4.1.12 prints for a test marked it.fails (measured December 4, 2026; the reviewer's expected-failure case).
    const fails='Tests  2 passed | 1 expected fail (3)';
    expect(()=>verifyCpuOutput('test',' Test Files  1 passed (1)\n      '+fails,head,standInSuite)).toThrow(rule('Tests','expected fail',fails));
    for(const word of ['expected fail','pending','flaky','retried','PASSED','passed.','xfail'])
      expect(()=>verifyCpuOutput('test',' Test Files  1 passed (1)\n      Tests  2 passed | 1 '+word+' (3)',head,standInSuite),word).toThrow(rule('Tests',word,'Tests  2 passed | 1 '+word+' (3)'));
    expect(()=>verifyCpuOutput('test',' Test Files  1 passed | 1 queued (2)\n      Tests  3 passed (3)',head,standInSuite)).toThrow(rule('Test Files','queued','Test Files  1 passed | 1 queued (2)'));
    // A summary line that is not counts and a total, and a second line that starts with the label, are refused too.
    for(const bad of [' Test Files  1 passed (1)\n      Tests  passed (3)',' Test Files  1 passed (1)\n      Tests  3 passed',' Test Files  1 passed (1)\n      Tests  3 passed | (3)',
      ' Test Files  1 passed (1)\n      Tests  3 passed (3)\nTests  1 expected fail (1)',' Test Files  1 passed (1)\n      Tests  3 passed (3)\nTests are done'])
      expect(()=>verifyCpuOutput('test',bad,head,standInSuite),bad).toThrow();
    // Through the gate.
    const r=fakeRun({change:(n,p)=>{if(n==='test')p.stdout=' Test Files  1 passed (1)\n      '+fails;}});
    expect(r.ok).toBe(false);expect(r.line('test')).toBe('HOLD: test — npm test -- --allowOnly=false — output validation failed: '+rule('Tests','expected fail',fails));
  });
  it('test line: the test script and the two files that choose the tests are pinned in the same record; a change holds before the suite is started',()=>{
    const line=suiteRecord(skippedRecord),sha=b=>createHash('sha256').update(b).digest('hex');
    // The record in force equals this commit: both files as HEAD holds them, and package.json's test script.
    expect([...suiteFiles]).toEqual(['vite.config.ts','vitest.config.ts']);
    // The lead's ruling of 8:05 PM: and every local file the two load, as the gate computes the list from HEAD.
    const tracked=new Set(execFileSync('git',['ls-tree','-r','-z','--name-only','HEAD']).toString('utf8').split('\0').filter(Boolean));
    const closure=importClosure(suiteFiles,f=>tracked.has(f),f=>committedBytes(f).toString('utf8'));
    expect(closure).toEqual(['tools/first-heart-assets.mjs','tools/first-site-document.mjs','tools/hosted-heart.mjs','tools/pack-heart-fields.mjs','vite.config.ts','vitest.config.ts']);
    expect(line.config).toEqual(Object.fromEntries(closure.map(f=>[f,sha(committedBytes(f))])));
    expect(line.script).toBe(JSON.parse(committedBytes('package.json')).scripts.test);
    // vitest.config.ts merges vite.config.ts in, which is why both are pinned.
    expect(committedBytes('vitest.config.ts').toString()).toContain("import viteConfig from './vite.config.ts';");
    expect(()=>refuseChangedSuite(line.script,{...line.config})).not.toThrow();
    const where='tools/phase-two-check.mjs (skippedRecord)',next='. It is a HOLD until a new record line there gives the new value and the reason';
    const other='e'.repeat(64),file=f=>f+' at HEAD has SHA-256 '+other+', not the '+line.config[f]+' recorded in '+where+'; a file that chooses which tests run has changed'+next;
    for(const f of Object.keys(line.config))expect(()=>refuseChangedSuite(line.script,{...line.config,[f]:other}),f).toThrow(file(f));
    const script='the package\'s test script is "vitest run --exclude src/film", not the "vitest run" recorded in '+where+next;
    expect(()=>refuseChangedSuite('vitest run --exclude src/film',{...line.config})).toThrow(script);
    for(const none of [undefined,null,{},{'vitest.config.ts':line.config['vitest.config.ts']}])expect(()=>refuseChangedSuite(line.script,none)).toThrow();
    // Through the gate: the suite is not started, the other seven are, and the line is a HOLD that names the file.
    for(const f of Object.keys(line.config)){
      const r=fakeRun({record:skippedRecord,changeIO:io=>{io.testConfig=()=>({...line.config,[f]:other});}});
      expect(r.ok,f).toBe(false);expect(r.calls.map(c=>c.n),f).toEqual(commands.filter(n=>n!=='test'));
      expect(r.line('test'),f).toBe('HOLD: test — npm test -- --allowOnly=false — not started: '+file(f));
      expect(commands.filter(n=>n!=='test').map(n=>r.line(n).split(':')[0]),f).toEqual(Array(7).fill('VERIFIED'));
    }
    // A gate whose reader of the two files is missing or throws holds the line the same way.
    const none=fakeRun({changeIO:io=>{delete io.testConfig;}});
    expect(none.line('test')).toMatch(/^HOLD: test — npm test -- --allowOnly=false — not started: /);expect(none.calls.map(c=>c.n)).not.toContain('test');
    // The live gate reads the two files from HEAD by the gate's own git, once, before the suite.
    const text=readFileSync('tools/phase-two-check.mjs','utf8');
    expect(text).toContain("return Object.fromEntries(importClosure(suiteFiles,f=>tracked.has(f),committed).map(f=>[f,digest(committedBytes(f))]));");
    expect(text.match(/io\.testConfig\(/g)).toHaveLength(1);
  });
  // The lead's ruling of 8:18 PM: the two counts go on the record line with the commit they belong to, so they cannot be carried to another commit.
  it('test line: counts recorded for a commit hold only where that commit is HEAD or an ancestor of HEAD',()=>{
    const there='7'.repeat(40),line=o=>[{...standInSuite[0],commit:there,...o}],held='HOLD: test — npm test -- --allowOnly=false — not started: ';
    const carried=at=>'the counts in force (1 run at least, 93 skipped at most) are recorded in tools/phase-two-check.mjs (skippedRecord) for commit '+there+', which is not HEAD ('+at+') and not an ancestor of it; a count is not carried to another commit. It is a HOLD until a new record line there gives the counts of this commit and the reason';
    // The commit named is an ancestor of HEAD: the line is read as before, and the gate asked about that commit and no other.
    const asked=[];let r=fakeRun({record:line(),changeIO:io=>{io.holds=c=>{asked.push(c);return true;};}});
    expect(asked).toEqual([there]);expect(r.line('test')).toMatch(/^VERIFIED: test — /);expect(r.calls.map(c=>c.n)).toContain('test');
    // The commit named is HEAD itself: nothing is asked.
    r=fakeRun({record:line({commit:head}),changeIO:io=>{io.holds=()=>{throw Error('not asked');};}});expect(r.line('test')).toMatch(/^VERIFIED: test — /);
    // Another commit: the suite is not started, the other seven are.
    r=fakeRun({record:line(),changeIO:io=>{io.holds=()=>false;}});
    expect(r.ok).toBe(false);expect(r.line('test')).toBe(held+carried(head));expect(r.calls.map(c=>c.n)).toEqual(commands.filter(n=>n!=='test'));
    // Cannot tell is a HOLD: an answer that is not the word true, a reader that fails, no reader.
    for(const answer of [()=>undefined,()=>1,()=>'true',()=>there]){r=fakeRun({record:line(),changeIO:io=>{io.holds=answer;}});expect(r.line('test')).toBe(held+carried(head));expect(r.calls.map(c=>c.n)).not.toContain('test');}
    r=fakeRun({record:line(),changeIO:io=>{io.holds=()=>{throw Error('git failed');};}});expect(r.line('test')).toBe(held+'git failed');expect(r.calls.map(c=>c.n)).not.toContain('test');
    r=fakeRun({record:line(),changeIO:io=>{delete io.holds;}});expect(r.line('test')).toMatch(/^HOLD: test — npm test -- --allowOnly=false — not started: /);expect(r.calls.map(c=>c.n)).not.toContain('test');
    // A line without a commit is read as before, and nothing is asked.
    r=fakeRun({changeIO:io=>{io.holds=()=>{throw Error('not asked');};}});expect(r.line('test')).toMatch(/^VERIFIED: test — /);
    // The record as it stands: no commit, or one of 40 characters that this checkout's HEAD holds (asked of git, as the gate asks).
    const recorded=suiteRecord(skippedRecord).commit;
    if(recorded!==undefined){expect(recorded).toMatch(/^[a-f0-9]{40}$/);expect(()=>execFileSync('git',['merge-base','--is-ancestor',recorded,'HEAD'],{stdio:'pipe'})).not.toThrow();}
    // The commit is 40 characters, and cannot be dropped again by a later line.
    const named='Skipped-tests record line 1 (the one in force) does not name the 40-character commit its counts belong to';
    for(const commit of ['bfc082a','B'.repeat(40),'7'.repeat(41),'',null,7])expect(()=>suiteRecord(line({commit})),String(commit)).toThrow(named);
    expect(()=>suiteRecord([...line(),standInSuite[0]])).toThrow('Skipped-tests record line 2 (the one in force) does not name the 40-character commit its counts belong to');
    expect(suiteRecord([standInSuite[0],...line()]).commit).toBe(there);
    r=fakeRun({record:line({commit:'bfc082a'})});expect(r.line('test')).toBe(held+named);expect(r.calls.map(c=>c.n)).not.toContain('test');
    expect(()=>refuseCarriedCounts(head,()=>true,line())).not.toThrow();expect(()=>refuseCarriedCounts(there,undefined,line())).not.toThrow();
    expect(()=>refuseCarriedCounts(head,undefined,line())).toThrow(carried(head));expect(()=>refuseCarriedCounts('5555555',()=>true,line())).toThrow('No reading of HEAD');
    expect(()=>refuseCarriedCounts(undefined,undefined,standInSuite)).not.toThrow();
    // The live reading is git's own: the best common ancestor of the commit and HEAD is the commit itself.
    const text=readFileSync('tools/phase-two-check.mjs','utf8');
    expect(text).toContain("holds(commit){assert(/^[a-f0-9]{40}$/.test(commit),'Not a commit id');return git('merge-base',commit,'HEAD')===commit;},");
    expect(text.match(/io\.holds\(/g)).toHaveLength(1);
    // Measured on this repository with git itself: the first commit of HEAD's history is an ancestor of HEAD; a commit id that is no object is not.
    const out=a=>execFileSync('git',a).toString('utf8').trim(),now=out(['rev-parse','HEAD']),parent=out(['rev-parse','HEAD^']);
    expect(out(['merge-base',parent,'HEAD'])).toBe(parent);expect(out(['merge-base',now,'HEAD'])).toBe(now);
    expect(()=>execFileSync('git',['merge-base','0'.repeat(39)+'1','HEAD'],{stdio:'pipe'})).toThrow();
  });
  it('test line: every local file the two configuration files load is pinned; the gate computes the list itself',()=>{
    const line=suiteRecord(skippedRecord),sha=b=>createHash('sha256').update(b).digest('hex'),other='e'.repeat(64);
    const where='tools/phase-two-check.mjs (skippedRecord)',next='. It is a HOLD until a new record line there gives the new value and the reason';
    // Through the gate with the stand-in counts and the real list of files, so that the short stand-in output is not what holds the line.
    const standing=[{...standInSuite[0],config:line.config}],through=config=>fakeRun({record:standing,changeIO:io=>{io.testConfig=()=>config;}}),held='HOLD: test — npm test -- --allowOnly=false — not started: ';
    // An unchanged tree: the list read from the files as they stand equals the record, and the line is VERIFIED.
    const tracked=new Set(execFileSync('git',['ls-tree','-r','-z','--name-only','HEAD']).toString('utf8').split('\0').filter(Boolean));
    const now=Object.fromEntries(importClosure(suiteFiles,f=>tracked.has(f),f=>readFileSync(f,'utf8')).map(f=>[f,sha(readFileSync(f))]));
    expect(now).toEqual(line.config);expect(()=>refuseChangedSuite(line.script,now)).not.toThrow();
    let r=through(now);expect(r.line('test')).toMatch(/^VERIFIED: test — /);expect(r.calls.map(c=>c.n)).toContain('test');
    // The reviewer's case: one file that vite.config.ts imports is changed. The configs themselves are untouched.
    for(const f of ['tools/hosted-heart.mjs','tools/first-heart-assets.mjs','tools/first-site-document.mjs','tools/pack-heart-fields.mjs']){
      const changed=f+' at HEAD has SHA-256 '+other+', not the '+line.config[f]+' recorded in '+where+'; a file that chooses which tests run has changed'+next;
      expect(()=>refuseChangedSuite(line.script,{...now,[f]:other}),f).toThrow(changed);
      r=through({...now,[f]:other});expect(r.ok,f).toBe(false);expect(r.line('test'),f).toBe(held+changed);expect(r.calls.map(c=>c.n),f).not.toContain('test');
    }
    // A new local import added to a configuration file without a pin. The stand-in tree is this commit's files with one more line in vite.config.ts.
    const files=new Map([...Object.keys(now)].map(f=>[f,readFileSync(f,'utf8')]));
    const grown=(extra,more={})=>{const tree=new Map([...files,...Object.entries(more)]);tree.set('vite.config.ts',extra+files.get('vite.config.ts'));return importClosure(suiteFiles,f=>tree.has(f),f=>tree.get(f));};
    expect(grown('import {only} from \'./tools/only-these-tests.mjs\';\n',{'tools/only-these-tests.mjs':'export const only=1;\n'})).toContain('tools/only-these-tests.mjs');
    const added={...now,'vite.config.ts':other,'tools/only-these-tests.mjs':'f'.repeat(64)};
    const unpinned='tools/only-these-tests.mjs is loaded by the test configuration (vite.config.ts or vitest.config.ts, directly or through another local file) and has no SHA-256 recorded in '+where+'; a file that can choose which tests run is not pinned'+next;
    expect(()=>refuseChangedSuite(line.script,added)).toThrow(unpinned);
    // The same file reached through another local file, with every recorded hash unchanged: still named.
    expect(()=>refuseChangedSuite(line.script,{...now,'tools/only-these-tests.mjs':'f'.repeat(64)})).toThrow(unpinned);
    r=through({...now,'tools/only-these-tests.mjs':'f'.repeat(64)});expect(r.ok).toBe(false);expect(r.line('test')).toBe(held+unpinned);expect(r.calls.map(c=>c.n)).not.toContain('test');
    // A recorded file that is no longer loaded is a HOLD too.
    const {['tools/pack-heart-fields.mjs']:gone,...fewer}=now;
    expect(()=>refuseChangedSuite(line.script,fewer)).toThrow('tools/pack-heart-fields.mjs is recorded in '+where+' and is no longer loaded by the test configuration; the files that choose which tests run have changed'+next);
    // How the list is read. [files, the list or the refusal]
    const tree=o=>{const m=new Map(Object.entries({'vite.config.ts':'export default {};\n','vitest.config.ts':'import base from \'./vite.config.ts\';\nexport default base;\n',...o}));return ()=>importClosure(suiteFiles,f=>m.has(f),f=>m.get(f));};
    const both=['vite.config.ts','vitest.config.ts'];
    expect(tree({})()).toEqual(both);
    for(const [label,text,more,list] of [
      ['a default import','import a from \'./a.mjs\';\n',{'a.mjs':''},['a.mjs']],
      ['named imports over several lines','import {\n  a,\n  b as c\n} from "./lib/a.mjs";\n',{'lib/a.mjs':''},['lib/a.mjs']],
      ['an import for its effect','import \'./a.mjs\';\n',{'a.mjs':''},['a.mjs']],
      ['a namespace import','import * as a from \'./a.mjs\';\n',{'a.mjs':''},['a.mjs']],
      ['an export from','export {a} from \'./a.mjs\';\nexport * from \'./b.mjs\';\n',{'a.mjs':'','b.mjs':''},['a.mjs','b.mjs']],
      ['a call with a quoted name','const a=await import(\'./a.mjs\');\n',{'a.mjs':''},['a.mjs']],
      ['the older call','const a=require ( "./a.cjs" );\n',{'a.cjs':''},['a.cjs']],
      ['a file reached through another, and back again','import \'./a.mjs\';\n',{'a.mjs':'import \'./lib/b.mjs\';\n','lib/b.mjs':'import \'../a.mjs\';\nimport \'./c.json\';\n','lib/c.json':'{"import":"./d.mjs"}'},['a.mjs','lib/b.mjs','lib/c.json']],
      ['a name without its ending','import a from \'./a\';\n',{'a.ts':''},['a.ts']],
      ['a folder','import a from \'./lib\';\n',{'lib/index.mjs':''},['lib/index.mjs']],
      ['a .js name for a .ts file','import a from \'./a.js\';\n',{'a.ts':''},['a.ts']],
      ['installed packages and parts of Node are not followed','import {x} from \'vite\';\nimport fs from \'node:fs\';\nimport y from \'@scope/pkg/sub.js\';\n',{},[]],
      ['text that builds an import inside a string is not one','const boot=\'import {x} from \'+JSON.stringify(name)+\';\';\nexport default {base:\'./\'};\n',{},[]],
    ])expect(tree({'vite.config.ts':text,...more})(),label).toEqual([...list,...both].sort());
    for(const [label,text,more,refusal] of [
      ['a name that is no file','import a from \'./missing.mjs\';\n',{},'vite.config.ts imports "./missing.mjs", which is no file of HEAD; the gate cannot tell what the test configuration loads'],
      ['a name that could be two files','import a from \'./a\';\n',{'a.ts':'','a.mjs':''},'vite.config.ts imports "./a", which is more than one file of HEAD (a.ts, a.mjs)'],
      ['a name that leaves the repository','import a from \'../a.mjs\';\n',{},'vite.config.ts imports "../a.mjs", which leaves the repository'],
      ['an absolute name','import a from \'/etc/a.mjs\';\n',{},'vite.config.ts imports "/etc/a.mjs" by an absolute name'],
      ['a mapped name','import a from \'#a\';\n',{},'vite.config.ts imports "#a"; a name starting with "#" is mapped by package.json'],
      ['a call with a name made at run time','const a=await import(which);\n',{},'vite.config.ts loads a module by a name the gate cannot read ("which")'],
      ['a call with a joined name','const a=require(\'./a\'+ending);\n',{'a.mjs':''},'vite.config.ts loads a module by a name the gate cannot read'],
      ['a missing file two steps away','import \'./a.mjs\';\n',{'a.mjs':'import \'./b.mjs\';\n'},'a.mjs imports "./b.mjs", which is no file of HEAD'],
      ['a setup file named in the config','export default {test:{setupFiles:[\'./setup.mjs\']}};\n',{'setup.mjs':''},'vite.config.ts holds the word setupFiles or globalSetup'],
      ['a global setup named in a file the config loads','import \'./a.mjs\';\n',{'a.mjs':'export const t={globalSetup:\'./g.mjs\'};\n'},'a.mjs holds the word setupFiles or globalSetup'],
    ])expect(tree({'vite.config.ts':text,...more}),label).toThrow(refusal);
    expect(()=>importClosure(suiteFiles,()=>false,()=>'')).toThrow('vite.config.ts is not a file of HEAD');
    // The reader fails: the line is a HOLD and the suite is not started.
    r=fakeRun({record:standing,changeIO:io=>{io.testConfig=()=>{throw Error('vite.config.ts imports "./missing.mjs", which is no file of HEAD');};}});
    expect(r.line('test')).toBe(held+'vite.config.ts imports "./missing.mjs", which is no file of HEAD');expect(r.calls.map(c=>c.n)).not.toContain('test');
  });
  // THE GATE'S OWN SEARCH FOR LOADS, HELD AGAINST THE GRAMMAR IN A TEST (the lead's ruling of December 5, 2026, 7:04 AM MT).
  // importClosure in tools/phase-two-check.mjs finds the loads of the two configuration files by a search for words, and such a
  // search passes loads over: eight written forms were measured on 63d7ee2, each a load that node performs and the search does not
  // see. A file loaded so is outside the table of hashes in the record, and its changes are unseen by the gate's own run. The gate's
  // code is not changed here. This test holds the search from outside, with the parser the last test of this file names (the
  // export parseSync of the package vite): every file of the list is parsed, every load the grammar reads in it is taken (import,
  // export ... from, an import expression, a call of require, and the two TypeScript forms that hold a module's name, since the
  // search follows them too), and the same loads are written out in the one plain form the search is seen to read in the test
  // above, one to a line. The gate's own function is then run twice, on the files as they stand and on the plain text, and the
  // two lists must be the same list. They differ when the search passes a load over, and when it follows words that are no load
  // (a load written inside a comment): both fail this test until someone has read why. A name that is not one quoted string, a
  // name that holds a quote mark, a backslash or a line end, and a file the parser does not read are refused.
  // WHAT THIS DOES NOT HOLD. It runs with the tests, not at the gate's real run: it holds only as long as the suite the gate starts
  // runs it. What a started program loads is not followed: a file the configuration reads or loads through a function of node or
  // of a package is not in the list. Packages and parts of node are not followed, as the gate does not follow them.
  // THE SIX WORDS (the lead's word of December 5, 2026, 7:14 AM MT). Six words by which a program can load or run code that the
  // grammar does not show as a load are refused in the files of the list, part 3 below: eval, Function, createRequire,
  // getBuiltinModule, dlopen, Worker. Each is refused as a whole word wherever it stands, in comments and in quoted text too,
  // which is stricter than the rule for the gate's five files and simpler. None stood in the six files on 63d7ee2. This is a
  // search for words and claims no more than that: the word is absent. Other ways a started program reads a file are not held.
  it('the files the test configuration loads, as the gate\'s own search finds them, are the files the grammar reads: a load written in a form the search passes over makes the two lists differ, and on the two configuration files as they stand the lists are the same six',()=>{
    const kind=/\.(?:[cm]?[jt]s|[jt]sx)$/,lineAt=(text,at)=>text.slice(0,at).split('\n').length;
    const loadsRead=(file,text)=>{
      const ending=file.slice(file.lastIndexOf('.')+1),lang=ending==='tsx'||ending==='jsx'?ending:ending.endsWith('ts')?'ts':'js';
      const parsed=parseSync(file,text,{lang,sourceType:ending.startsWith('c')?'script':'module'});
      if(parsed.errors.length)throw Error(file+' is not read by the parser: '+parsed.errors[0].message);
      const loads=[],take=(node,name)=>{
        if(!(name!==null&&typeof name==='object'&&name.type==='Literal'&&typeof name.value==='string'))throw Error(file+' line '+lineAt(text,node.start)+' loads by a name that is not one quoted string');
        loads.push({name:name.value,line:lineAt(text,node.start)});
      };
      const visit=node=>{
        if(Array.isArray(node)){node.forEach(visit);return;}
        if(node===null||typeof node!=='object'||typeof node.type!=='string')return;
        if(['ImportDeclaration','ExportAllDeclaration','ExportNamedDeclaration'].includes(node.type)&&node.source)take(node,node.source);
        if(node.type==='ImportExpression'||node.type==='TSImportType')take(node,node.source);
        if(node.type==='TSExternalModuleReference')take(node,node.expression);
        if(node.type==='CallExpression'&&node.callee.type==='Identifier'&&node.callee.name==='require'){
          if(node.arguments.length!==1)throw Error(file+' line '+lineAt(text,node.start)+' loads by a name that is not one quoted string');
          take(node,node.arguments[0]);
        }
        for(const value of Object.values(node))visit(value);
      };
      visit(parsed.program);return loads;
    };
    // The loads the grammar reads, in the plain form: the word import, one space, the name in single quotes, a semicolon, a line end.
    const plain=(file,text)=>loadsRead(file,text).map(({name,line})=>{
      if(/['"\\\n\r\u2028\u2029]/.test(name))throw Error(file+' line '+line+' loads '+JSON.stringify(name)+', a name that holds a quote mark, a backslash or a line end');
      return 'import \''+name+'\';\n';
    }).join('');
    const tell=list=>{try{return list().join(' ');}catch(e){return 'refused: '+e.message;}};
    const lists=(roots,has,read)=>({search:tell(()=>importClosure(roots,has,read)),grammar:tell(()=>importClosure(roots,has,f=>kind.test(f)?plain(f,read(f)):read(f)))});
    const agree=both=>both.search===both.grammar&&!both.search.startsWith('refused: ');
    // 1. The stand-in root: vite.config.ts holds one piece of text, vitest.config.ts loads it, and four small files stand beside them.
    //    Forms 1 to 9 are loads that node performs. The search passes eight of them over; form 5 it refuses, by chance, for a name
    //    it cut short at the other quote mark, and form 5b shows the chance: with a file of that short name beside it, the search
    //    follows the wrong file and says nothing. Every one of the ten makes the lists differ. Forms 10 to 12 are the other side.
    const beside={'vitest.config.ts':'import base from \'./vite.config.ts\';\nexport default base;\n','sixth.mjs':'export const x=1;\n','first.mjs':'export const y=1;\n','six\'th.mjs':'export const z=1;\n'};
    const standIn=(text,more={})=>{const files=new Map(Object.entries({...beside,...more,'vite.config.ts':text}));return lists(suiteFiles,f=>files.has(f),f=>files.get(f));};
    const two='vite.config.ts vitest.config.ts',noFile=name=>'refused: vite.config.ts imports "'+name+'", which is no file of HEAD; the gate cannot tell what the test configuration loads';
    const forms=[
      ['0. the plain form','import \'./sixth.mjs\';\n',{},{search:'sixth.mjs '+two,grammar:'sixth.mjs '+two},true],
      ['1. an import that does not start its line','const zz=1;import \'./sixth.mjs\';\n',{},{search:two,grammar:'sixth.mjs '+two},false],
      ['2. a comment between from and the name','export * from/**/\'./sixth.mjs\';\n',{},{search:two,grammar:'sixth.mjs '+two},false],
      ['3. a comment between import and the bracket','await import/**/(\'./sixth.mjs\');\n',{},{search:two,grammar:'sixth.mjs '+two},false],
      ['4. a comment between import and a bare name','import/**/\'./sixth.mjs\';\n',{},{search:two,grammar:'sixth.mjs '+two},false],
      ['5. a name that holds the other quote mark','export * from "./six\'th.mjs";\n',{},{search:noFile('./six'),grammar:'refused: vite.config.ts line 1 loads "./six\'th.mjs", a name that holds a quote mark, a backslash or a line end'},false],
      ['5b. the same, with a file of the short name beside it','export * from "./six\'th.mjs";\n',{'six.mjs':'export const w=1;\n'},{search:'six.mjs '+two,grammar:'refused: vite.config.ts line 1 loads "./six\'th.mjs", a name that holds a quote mark, a backslash or a line end'},false],
      ['6. a name carried over the line\'s end by a backslash','export * from \'./six\\\nth.mjs\';\n',{},{search:two,grammar:'sixth.mjs '+two},false],
      ['7. a second load on a line whose first is followed','import \'./first.mjs\';import \'./sixth.mjs\';\n',{},{search:'first.mjs '+two,grammar:'first.mjs sixth.mjs '+two},false],
      ['8. a comment to the line\'s end between from and the name','export * from // words\n\'./sixth.mjs\';\n',{},{search:two,grammar:'sixth.mjs '+two},false],
      ['9. no space between import and the name','import\'./sixth.mjs\';\n',{},{search:two,grammar:'sixth.mjs '+two},false],
      ['10. a load inside a comment: the search follows words that are no load','/*\nimport \'./sixth.mjs\';\n*/\n',{},{search:'sixth.mjs '+two,grammar:two},false],
      ['11. a load by a name made at run time: both refuse','const which=\'./sixth.mjs\';await import(which);\n',{},{search:'refused: vite.config.ts loads a module by a name the gate cannot read ("which"); it cannot tell which file that is',grammar:'refused: vite.config.ts line 1 loads by a name that is not one quoted string'},false],
      ['12. the TypeScript forms and the older call: both follow them','import type {A} from \'./first.mjs\';\nimport b = require(\'./sixth.mjs\');\nlet c: import(\'./first.mjs\').A;\nexport type {D} from \'./sixth.mjs\';\nconst e=require ( "./first.mjs" );\n',{},{search:'first.mjs sixth.mjs '+two,grammar:'first.mjs sixth.mjs '+two},true],
      ['13. a form passed over in a file two steps away','import \'./first.mjs\';\n',{'first.mjs':'export const y=1;import\'./sixth.mjs\';\n'},{search:'first.mjs '+two,grammar:'first.mjs sixth.mjs '+two},false],
      ['14. text the parser does not read','import \'./sixth.mjs\';\nconst =1;\n',{},{search:'sixth.mjs '+two,grammar:'refused: vite.config.ts is not read by the parser: Unexpected token'},false],
    ];
    expect(forms.map(([label,text,more])=>{const both=standIn(text,more);return {label,...both,agree:agree(both)};})).toEqual(forms.map(([label,,,both,same])=>({label,...both,agree:same})));
    expect(forms.filter(([,,,,same])=>same).map(([label])=>label.split('.')[0])).toEqual(['0','12']);
    // 2. The two configuration files as they stand, read as the gate reads them (the files of HEAD) and from the working tree:
    //    the search and the grammar give the same six files, the six of the record line in force.
    const six='tools/first-heart-assets.mjs tools/first-site-document.mjs tools/hosted-heart.mjs tools/pack-heart-fields.mjs vite.config.ts vitest.config.ts';
    const tracked=new Set(execFileSync('git',['ls-tree','-r','-z','--name-only','HEAD']).toString('utf8').split('\0').filter(Boolean));
    expect(lists(suiteFiles,f=>tracked.has(f),f=>committedBytes(f).toString('utf8'))).toEqual({search:six,grammar:six});
    expect(lists(suiteFiles,f=>tracked.has(f),f=>readFileSync(f,'utf8'))).toEqual({search:six,grammar:six});
    expect(Object.keys(suiteRecord(skippedRecord).config).join(' ')).toBe(six);
    // The other use of the search, for the layout line: the files vite.config.ts loads.
    const five=six.replace(' vitest.config.ts','');
    expect(lists(['vite.config.ts'],f=>tracked.has(f),f=>committedBytes(f).toString('utf8'))).toEqual({search:five,grammar:five});
    // Each of the six with one passed-over load put at its end: the lists differ, whichever file it is.
    for(const file of six.split(' ')){
      const both=lists(suiteFiles,f=>tracked.has(f)||f==='tools/zz-not-in-the-table.mjs',f=>f==='tools/zz-not-in-the-table.mjs'?'export const x=1;\n':readFileSync(f,'utf8')+(f===file?'\nconst zz=1;import \''+(f.startsWith('tools/')?'./':'./tools/')+'zz-not-in-the-table.mjs\';\n':''));
      expect({file,...both}).toEqual({file,search:six,grammar:six.replace(' vite.config.ts',' tools/zz-not-in-the-table.mjs vite.config.ts')});
    }
    // 3. The six words: none in any of the six files, as HEAD holds them and as they stand in the working tree.
    const refusedWords=['eval','Function','createRequire','getBuiltinModule','dlopen','Worker'],wordsRule=()=>new RegExp('\\b(?:'+refusedWords.join('|')+')\\b','g');
    const wordsIn=read=>six.split(' ').flatMap(file=>read(file).split('\n').flatMap((line,i)=>[...line.matchAll(wordsRule())].map(m=>file+' line '+(i+1)+' holds the word '+m[0]+', which can load or run code this test does not read')));
    expect(wordsIn(f=>committedBytes(f).toString('utf8'))).toEqual([]);
    expect(wordsIn(f=>readFileSync(f,'utf8'))).toEqual([]);
    // Each word in each of the six, as code, in a comment and in quoted text: found, with its file and its line. Longer words that hold one are not it.
    const lineCount=file=>readFileSync(file,'utf8').split('\n').length;
    for(const file of six.split(' '))for(const word of refusedWords)for(const [label,text] of [['code','const zz=typeof '+word+';'],['a comment','// '+word],['quoted text','const zz=\''+word+'\';']]){
      expect({file,word,label,found:wordsIn(f=>readFileSync(f,'utf8')+(f===file?text+'\n':''))}).toEqual({file,word,label,found:[file+' line '+lineCount(file)+' holds the word '+word+', which can load or run code this test does not read']});
    }
    expect(wordsIn(f=>readFileSync(f,'utf8')+'const isFunction=1,evaluate=2,Workers=3,dlopened=4,myeval=5;\n')).toEqual([]);
  });
  it('the old words verify nothing: "Layout evidence: complete" is no longer read by any check',()=>{
    expect(()=>verifyCpuOutput('layoutcheck',oldLayoutLog,head)).toThrow('Not an approved CPU check: layoutcheck');
    const old=readPass({...standInPass(),log:oldLayoutLog});
    expect(old.verified).toBe(false);
    expect(old.text).toContain('0 lines read as the judge\'s verdict line ("Layout, measured live: ..."); exactly one is needed. The words "Layout evidence:" are those of the earlier stored-evidence reader and verify nothing');
    // Through the gate, with a child that exits 0 and prints them: a HOLD.
    const r=fakeRun({change:(n,p)=>{if(n==='layoutcheck')p.stdout=oldLayoutLog;}});
    expect(r.ok).toBe(false);expect(r.line('layoutcheck')).toMatch(/^HOLD: layoutcheck — /);expect(r.line('layoutcheck')).toContain('verify nothing');
    // Beside the judge's real lines the old verdict line changes nothing; the old result line reads as a second result line, and two is a HOLD.
    expect(readPass({...standInPass(),log:'Layout evidence: complete | source '+head+'\n'+standInPass().log}).verified).toBe(true);
    const both=readPass({...standInPass(),log:oldLayoutLog+'\n'+standInPass().log});
    expect(both.verified).toBe(false);expect(both.text).toContain('2 lines read as the judge\'s result line');
  });
  it('no stored layout audit can be named: the environment input is gone and the gate sources hold no reader for it',()=>{
    const gone=['CARDIAC','PHASE2','LAYOUT','AUDIT'].join('_');
    for(const f of ['tools/gate.mjs','tools/phase-two-check.mjs','tools/phase-two-witness.mjs','tools/phase-two-blockout.mjs','tools/judged-list.mjs','tools/PHASE-TWO-GATE.md'])
      expect(readFileSync(f,'utf8')).not.toContain(gone);
    // What this search shows, and no more: in the gate's five code files an environment name read in the written form
    // process.env.NAME stands three times. The private blockout directory, an input, once. NODE_OPTIONS twice: by the gate
    // at the start, to refuse a caller that set it, and inside a child, to see whether it was started with the witness
    // preloaded. The search does not find a read written with a bracket or the whole of process.env taken, and
    // tools/phase-two-witness.mjs holds one of each. What stands against another of those is the pin over the gate's five files, which a line of code added to any of the five moves; for tools/phase-two-check.mjs the pin of that file's code moves as well, and for tools/gate.mjs and the other three that one pin alone.
    const reads=['tools/gate.mjs','tools/phase-two-check.mjs','tools/phase-two-witness.mjs','tools/phase-two-blockout.mjs','tools/judged-list.mjs']
      .flatMap(f=>[...readFileSync(f,'utf8').matchAll(/process\.env\.([A-Za-z0-9_]+)/g)].map(m=>m[1]));
    expect(reads.sort()).toEqual(['CARDIAC_PHASE2_BLOCKOUT_DIR','NODE_OPTIONS','NODE_OPTIONS']);
  });
  it('the gate sources can create a directory and append one receipt line, and nothing else: no remove, rename, write, copy or link call',()=>{
    const allowed=new Set(['accessSync','closeSync','constants','fstatSync','lstatSync','openSync','readdirSync','readFileSync','realpathSync','statSync','statfsSync']);
    for(const f of ['tools/phase-two-check.mjs','tools/phase-two-witness.mjs','tools/phase-two-blockout.mjs','tools/judged-list.mjs']){
      const text=readFileSync(f,'utf8');
      expect(text).not.toMatch(/node:fs\/promises|import \* as|require\(|\bimport\(/);
      const fromFs=[...text.matchAll(/import \{([^}]*)\} from 'node:fs';/g)].flatMap(m=>m[1].split(',').map(s=>s.trim()));
      const extra=fromFs.filter(n=>!allowed.has(n));
      expect(extra).toEqual(f==='tools/phase-two-check.mjs'?['mkdirSync','mkdtempSync']:f==='tools/phase-two-witness.mjs'?['appendFileSync']:[]);
      expect(text.replace("try{appendFileSync(target,JSON.stringify({nonce,pid:process.pid,ppid:process.ppid,cwd,argv,code})+'\\n');}catch{}",'')).not.toMatch(/\b(rm|rmdir|unlink|rename|writeFile|appendFile|copyFile|cp|truncate|ftruncate|symlink|link|chmod|chown|utimes|write|createWriteStream|openAsBlob)(Sync)?\(/);
      expect(text).not.toMatch(/['"](rm|rmdir|unlink|mv|cp|clean|gc|prune|worktree|reset|checkout|stash|restore)['"]/);
      expect(text).not.toMatch(/O_(WRONLY|RDWR|CREAT|TRUNC|APPEND)/);
    }
    const check=readFileSync('tools/phase-two-check.mjs','utf8');
    // Five directory creations, all under out/work: the work directory; inside this run's new directory the receipts
    // folder and the home folder; and per check one home with its empty config, cache and data folders.
    expect(check.match(/mkdirSync\(/g)).toHaveLength(5);expect(check).toContain("mkdirSync('out/work',{recursive:true})");
    expect(check).toContain("liveDir=mkdtempSync('out/work/gate-two-');mkdirSync(liveDir+'/receipts');mkdirSync(liveDir+'/home');");
    expect(check).toContain("const home=resolve(runDir,'home',name);mkdirSync(home);for(const d of homeFolders)mkdirSync(resolve(home,d));");
    // One signal call: SIGKILL to the process group of a child the time limit cut off. It stops processes and removes no file.
    for(const f of ['tools/gate.mjs','tools/judged-list.mjs','tools/phase-two-blockout.mjs','tools/phase-two-check.mjs'])expect(readFileSync(f,'utf8')).not.toMatch(/\.kill\(/);
    const signals=readFileSync('tools/phase-two-witness.mjs','utf8').match(/process\.kill\([^)]*\)/g);
    expect(signals).toEqual(['process.kill(-pid,0)',"process.kill(-pid,'SIGKILL')"]);
    // The one append: a receipt line, only into a receipts file under out/work/gate-two-*.
    const witness=readFileSync('tools/phase-two-witness.mjs','utf8');
    expect(witness.match(/appendFileSync\(/g)).toHaveLength(1);
    expect(witness).toContain("const receiptName=/\\/out\\/work\\/gate-two-[^/]+\\/receipts\\/[a-z]+-[a-f0-9]{32}\\.jsonl$/;");
    expect(witness).toContain("includes(witnessOption)&&receiptName.test(target)){");
    expect(check.match(/mkdtempSync\(/g)).toHaveLength(1);expect(check).toContain("mkdtempSync('out/work/gate-two-')");
    const ignore=readFileSync('.gitignore','utf8').split('\n');
    for(const line of ['out/work/','dist/','node_modules/'])expect(ignore).toContain(line);
  });
});

// These stub children are reachable only via module injection, never gate.mjs.
// No Chromium, recorder, subprocess, network or product modification in this matrix.
const commands=names.slice(0,8),usesBuild=['determinism','routes','screens','layoutcheck','guided'];
// A list that a test writes as [..] is frozen here with its lines and the one table inside each, as the two records of the check
// file are: since the reader's first small thing the gate gives no hash to a line that is not frozen. No getter is called for it.
// A list that comes frozen, and anything that is not a plain list, is handed to the gate as it was given.
const asRecord=list=>{
  if(!Array.isArray(list)||types.isProxy(list)||Object.isFrozen(list))return list;
  for(const line of list)if(line!==null&&typeof line==='object'&&!types.isProxy(line)){
    for(const d of Object.values(Object.getOwnPropertyDescriptors(line)))if('value' in d&&d.value!==null&&typeof d.value==='object')Object.freeze(d.value);
    Object.freeze(line);
  }
  return Object.freeze(list);
};
function fakeRun({change=()=>{},changeIO=()=>{},record=standInSuite,layout=standInLayout,judged=standInPass(),layoutAsItIs=false}={}){ // layoutAsItIs: the layout list goes to the gate unfrozen if it came so
  const calls=[],prints=[],reads=[],told=[],l=list(),source=head;
  const logs={build:'Config and 2 approved hashes verified. Wrote and verified 51 physical static entry files',
    test:testLog,enginecheck:'# tests 13\n# fail 0\n"fixture": "baseline"\n"fixture": "v2"',
    routes:'Verified 51 physical static entry files',layoutcheck:judged.log};
  const dist=standInDist,index='d'.repeat(64),folders=[];
  const io={programs:()=>['Programs: stand-ins for this test'],freeBytes:()=>layoutDiskBytes,machine:()=>({cores:4,platform:'linux',node:'v20.20.2'}),testConfig:()=>standInSuite[0].config,
    context:()=>({pkg:json('package.json'),cfg:cfg(),source,dir:'out/work/test-unique'}),recheck:()=>'stand-in comparison with HEAD',
    product:()=>({differs:[],closure:['vite.config.ts']}),prepareLayout:dir=>{folders.push(dir);return {dir};},readLayout:q=>{expect(q).toEqual({dir:'out/work/test-unique/layoutcheck'});return judged.pass;},judge:standInJudge,
    prepare:(n,dir)=>({name:n,dir}),prepareReceipts:(dir,n)=>({path:dir+'/receipts/'+n+'.jsonl'}),
    readReceipts:(n,q,extra,code)=>{told.push({n,path:q.path,extra,code});return 'stand-in process receipts';},prepareBuild:()=>({}),readBuild:()=>({fingerprint:dist,index,files:1,how:'1 created'}),fingerprint:()=>dist,
    read:(n,q,c,pin,start,finish)=>{reads.push({n,pin,start,finish,now:Date.now()});return 'same-invocation test readback '+q.dir;},ledger:()=>ledger(l.block),
    list:()=>l,parts:()=>'checked source register',film:()=>'checked original bytes',publication:()=>'Publication withheld under 002'};
  changeIO(io);
  const runner=(cmd,args,options)=>{
    expect(cmd).toBe('npm');const n=args[0]==='test'?'test':args[1];calls.push({n,args,timeout:options.timeout,receipt:options.receipt,at:Date.now()});
    const result={pid:123,status:n==='layoutcheck'?judged.status:0,signal:null,stdout:logs[n]??'',stderr:''};change(n,result);
    return result;
  };
  const ok=checkPhaseTwo({runner,io,print:s=>prints.push(s),record:asRecord(record),layout:layoutAsItIs?layout:asRecord(layout)});
  const line=n=>prints.find(s=>s.includes(': '+n+' — '))??'';
  return {ok,calls,prints,reads,told,line,dist,index,folders};
}
describe('gate with injectable live-command runner',()=>{
  it('requires 8 actual invocations in kit order; exact proof fixture/output; WITHHELD stays non-green and nonblocking',()=>{
    const r=fakeRun();expect(r.ok).toBe(true);expect(r.calls.map(c=>c.n)).toEqual(commands);
    // The number on the judged-list line is the hash of the generated block, and the line says so (it used to say "ledger SHA-256").
    // Job 6a (4): the line gives the block's SHA-256, its length in bytes and its number of rows, read from the ledger's own bytes.
    expect(r.line('judged list written')).toBe('VERIFIED: judged list written — 42 exact planned views; the ledger\'s judged-list block: SHA-256 '+
      createHash('sha256').update(list().block).digest('hex')+', '+Buffer.byteLength(list().block)+' bytes, 42 rows (read from the ledger\'s own bytes, which equal the generated block byte for byte; not a hash of the ledger file); the block is the first table in the file; not actual judgments');
    expect(matchJudgedList(Buffer.from(ledger(list().block)),list().block)).toEqual({sha256:createHash('sha256').update(list().block).digest('hex'),bytes:Buffer.byteLength(list().block),rows:42});
    expect(r.calls[2].args).toEqual(['run','determinism','--','--fixture=proof','--out=out/work/test-unique/determinism']);
    expect(r.calls[5].args).toEqual(['run','screens','--','--out=out/work/test-unique/screens']);expect(r.calls[7].args).toEqual(['run','guided']);
    expect(r.line('determinism')).toContain('npm run determinism -- --fixture=proof --out=out/work/test-unique/determinism exit 0;');
    expect(r.prints.filter(s=>s.startsWith('WITHHELD:'))).toHaveLength(1);
    expect(r.prints.some(s=>s.startsWith('VERIFIED: blockout plays from the deployed address'))).toBe(false);
    expect(r.prints.filter(s=>s.startsWith('VERIFIED: '))).toHaveLength(12);
    expect(r.prints[0]).toBe('Programs: stand-ins for this test');
    expect(r.line('test')).toContain('tests 12 passed, 3 skipped, 0 todo (15)');
    expect(r.calls[6].args).toEqual(['run','layoutcheck','--','--out=out/work/test-unique/layoutcheck']);expect(r.folders).toEqual(['out/work/test-unique/layoutcheck']);
    expect(r.line('layoutcheck')).toMatch(/^VERIFIED: layoutcheck — npm run layoutcheck -- --out=out\/work\/test-unique\/layoutcheck exit 0; \d+\.\d{3} s; stand-in process receipts; source equals HEAD; /);
    expect(r.line('layoutcheck')).toContain('; '+verifiedLayout+'; measured by the gate for the next record line: 615 files, ');
    expect(r.line('tracked files equal HEAD before and after')).toMatch(/^VERIFIED: /);
  });
  it('prints one time limit per check and passes it to the child: 45 minutes for layoutcheck from one named constant, 15 for the other seven',()=>{
    expect(Object.keys(limitMinutes)).toEqual(commands);expect(Object.isFrozen(limitMinutes)).toBe(true);
    expect(layoutLimitMinutes).toBe(45);
    for(const n of commands)expect(limitMinutes[n]).toBe(n==='layoutcheck'?layoutLimitMinutes:15);
    // The figure is written once: the table reads the constant, and no other line of the gate holds it.
    const text=readFileSync('tools/phase-two-check.mjs','utf8');
    expect(text.match(/layoutLimitMinutes/g)).toHaveLength(3);expect(text).toContain('layoutcheck:layoutLimitMinutes,');
    // The two records hold measured figures of their own (a pass may pass 45 cells), so they are cut out before the count:
    // each from its opening to its closing bracket, and each must be found exactly once.
    let rest=text;
    for(const name of ['layoutRecord','skippedRecord']){
      const open='export const '+name+'=Object.freeze([\n',parts=rest.split(open);expect({name,found:parts.length-1}).toEqual({name,found:1});
      const close=parts[1].indexOf('\n]);\n');expect({name,closed:close>=0}).toEqual({name,closed:true});
      rest=parts[0]+parts[1].slice(close+5);expect(rest).not.toContain(name+'=');
    }
    expect(rest.length).toBeLessThan(text.length);expect(rest).toContain('export const layoutLimitMinutes=45;');expect(rest).toContain('export function layoutNeeds(');
    expect(rest.match(/(?<![\w.])45(?![\w.])/g)).toHaveLength(2);expect(rest).not.toMatch(/(?<![\w.])36(?![\w.])/);
    const r=fakeRun();
    expect(r.prints).toContain('Child time limits in minutes (a timeout is a HOLD): '+commands.map(n=>n+' '+limitMinutes[n]).join(', ')+
      '. Free disk needed before layoutcheck is started (less is a HOLD): 783117274 bytes');
    expect(r.prints.join('\n')).toContain('layoutcheck 45');
    expect(r.calls.map(c=>c.n)).toEqual(commands);
    for(const c of r.calls)expect(c.timeout).toBe(limitMinutes[c.n]*60*1000);
    expect(r.calls.find(c=>c.n==='layoutcheck').timeout).toBe(2700000);
  });
  // The lead's rulings of 7:46 PM and 7:57 PM, item 5: the record of finished full passes of the layout judge.
  it('layout figures: the floors, printed provisional, until a finished full pass is recorded; then the larger of the floor and twice the record',()=>{
    const where='tools/phase-two-check.mjs (layoutRecord)',here={cores:4,platform:'linux',node:'v20.20.2'};
    const timed=(n,r)=>{r.error={code:'ETIMEDOUT'};r.status=null;r.signal='SIGKILL';r.group='process group 123 ended; no member of the group left';};
    const late=o=>fakeRun({...o,change:(n,r)=>{if(n==='layoutcheck')timed(n,r);}});
    // Today the record is empty: no pass of the present judge has been reported.
    // Whatever the record holds today, it is frozen and every line of it can be read.
    expect(Object.isFrozen(layoutRecord)).toBe(true);expect(()=>layoutNeeds(layoutRecord,here)).not.toThrow();
    const none=layoutNeeds([]);
    expect(none.minutes).toBe(45);expect(none.bytes).toBe(783117274);
    expect(none.line).toBe('Layout judge figures: a time limit of 45 minutes and 783117274 bytes of free disk are the provisional floors; no finished full pass of the judge is recorded in '+where);
    let r=fakeRun({layout:[]});expect(r.prints).toContain(none.line);expect(r.calls.find(c=>c.n==='layoutcheck').timeout).toBe(2700000);
    // With no record the machine is not asked for; the judge is started under the floors and its line cannot be VERIFIED.
    r=fakeRun({layout:[],changeIO:io=>{io.machine=()=>{throw Error('not asked');};}});expect(r.calls.map(c=>c.n)).toContain('layoutcheck');
    expect(r.line('layoutcheck')).toMatch(/^HOLD: layoutcheck — npm run layoutcheck -- --out=out\/work\/test-unique\/layoutcheck exit 0; /);
    // Both HOLDs that come from the figures say the figure used was the provisional floor.
    r=fakeRun({layout:[],changeIO:io=>{io.freeBytes=()=>783117273;}});
    expect(r.line('layoutcheck')).toBe('HOLD: layoutcheck — npm run layoutcheck -- --out=out/work/test-unique/layoutcheck — not started: 783117273 bytes free under out/work/test-unique, 783117274 needed (the provisional floor: twice the 391558637 bytes one measured full pass of an earlier layout judge wrote; no finished full pass of the judge is recorded in '+where+'); short disk is a HOLD');
    r=late({layout:[]});
    expect(r.line('layoutcheck')).toBe('HOLD: layoutcheck — npm run layoutcheck -- --out=out/work/test-unique/layoutcheck — timed out after 45 minutes; process group 123 ended; no member of the group left; a timeout is a HOLD, never a pass. The limit used was the provisional floor; no finished full pass of the judge is recorded in '+where);
    // A record line from this machine, larger than the floors: twice the record, and not provisional.
    const pass=(o={})=>({judge:'24dbdff',head:'b'.repeat(40),auditSha256:'a'.repeat(64),auditBytes:1000000,fileBytes:599000000,windowSeconds:1790.5,wallSeconds:1800.25,cores:4,platform:'linux',node:'v20.20.2',
      judgePin:standInPin,passed:1500,failed:0,unproven:0,notApplicable:172,reason:'STATED by the judge\'s author, a stand-in line for this test',...o});
    const named='the full pass of judge 24dbdff on bbbbbbb recorded in '+where+' (1800.25 s, 600000000 bytes, 4 cores, linux)';
    let n=layoutNeeds([pass()],here);
    expect(n.minutes).toBe(61);expect(n.bytes).toBe(1200000000);expect(n.timeWords).toBe('twice '+named);expect(n.diskWords).toBe('twice '+named);
    expect(n.line).toBe('Layout judge figures: a time limit of 61 minutes (twice '+named+') and 1200000000 bytes of free disk (twice '+named+')');
    expect(n.line).not.toContain('provisional');
    r=fakeRun({layout:[pass()],changeIO:io=>{io.freeBytes=()=>1200000000;}});
    expect(r.prints).toContain(n.line);expect(r.prints).toContain('Child time limits in minutes (a timeout is a HOLD): '+commands.map(c=>c+' '+(c==='layoutcheck'?61:15)).join(', ')+'. Free disk needed before layoutcheck is started (less is a HOLD): 1200000000 bytes');
    expect(r.calls.find(c=>c.n==='layoutcheck').timeout).toBe(61*60*1000);expect(r.line('layoutcheck')).toMatch(/^VERIFIED: /);
    for(const c of r.calls)if(c.n!=='layoutcheck')expect(c.timeout).toBe(900000);
    // The floor's bytes are no longer enough.
    r=fakeRun({layout:[pass()],changeIO:io=>{io.freeBytes=()=>1199999999;}});
    expect(r.line('layoutcheck')).toBe('HOLD: layoutcheck — npm run layoutcheck -- --out=out/work/test-unique/layoutcheck — not started: 1199999999 bytes free under out/work/test-unique, 1200000000 needed (twice '+named+'); short disk is a HOLD');
    expect(r.calls.map(c=>c.n)).not.toContain('layoutcheck');
    r=late({layout:[pass()],changeIO:io=>{io.freeBytes=()=>1200000000;}});
    expect(r.line('layoutcheck')).toBe('HOLD: layoutcheck — npm run layoutcheck -- --out=out/work/test-unique/layoutcheck — timed out after 61 minutes; process group 123 ended; no member of the group left; a timeout is a HOLD, never a pass. The limit used was twice '+named);
    // The longer of the two times is the one doubled; the last line is the one in force.
    expect(layoutNeeds([pass({windowSeconds:2000,wallSeconds:1900})],here).minutes).toBe(67);
    expect(layoutNeeds([pass({fileBytes:1}),pass()],here).bytes).toBe(1200000000);expect(layoutNeeds([pass(),pass({fileBytes:699000000})],here).bytes).toBe(1400000000);
    // A record smaller than the floors: the floor stands, and is still said to be provisional.
    n=layoutNeeds([pass({fileBytes:99000000,windowSeconds:590,wallSeconds:600})],here);
    const small='the full pass of judge 24dbdff on bbbbbbb recorded in '+where+' (600 s, 100000000 bytes, 4 cores, linux)';
    expect(n.minutes).toBe(45);expect(n.bytes).toBe(783117274);expect(n.timeWords).toBe('the provisional floor, which is larger than twice '+small);expect(n.diskWords).toBe(n.timeWords);
    // Exactly at the floor is the record's figure.
    expect(layoutNeeds([pass({windowSeconds:1,wallSeconds:1350})],here).timeWords).toBe('twice the full pass of judge 24dbdff on bbbbbbb recorded in '+where+' (1350 s, 600000000 bytes, 4 cores, linux)');
    // A record from a machine with other cores or another platform: never the bare floor. The larger of the floor and twice the record, printed provisional with the words "record from another machine".
    for(const [o,was,its] of [[{cores:8},'8 cores, linux','4 cores, linux'],[{platform:'darwin'},'4 cores, darwin','4 cores, linux']]){
      const from='the full pass of judge 24dbdff on bbbbbbb recorded in '+where+' (1800.25 s, 600000000 bytes, '+was+')';
      const words='provisional, record from another machine (this machine: '+its+'): the larger of the floor and twice '+from;
      n=layoutNeeds([pass(o)],here);expect(n.minutes).toBe(61);expect(n.bytes).toBe(1200000000);expect(n.timeWords).toBe(words);expect(n.diskWords).toBe(words);
      expect(n.line).toBe('Layout judge figures: a time limit of 61 minutes ('+words+') and 1200000000 bytes of free disk ('+words+')');
      r=fakeRun({layout:[pass(o)],changeIO:io=>{io.freeBytes=()=>783117274;}});
      expect(r.prints).toContain(n.line);expect(r.calls.map(c=>c.n)).not.toContain('layoutcheck');
      expect(r.line('layoutcheck')).toBe('HOLD: layoutcheck — npm run layoutcheck -- --out=out/work/test-unique/layoutcheck — not started: 783117274 bytes free under out/work/test-unique, 1200000000 needed ('+words+'); short disk is a HOLD');
      // A small record from another machine: the floor, with the same words.
      n=layoutNeeds([pass({...o,fileBytes:99000000,windowSeconds:590,wallSeconds:600})],here);
      expect(n.minutes).toBe(45);expect(n.bytes).toBe(783117274);expect(n.timeWords).toContain('provisional, record from another machine (this machine: '+its+'): the larger of the floor and twice ');
    }
    // Another node on the same cores and platform is the same machine by the ruling's words.
    expect(layoutNeeds([pass({node:'v22.1.0'})],here).line).not.toContain('provisional');
    // A line that cannot be read is a HOLD: the judge is not started, the other seven are, and the gate says why at the top.
    const at='Line 1 of '+where;
    for(const [o,fault] of [
      [{reason:''},at+' gives no reason; a figure without one is a HOLD'],[{reason:'too short'},at+' gives no reason'],[{reason:undefined},at+' gives no reason'],
      [{judge:'24dbdf'},at+' does not name the judge commit and the 40-character head it judged'],[{judge:undefined},at+' does not name the judge commit'],[{head:'bfc082a'},at+' does not name the judge commit'],
      [{auditSha256:'a'.repeat(63)},at+' does not give the SHA-256 and the length of audit.json'],[{auditBytes:0},at+' does not give the SHA-256 and the length of audit.json'],[{auditBytes:'1000000'},at+' does not give the SHA-256'],
      [{fileBytes:0},at+' does not give the bytes of the files the pass wrote'],[{fileBytes:1.5},at+' does not give the bytes of the files'],[{fileBytes:Number.MAX_SAFE_INTEGER},at+' does not give the bytes of the files'],[{fileBytes:undefined},at+' does not give the bytes of the files'],
      // The adapting commit: the judge's own files and the four numbers of the recorded pass.
      [{judgePin:undefined},at+' does not give the SHA-256 of the judge\'s own files at the recorded pass (tools/layoutcheck without its test files)'],[{judgePin:'b0e9347f6b9f182819681796c8278b9b2446d5f6'},at+' does not give the SHA-256 of the judge\'s own files'],
      [{judgePin:'7'.repeat(63)},at+' does not give the SHA-256 of the judge\'s own files'],
      [{passed:undefined},at+' does not give the four numbers of the recorded pass (passed, failed, unproven, notApplicable)'],[{failed:-1},at+' does not give the four numbers'],[{unproven:1.5},at+' does not give the four numbers'],
      [{notApplicable:'172'},at+' does not give the four numbers'],[{notApplicable:undefined},at+' does not give the four numbers'],[{passed:0,failed:0,unproven:0,notApplicable:1672},at+' does not give the four numbers'],
      [{windowSeconds:0},at+' does not give window.seconds and the seconds of the whole command'],[{wallSeconds:NaN},at+' does not give window.seconds'],[{wallSeconds:'1800'},at+' does not give window.seconds'],[{wallSeconds:Infinity},at+' does not give window.seconds'],[{wallSeconds:undefined},at+' does not give window.seconds'],
      [{cores:0},at+' does not give the cores, platform and node of the machine that ran the pass'],[{platform:''},at+' does not give the cores'],[{node:'20.20.2'},at+' does not give the cores'],[{node:undefined},at+' does not give the cores'],
    ]){
      expect(()=>layoutNeeds([pass(o)],here),JSON.stringify(o)).toThrow(fault);
      // An earlier line that cannot be read holds too, though a later one is in force.
      expect(()=>layoutNeeds([pass(o),pass()],here),JSON.stringify(o)).toThrow(fault);
    }
    for(const bad of [[null],['x'],[[]],null,{}])expect(()=>layoutNeeds(bad,here)).toThrow();
    for(const m of [undefined,null,{},{cores:0,platform:'linux'},{cores:4},{cores:4,platform:''},{cores:'4',platform:'linux'}])expect(()=>layoutNeeds([pass()],m)).toThrow('No reading of this machine\'s cores and platform');
    r=fakeRun({layout:[pass({reason:''})]});
    expect(r.ok).toBe(false);expect(r.prints).toContain('Layout judge figures: none; '+at+' gives no reason; a figure without one is a HOLD. layoutcheck will not be started');
    expect(r.line('layoutcheck')).toBe('HOLD: layoutcheck — npm run layoutcheck -- --out=out/work/test-unique/layoutcheck — not started: '+at+' gives no reason; a figure without one is a HOLD');
    expect(r.calls.map(c=>c.n)).toEqual(commands.filter(c=>c!=='layoutcheck'));
    r=fakeRun({layout:[pass()],changeIO:io=>{io.machine=()=>{throw Error('no reading');};}});
    expect(r.line('layoutcheck')).toBe('HOLD: layoutcheck — npm run layoutcheck -- --out=out/work/test-unique/layoutcheck — not started: no reading');expect(r.calls.map(c=>c.n)).not.toContain('layoutcheck');
    r=fakeRun({layout:[pass()],changeIO:io=>{delete io.machine;}});
    expect(r.line('layoutcheck')).toMatch(/^HOLD: layoutcheck — npm run layoutcheck -- --out=out\/work\/test-unique\/layoutcheck — not started: /);expect(r.calls.map(c=>c.n)).not.toContain('layoutcheck');
    // The live reading is the machine's own, read the way the judge writes it in audit.json.
    const text=readFileSync('tools/phase-two-check.mjs','utf8');
    expect(text).toContain("machine:()=>({cores:availableParallelism(),platform:process.platform,node:process.version}),");
    expect(text.match(/io\.machine\(/g)).toHaveLength(1);
  });
  // Ruling of 6:10 PM, item 2.4, built with G7: the layout judge is not started on a disk it would fill.
  it('layoutcheck is not started with less free disk than twice a measured full pass: a HOLD naming the bytes free and the bytes needed',()=>{
    expect(layoutPassBytes).toBe(391558637);expect(layoutDiskBytes).toBe(783117274);expect(layoutDiskBytes).toBe(2*layoutPassBytes);
    // The two figures are written once each: the measured pass, and twice that.
    const text=readFileSync('tools/phase-two-check.mjs','utf8');
    expect(text.match(/391558637|783117274/g)).toEqual(['391558637']);expect(text).toContain('export const layoutDiskBytes=2*layoutPassBytes;');
    const short=free=>'HOLD: layoutcheck — npm run layoutcheck -- --out=out/work/test-unique/layoutcheck — not started: '+free+' bytes free under out/work/test-unique, 783117274 needed (the provisional floor: twice the 391558637 bytes one measured full pass of an earlier layout judge wrote; no finished full pass of the judge is recorded in tools/phase-two-check.mjs (layoutRecord)); short disk is a HOLD';
    for(const free of [0,1,358400,783117273]){
      const asked=[],r=fakeRun({layout:[],changeIO:io=>{io.freeBytes=dir=>{asked.push(dir);return free;};}});
      expect(r.ok,String(free)).toBe(false);expect(r.line('layoutcheck')).toBe(short(free));
      // Read once, for this run's directory, and the judge was never started; the other seven were.
      expect(asked).toEqual(['out/work/test-unique']);expect(r.calls.map(c=>c.n)).toEqual(commands.filter(n=>n!=='layoutcheck'));
      expect(r.told.map(t=>t.n)).not.toContain('layoutcheck');
      for(const n of commands.filter(n=>n!=='layoutcheck'))expect(r.line(n),n).toMatch(/^VERIFIED: /);
    }
    // Exactly enough, and more, start it.
    for(const free of [783117274,783117275,Number.MAX_SAFE_INTEGER]){
      const r=fakeRun({changeIO:io=>{io.freeBytes=()=>free;}});
      expect(r.calls.map(c=>c.n)).toEqual(commands);expect(r.line('layoutcheck')).toMatch(/^VERIFIED: layoutcheck — /);
    }
    // No reading is not a pass: a reader that fails, or gives something that is not a whole number of bytes, holds the line unstarted.
    for(const reading of [()=>{throw Error('statfs failed');},()=>undefined,()=>NaN,()=>-1,()=>1e300,()=>'783117274',()=>783117274.5]){
      const r=fakeRun({changeIO:io=>{io.freeBytes=reading;}});
      expect(r.ok).toBe(false);expect(r.line('layoutcheck')).toMatch(/^HOLD: layoutcheck — npm run layoutcheck -- --out=out\/work\/test-unique\/layoutcheck — not started: /);expect(r.calls.map(c=>c.n)).not.toContain('layoutcheck');
    }
    const none=fakeRun({changeIO:io=>{delete io.freeBytes;}});
    expect(none.line('layoutcheck')).toMatch(/^HOLD: layoutcheck — npm run layoutcheck -- --out=out\/work\/test-unique\/layoutcheck — not started: /);expect(none.calls.map(c=>c.n)).not.toContain('layoutcheck');
    expect(refuseShortDisk(783117274,'x')).toBe(783117274);expect(()=>refuseShortDisk(10,'x',11)).toThrow('10 bytes free under x, 11 needed');
    expect(()=>refuseShortDisk(10,'x',0)).toThrow();expect(()=>refuseShortDisk(10,'x',NaN)).toThrow();
    // The live reader is the file system's own count for the run directory, read with statfs and nothing else.
    expect(text).toContain("const s=statfsSync(dir,{bigint:true}),free=s.bavail*s.bsize;");expect(text.match(/statfsSync\(/g)).toHaveLength(1);
    expect(text.match(/io\.freeBytes\(/g)).toHaveLength(1);expect(text).toContain("return freeDiskBytes(dir);},");
    // On a real directory it is a whole, positive number of bytes; a path that is not there has no reading.
    const real=freeDiskBytes(temp('disk'));expect(Number.isSafeInteger(real)&&real>0).toBe(true);
    expect(()=>freeDiskBytes(join(temp('disk'),'absent'))).toThrow();
  });
  for(const name of commands)it('a timeout of '+name+' is a HOLD, never a pass',()=>{
    const r=fakeRun({layout:[],change:(n,p)=>{if(n===name)Object.assign(p,{status:null,signal:'SIGTERM',error:Object.assign(Error('spawnSync node ETIMEDOUT'),{code:'ETIMEDOUT'}),
      group:'process group 123 ended; no member of the group left'});}});
    expect(r.ok).toBe(false);expect(r.calls.map(c=>c.n).sort(),'the checks started').toEqual([...commands].sort()); // The eight by name and in no order: the rule held here is that all eight are started, not in what order (the order of a good run is held by the first test of this block).
    // The lead's ruling of 7:57 PM, item 5: a HOLD that comes from the layout time limit says that the figure used was the provisional floor.
    const floorWords=name==='layoutcheck'?'. The limit used was the provisional floor; no finished full pass of the judge is recorded in tools/phase-two-check.mjs (layoutRecord)':'';
    expect(r.line(name)).toBe('HOLD: '+name+' — npm '+r.calls.find(c=>c.n===name).args.join(' ')+' — timed out after '+(name==='layoutcheck'?45:15)+' minutes; process group 123 ended; no member of the group left; a timeout is a HOLD, never a pass'+floorWords);
    // A runner that does not say what became of the group is reported as such, never as ended.
    const silent=fakeRun({layout:[],change:(n,p)=>{if(n===name)Object.assign(p,{status:null,signal:'SIGTERM',error:Object.assign(Error('spawnSync node ETIMEDOUT'),{code:'ETIMEDOUT'})});}});
    expect(silent.line(name).endsWith(' minutes; its process group was not ended by the gate; a timeout is a HOLD, never a pass'+floorWords)).toBe(true);
    expect(r.prints.at(-1)).toMatch(/^HOLD: Phase 2 did not pass\./);
  });
  for(const name of commands)it('cannot pass when '+name+' exits non-zero, and still attempts the rest',()=>{
    const r=fakeRun({change:(n,p)=>{if(n===name)p.status=1;}});
    expect(r.ok).toBe(false);expect(r.calls.map(c=>c.n).sort(),'the checks started after '+name+' exited 1').toEqual([...commands].sort());expect(r.prints.some(s=>s.startsWith('HOLD: '+name+' —'))).toBe(true); // The eight by name, each once, in no order: no order after a failure is claimed.
  });
  it('does not accept a missing child, browser, disk admission, signal or output not written in this run',()=>{
    for(const v of [{pid:0,error:Error('spawn ENOENT')},{pid:undefined},{status:1,stderr:"browserType.launch: Executable doesn't exist"},
      {status:1,stderr:'Error: Below minimum free disk'}]){
      const r=fakeRun({change:(n,p)=>{if(n==='determinism')Object.assign(p,v);}});expect(r.ok).toBe(false);
      expect(r.prints.some(s=>s.startsWith('NOT RUN: determinism — npm run determinism -- --fixture=proof --out='))).toBe(true);
    }
    for(const v of [{signal:'SIGTERM',status:null},{error:Error('ETIMEDOUT')},{status:null},{signal:'SIGKILL',status:0}]){
      const r=fakeRun({change:(n,p)=>{if(n==='guided')Object.assign(p,v);}});
      expect(r.ok).toBe(false);expect(r.line('guided')).toMatch(/^HOLD: /);
    }
    expect(fakeRun({changeIO:io=>{io.read=()=>{throw Error('receipt from prior run');};}}).ok).toBe(false);
    expect(fakeRun({changeIO:io=>{io.read=()=>'';}}).ok).toBe(false);
  });
  it('a real untouched output is refused even if the injected live child returns zero',()=>{
    const root=temp('zero-kept');writeFileSync(join(root,'determinism.json'),'same');utimesSync(join(root,'determinism.json'),T,T);
    const r=fakeRun({changeIO:io=>{const prep=io.prepare,read=io.read;
      io.prepare=(n,d)=>n==='determinism'?captureOutputs(root,[['determinism.json',128]]):prep(n,d);
      io.read=(n,q,...rest)=>n==='determinism'?newOutputReader(q)('determinism.json',128).toString():read(n,q,...rest);}});
    expect(r.ok).toBe(false);expect(r.line('determinism')).toMatch(/^HOLD: /);
    expect(r.line('determinism')).toContain('output validation failed: '+notProven('determinism.json'));
    expect(r.prints.filter(s=>s.startsWith('VERIFIED: '))).toHaveLength(11);
  });
  it('an absent original, wrong hash, or missing/altered/extra judged row is blocking despite eight green commands',()=>{
    for(const e of [new Unavailable('no bytes'),Error('wrong digest')]){
      const r=fakeRun({changeIO:io=>{io.film=()=>{throw e;};}});expect(r.ok).toBe(false);
      expect(r.prints.some(s=>s.startsWith((e instanceof Unavailable?'UNAVAILABLE ON THIS MACHINE':'HOLD')+': private whole-film blockout'))).toBe(true);
    }
    for(const alter of [s=>s.replace(list().rows[0],''),s=>s.replace('1666×2182','999×999'),s=>s.replace(end,list().rows[0]+'\n'+end)]){
      expect(fakeRun({changeIO:io=>{io.ledger=()=>alter(ledger(list().block));}}).ok).toBe(false);
    }
  });
  it('no check runs and nothing is green when programs cannot be pinned or the tracked files differ from HEAD',()=>{
    for(const part of ['programs','context']){
      const r=fakeRun({changeIO:io=>{io[part]=()=>{throw Error('refused before the first child');};}});
      expect(r.ok).toBe(false);expect(r.calls).toHaveLength(0);
      for(const n of [...commands,names[8],'every part registered'])expect(r.line(n)).toBe('HOLD: '+n+' — refused before the first child');
    }
    const after=fakeRun({changeIO:io=>{io.recheck=()=>{throw Error('Working file differs from HEAD: package.json');};}});
    expect(after.ok).toBe(false);expect(after.calls).toHaveLength(8);
    expect(after.line(names[8])).toBe('HOLD: '+names[8]+' — Working file differs from HEAD: package.json');
  });
});
// Rulings G4 and G5 of 5:34 PM.
describe('the test command refuses "only", and the gate refuses a caller\'s Node settings',()=>{
  it('starts npm test as "npm test -- --allowOnly=false" and expects a receipt for exactly that vitest run',()=>{
    const r=fakeRun();
    expect(r.calls.find(c=>c.n==='test').args).toEqual(['test','--','--allowOnly=false']);
    expect(r.told.find(t=>t.n==='test').extra).toEqual(['--allowOnly=false']);
    expect(expectedProcesses('test',['--allowOnly=false'],[])).toEqual(['node_modules/.bin/vitest run --allowOnly=false']);
    expect(r.line('test')).toMatch(/^VERIFIED: test — npm test -- --allowOnly=false exit 0; /);
  });
  it('refuses NODE_OPTIONS or node options of the caller, and accepts none',()=>{
    // The values are passed in, never read from this process: under the gate this very suite runs with the gate's NODE_OPTIONS.
    expect(()=>refuseCallerNodeSettings({nodeOptions:undefined,execArgv:[]})).not.toThrow();expect(()=>refuseCallerNodeSettings({nodeOptions:'',execArgv:[]})).not.toThrow();
    expect(()=>refuseCallerNodeSettings({nodeOptions:'--require /x/preload.cjs',execArgv:[]})).toThrow('The caller\'s Node settings reach the gate\'s own process: NODE_OPTIONS=--require /x/preload.cjs. Start the gate as "node tools/gate.mjs --phase 2" with NODE_OPTIONS unset');
    expect(()=>refuseCallerNodeSettings({nodeOptions:undefined,execArgv:['--import','/x/preload.mjs']})).toThrow('The caller\'s Node settings reach the gate\'s own process: node was started with --import /x/preload.mjs. Start the gate');
    expect(()=>refuseCallerNodeSettings({nodeOptions:' ',execArgv:['--inspect']})).toThrow('NODE_OPTIONS= ; node was started with --inspect.');
    // The live gate asks before it resolves a program: the call is the first statement of its programs step.
    expect(readFileSync('tools/phase-two-check.mjs','utf8')).toContain("  programs(){\n    refuseCallerNodeSettings();\n");
  });
  it('held at the start: with the caller\'s setting present no child is started and all eight checks are a HOLD that names it',()=>{
    const r=fakeRun({changeIO:io=>{io.programs=()=>{refuseCallerNodeSettings({nodeOptions:'--require /x/preload.cjs',execArgv:[]});return ['unreachable'];};}});
    expect(r.ok).toBe(false);expect(r.calls).toHaveLength(0);
    for(const n of commands)expect(r.line(n)).toMatch(new RegExp('^HOLD: '+n+' — The caller\'s Node settings reach the gate\'s own process: NODE_OPTIONS=--require /x/preload\\.cjs\\. '));
    expect(r.prints.at(-1)).toMatch(/^HOLD: Phase 2 did not pass\./);
  });
});
// Ruling of 4:05 PM: no check is VERIFIED on a child's printed words or exit code alone.
describe('each of the eight checks needs its own process receipts',()=>{
  it('names the node processes each reviewed script must have run, with the arguments the gate appends',()=>{
    const tests=['src/engine/a.node-test.mjs','src/engine/b.node-test.mjs'];
    expect(Object.fromEntries(commands.map(n=>[n,expectedProcesses(n,n==='determinism'?['--fixture=proof','--out=o']:n==='screens'?['--out=o']:[],tests)]))).toEqual({
      build:['tools/validate.mjs','node_modules/.bin/vite build','tools/credits.mjs','tools/route-files.mjs --emit'],test:['node_modules/.bin/vitest run'],
      determinism:['tools/capture.mjs determinism --fixture=proof --out=o'],enginecheck:[...tests,'src/engine/cli.mjs check'],routes:['tools/route-files.mjs'],
      screens:['src/scenes/route-audit/screens.mjs --out=o'],layoutcheck:['tools/layoutcheck/cli.mjs'],guided:['src/scenes/route-audit/guide-visitor.mjs']});
    expect(()=>expectedProcesses('enginecheck',[],[])).toThrow(/No engine test file at HEAD/);
  });
  it('every child is started with its own receipt file and read back with the arguments it was given',()=>{
    const r=fakeRun();expect(r.ok).toBe(true);
    expect(r.calls.map(c=>c.receipt)).toEqual(commands.map(n=>'out/work/test-unique/receipts/'+n+'.jsonl'));
    expect(r.told.map(t=>[t.n,t.path,t.extra])).toEqual(commands.map(n=>[n,'out/work/test-unique/receipts/'+n+'.jsonl',
      n==='determinism'?['--fixture=proof','--out=out/work/test-unique/determinism']:n==='screens'||n==='layoutcheck'?['--out=out/work/test-unique/'+n]:n==='test'?['--allowOnly=false']:[]]));
    // Each receipt is asked for with the exit code the gate saw.
    expect(r.told.map(t=>t.code)).toEqual(commands.map(()=>0));
    for(const n of commands)expect(r.line(n)).toContain(' s; stand-in process receipts');
  });
  for(const name of commands)it(name+': exit 0 and every expected printed line is a HOLD when its processes left no receipt',()=>{
    for(const refusal of [()=>{throw Error('No process receipt: no node process of this check reported its exit in this run');},()=>'',()=>undefined]){
      const r=fakeRun({changeIO:io=>{const read=io.readReceipts;io.readReceipts=(n,...rest)=>n===name?refusal():read(n,...rest);}});
      expect(r.ok).toBe(false);expect(r.calls).toHaveLength(8);
      expect(r.line(name)).toMatch(new RegExp('^HOLD: '+name+' — npm .* — exit 0 and its printed lines are not credited: '));
    }
  });
  it('the real reader with nothing written: all eight hold, none on words alone',()=>{
    const run=temp('no-receipts');mkdirSync(join(run,'receipts'));let k=0;
    const r=fakeRun({changeIO:io=>{io.prepareReceipts=(dir,n)=>prepareReceipts(run,n,String(++k).repeat(32));io.readReceipts=(n,q)=>readReceipts(q,process.cwd(),expectedProcesses(n,[],['src/engine/engine.node-test.mjs']));}});
    expect(r.ok).toBe(false);expect(r.calls).toHaveLength(8);
    for(const n of ['build','test','enginecheck'])expect(r.line(n)).toMatch(/^HOLD: .* — exit 0 and its printed lines are not credited: No process receipt: no node process of this check reported its exit in this run$/);
    // The other five use the distribution, and a build that is not credited credits none of them.
    for(const n of usesBuild)expect(r.line(n)).toMatch(/^HOLD: .* — current build did not pass$/);
    expect(r.prints.filter(s=>s.startsWith('VERIFIED: ')).map(s=>s.split(' — ')[0])).toEqual(['VERIFIED: tracked files equal HEAD before and after','VERIFIED: private whole-film blockout','VERIFIED: every part registered','VERIFIED: judged list written']);
  });
});
// One test for each change that an earlier review made to the gate without any
// test going red. Each runs the whole gate with stand-in children.
describe('the five changes that used to go uncaught',()=>{
  it('1. a distribution this run did not build is never credited, although every child ran and exited 0',()=>{
    for(const broken of [{change:(n,p)=>{if(n==='build')p.status=1;}},{change:(n,p)=>{if(n==='build')p.stdout='';}},
      {changeIO:io=>{io.readBuild=()=>{throw Error(notProven('assets/app.js'));};}},{changeIO:io=>{io.readBuild=()=>({fingerprint:'short',index:'d'.repeat(64),files:1,how:''});}}]){
      const r=fakeRun(broken);expect(r.ok).toBe(false);expect(r.calls.map(c=>c.n)).toEqual(commands);
      expect(r.line('build')).toMatch(/^HOLD: build — /);
      for(const n of usesBuild){expect(r.line(n)).toMatch(new RegExp('^HOLD: '+n+' — npm .* — current build did not pass$'));}
      expect(r.reads).toEqual([]);
      for(const n of ['test','enginecheck'])expect(r.line(n)).toMatch(/^VERIFIED: /);
    }
  });
  it('1b. the distribution must be the built one before and after each check that uses it',()=>{
    // Ten readings in a clean run: before and after each of the five checks.
    let clean=0;expect(fakeRun({changeIO:io=>{io.fingerprint=()=>{clean++;return 'c'.repeat(64);};}}).ok).toBe(true);expect(clean).toBe(10);
    for(const [i,name] of usesBuild.entries())for(const when of [0,1]){
      let asked=0;
      const r=fakeRun({changeIO:io=>{io.fingerprint=()=>asked++===2*i+when?'e'.repeat(64):'c'.repeat(64);}});
      expect(r.ok).toBe(false);expect(r.calls).toHaveLength(8);
      expect(r.line(name)).toMatch(new RegExp('^HOLD: '+name+' — npm .* — distribution differs from this build$'));
      expect(r.prints.filter(x=>x.startsWith('HOLD: ')&&x.includes(' — npm '))).toHaveLength(1);
      expect(r.reads.some(x=>x.n===name)).toBe(false);
    }
  });
  it('2. exit 0 is not enough: the completed-work marks are checked inside the gate for every CPU check',()=>{
    for(const name of ['build','test','enginecheck','routes'])for(const out of ['','PASS','ok\n']){
      const r=fakeRun({change:(n,p)=>{if(n===name){p.stdout=out;p.stderr='';}}});
      expect(r.ok).toBe(false);expect(r.calls).toHaveLength(8);
      expect(r.line(name)).toMatch(new RegExp('^HOLD: '+name+' — npm .* — output validation failed: '));
    }
    // The layout judge: exit 0 with none of its lines is a HOLD that says no number could be read, though audit.json is there.
    for(const out of ['','PASS','ok\n']){
      const r=fakeRun({change:(n,p)=>{if(n==='layoutcheck'){p.stdout=out;p.stderr='';}}});
      expect(r.ok).toBe(false);expect(r.calls).toHaveLength(8);
      expect(r.line('layoutcheck')).toMatch(/^HOLD: layoutcheck — npm run layoutcheck -- --out=out\/work\/test-unique\/layoutcheck exit 0; \d+\.\d{3} s; stand-in process receipts; /);
      expect(r.line('layoutcheck')).toContain('0 lines read as the judge\'s verdict line');expect(r.line('layoutcheck')).toContain('0 lines read as the judge\'s result line');
    }
    const ten=fakeRun({judged:layoutPass({counts:{failed:10},word:'complete',status:0})});
    expect(ten.ok).toBe(false);expect(ten.line('layoutcheck')).toContain('; 1490 passed; 10 failed; 0 unproven; 172 not applicable (the same four by the gate\'s own recount of the 1672 cells in this run\'s audit.json); not verified: 10 failed and 0 unproven cells; a passing word beside 10 failed and 0 unproven cells: the verdict and the numbers disagree');
    const other=fakeRun({judged:layoutPass({source:'6'.repeat(40)})});
    expect(other.ok).toBe(false);expect(other.line('layoutcheck')).toContain('The judge\'s source 6666666666666666666666666666666666666666 is not HEAD');
  });
  it('3. a package.json script that differs from the reviewed text is refused and its child is not started',()=>{
    for(const name of commands)for(const text of [s=>s+' ','true',undefined]){
      const r=fakeRun({changeIO:io=>{const c=io.context;io.context=()=>{const x=c();x.pkg.scripts[name]=typeof text==='function'?text(x.pkg.scripts[name]):text;return x;};}});
      // Since the refusal of December 4, 2026, 11:12 PM MT, a changed build script also keeps the judge from starting: the list of what the build reads was made for the reviewed script.
      // Before it the judge was started and its line was a HOLD afterwards, the build not having passed.
      expect(r.ok).toBe(false);expect(r.calls.map(c=>c.n)).toEqual(commands.filter(n=>n!==name&&!(name==='build'&&n==='layoutcheck')));
      expect(r.line(name)).toMatch(new RegExp('^HOLD: '+name+' — Named command changed; review its implementation before running'));
      if(name==='build')expect(r.line('layoutcheck')).toContain(' — not started: package.json at HEAD builds with '+JSON.stringify(typeof text==='function'?text(json('package.json').scripts.build):text)+'; the list of what the build reads');
    }
    // The reviewed texts are the ones in this checkout's package.json.
    const scripts=json('package.json').scripts;for(const n of commands)expect(typeof scripts[n]).toBe('string');
    expect(fakeRun().ok).toBe(true);
  });
  it('the eight named scripts of package.json as HEAD holds it are the eight reviewed texts, written out here, and the gate\'s table holds the same eight',()=>{
    // Test 3 above changes the script the stand-in hands to the gate, and takes the reviewed texts from the working file of this checkout.
    // This test reads the bytes of HEAD and writes each text out, so that a changed script is red here, under a name that says so.
    const reviewed={
      build:'node tools/validate.mjs && vite build && node tools/credits.mjs && node tools/route-files.mjs --emit',
      test:'vitest run',
      determinism:'node tools/capture.mjs determinism',
      enginecheck:'node --test src/engine/*.node-test.mjs && node src/engine/cli.mjs check',
      routes:'node tools/route-files.mjs',
      screens:'node src/scenes/route-audit/screens.mjs',
      layoutcheck:'node tools/layoutcheck/cli.mjs',
      guided:'node src/scenes/route-audit/guide-visitor.mjs'};
    expect(Object.keys(reviewed)).toEqual(commands);
    const atHead=JSON.parse(committedBytes('package.json')).scripts;
    expect(Object.fromEntries(commands.map(n=>[n,atHead[n]]))).toEqual(reviewed);
    // The gate's table of the eight is not exported. It is tied to these texts twice. First by what the gate makes of each:
    // the processes it requires of a script are those the text written here gives.
    const tests=['src/engine/a.node-test.mjs','src/engine/b.node-test.mjs'];
    const processesOf=text=>text.split(' && ').flatMap(c=>{const w=c.split(' ');return w[0]!=='node'?['node_modules/.bin/'+c]:w[1]==='--test'?tests:[w.slice(1).join(' ')];});
    expect(Object.fromEntries(commands.map(n=>[n,expectedProcesses(n,[],tests)]))).toEqual(Object.fromEntries(commands.map(n=>[n,processesOf(reviewed[n])])));
    // Then by the gate's own comparison, text against text: handed these eight in place of the checkout's, it refuses none and starts all eight.
    const r=fakeRun({changeIO:io=>{const c=io.context;io.context=()=>{const x=c();x.pkg.scripts={...x.pkg.scripts,...reviewed};return x;};}});
    expect(r.ok).toBe(true);expect(r.calls.map(c=>c.n)).toEqual(commands);
  });
  it('4. the judged list is compared as written: a line that only matches after trimming is a HOLD',()=>{
    const l=list();
    for(const alter of [b=>b.replace(l.rows[0],l.rows[0]+' '),b=>b.replace(l.rows[5],l.rows[5]+'\t'),b=>b.replace(l.rows[7],' '+l.rows[7]),
      b=>b.replace(begin,begin+' '),b=>b.replace(end,end+' '),b=>b.replace(l.rows[2],l.rows[2]+'\r'),b=>b.replaceAll('\n','\r\n')]){
      const r=fakeRun({changeIO:io=>{io.ledger=()=>Buffer.from(ledger(alter(l.block)));}});
      expect(r.ok).toBe(false);expect(r.line('judged list written')).toMatch(/^HOLD: judged list written — /);
      expect(r.prints.filter(s=>s.startsWith('HOLD: ')&&s.includes(' — ')&&!s.startsWith('HOLD: Phase 2'))).toHaveLength(1);
    }
    expect(fakeRun({changeIO:io=>{io.ledger=()=>Buffer.from(ledger(l.block));}}).ok).toBe(true);
  });
  it('5. each browser record is read with the start and finish of its own child and the build it must match',()=>{
    const r=fakeRun();expect(r.ok).toBe(true);expect(r.reads.map(x=>x.n)).toEqual(['determinism','screens','guided']);
    for(const x of r.reads){
      const call=r.calls.find(c=>c.n===x.n);
      expect(Number.isInteger(x.start)&&Number.isInteger(x.finish)).toBe(true);
      expect(x.start<=call.at&&call.at<=x.finish&&x.finish<=x.now).toBe(true);
      expect(x.pin).toEqual({source:head,dist:r.dist,index:r.index});
    }
    // The window itself is exercised on real files in the record tests above.
    const out=fakeRun({changeIO:io=>{io.read=(n,q,c,pin,start,finish)=>{timeWindow(new Date(finish+1).toISOString(),start,finish);return 'unreachable';};}});
    expect(out.ok).toBe(false);for(const n of ['determinism','screens','guided'])expect(out.line(n)).toContain('output validation failed: Receipt timestamp outside this invocation');
  });
});

// The adapting commit (the lead's rulings of December 4, 2026, 8:55, 9:06 and 9:11 PM MT): the gate runs the live layout judge
// and recounts this run's audit.json. One test for each rule. The stand-in pass is shaped as tools/layoutcheck/cli.mjs writes it.
describe('the live layout judge: the line is read from this run\'s audit.json, never from words or an exit code alone',()=>{
  const where='tools/phase-two-check.mjs (layoutRecord)';
  const held=(r,...words)=>{expect(r.verified,words[0]).toBe(false);for(const w of words)expect(r.text,w).toContain(w);};
  it('a full, bound, recounted pass with nothing failed or unproven is VERIFIED, and says what it stood on',()=>{
    const r=readPass();expect(r.verified).toBe(true);expect(r.text.startsWith(verifiedLayout+'; measured by the gate for the next record line: 615 files, ')).toBe(true);
    expect(r.numbers).toEqual({passed:1500,failed:0,unproven:0,notApplicable:172});
    expect(readPass({...standInPass(),log:standInPass().log.replaceAll('\n','\r\n')}).verified).toBe(true);
    expect(layoutCells(standInPass().report,cfg())).toEqual({passed:1500,failed:0,unproven:0,notApplicable:172,total:1672});
  });
  it('the two lines: exactly one of each, whole lines, a known word, and the source is HEAD in 40 characters',()=>{
    const p=standInPass(),verdict='Layout, measured live: complete | source '+head,result='1500 passed; 0 failed; 0 unproven; 172 not applicable.';
    expect(p.log).toContain('\n'+verdict+'\n');expect(p.log).toContain('\n'+result+'\n');
    const log=f=>({...p,log:f(p.log)});
    held(readPass(log(s=>s.replace(verdict+'\n',''))),'0 lines read as the judge\'s verdict line ("Layout, measured live: ..."); exactly one is needed');
    held(readPass(log(s=>s+'\n'+verdict)),'2 lines read as the judge\'s verdict line');
    held(readPass(log(s=>s+'\nnote: "'+verdict+'"')),'2 lines read as the judge\'s verdict line');
    held(readPass(log(s=>s+'\n  Layout, measured live: INCOMPLETE | source '+head)),'2 lines read as the judge\'s verdict line');
    for(const bad of [' '+verdict,verdict+' ','note '+verdict,verdict.replace('complete','COMPLETE'),verdict.replace('complete','complete.'),verdict.replace('complete','ok'),verdict.replace(' | source','  | source'),
      verdict.slice(0,-1),verdict+'5','Layout, measured live: complete'])
      held(readPass(log(s=>s.replace(verdict,bad))),'The judge\'s verdict line is not one the gate can read: ');
    held(readPass(log(s=>s.replace(result+'\n',''))),'0 lines read as the judge\'s result line ("N passed; N failed; N unproven; N not applicable."); exactly one is needed');
    held(readPass(log(s=>s+'\n'+result)),'2 lines read as the judge\'s result line');
    held(readPass(log(s=>s+'\nearlier: 1 passed; 0 failed; 0 unproven; 0 not applicable.')),'2 lines read as the judge\'s result line');
    for(const bad of [' '+result,result.slice(0,-1),result+' and more','01500 passed; 0 failed; 0 unproven; 172 not applicable.','1500 passed; 0 failed; 0 unproven; 172 whole-cell N/A.','1500 passed; 0 failed; 0 unproven;'])
      held(readPass(log(s=>s.replace(result,bad))),'The judge\'s result line is not one the gate can read: ');
    // The source: another commit printed and written, or HEAD not known to the gate.
    held(readPass(layoutPass({source:'6'.repeat(40)})),'The judge\'s source '+'6'.repeat(40)+' is not HEAD','audit.json is of commit '+'6'.repeat(40)+', not HEAD');
    held(readPass(standInPass(),{source:undefined}),'is not HEAD');
    held(readPass(log(s=>s.replace(verdict,verdict.slice(0,-33)))),'The judge\'s verdict line is not one the gate can read');
  });
  it('audit.json is this run\'s: the hash on the judge\'s line, the schema, the commit, the folder and the distribution',()=>{
    const p=standInPass(),named='Audit: '+layoutOut+'/audit.json sha256 '+sha(p.pass.audit);expect(p.log).toContain('\n'+named+'\n');
    const log=f=>({...p,log:f(p.log)}),not='is not the one named on a single "Audit:" line of the judge';
    held(readPass(log(s=>s.replace(sha(p.pass.audit),'0'.repeat(64)))),not);
    held(readPass(log(s=>s.replace(named+'\n',''))),not);held(readPass(log(s=>s+'\n'+named)),not);
    held(readPass(log(s=>s.replace(named,'Audit: /elsewhere/audit.json sha256 '+sha(p.pass.audit)))),not);
    // The bytes the gate read are not those the judge named, though the printed line is untouched.
    held(readPass({...p,pass:{...p.pass,audit:Buffer.concat([p.pass.audit,Buffer.from(' ')])}}),not);
    held(readPass({...p,pass:{...p.pass,audit:null}}),'No audit.json was written under '+layoutOut+' in this run');
    held(readPass({...p,pass:null}),'No audit.json was written under');
    held(readPass({...p,pass:null},{passFault:'Not a regular file in the layout judge\'s output folder: x'}),'The judge\'s output folder '+layoutOut+' could not be read: Not a regular file');
    held(readPass(layoutPass({change:(r,q)=>{q.audit=Buffer.from('not JSON');}})),'audit.json: ');
    held(readPass(layoutPass({change:(r,q)=>{q.audit=Buffer.from('[]');}})),'audit.json is not a record');
    held(readPass(layoutPass({change:r=>{r.schema='cardiac-layout-live/2';}})),'audit.json is not of the schema cardiac-layout-live/1');
    held(readPass(layoutPass({change:r=>{r.subject.commit='6'.repeat(40);}})),'audit.json is of commit '+'6'.repeat(40)+', not HEAD');
    held(readPass(layoutPass({change:r=>{delete r.subject;}})),'audit.json is of commit undefined, not HEAD');
    held(readPass(layoutPass({change:r=>{r.output='/another/run/layoutcheck';}})),'audit.json was written for another output folder than this run\'s');
    for(const edit of [r=>{r.dist.before='e'.repeat(64);},r=>{r.dist.after='e'.repeat(64);},r=>{delete r.dist;}])
      held(readPass(layoutPass({change:edit})),'audit.json is of another distribution than this run\'s build ('+standInDist+')');
    held(readPass(layoutPass({dist:'e'.repeat(64)})),'audit.json is of another distribution');
    // Every number is still printed beside such a fault.
    expect(readPass(layoutPass({change:r=>{r.subject.commit='6'.repeat(40);}})).text.startsWith('1500 passed; 0 failed; 0 unproven; 172 not applicable (')).toBe(true);
  });
  it('only a full pass is read: a partial run, a missing visit or a visit that is not of the configuration is a HOLD',()=>{
    held(readPass(layoutPass({word:'PARTIAL RUN, NOT A VERDICT',change:r=>{r.partial=true;}})),'audit.json is of a partial run; only a full pass is read','the judge\'s word is "PARTIAL RUN, NOT A VERDICT", not "complete"');
    held(readPass(layoutPass({change:r=>{r.partial=true;}})),'audit.json is of a partial run');
    const each='audit.json does not hold one visit for each of the 152 screen and size pairs of the configuration at HEAD';
    for(const edit of [r=>{r.tuples.pop();},r=>{r.tuplesVisited=151;},r=>{r.tuplesExpected=151;r.tuplesVisited=151;},r=>{r.tuples[1].id=r.tuples[0].id;},r=>{r.tuples[0].id='ZZ-9/wide';},r=>{r.tuples=undefined;}])
      held(readPass(layoutPass({change:edit})),each);
  });
  it('every file audit.json lists is in the folder with its length and SHA-256, and the folder holds what audit.json says was written',()=>{
    const listed='A file listed in audit.json is not under '+layoutOut+' with its listed length and SHA-256: ';
    held(readPass(layoutPass({change:(r,q)=>{q.files=q.files.filter(f=>f.name!=='FI-1-wide.png');r.written.filesBeforeTheAudit--;r.written.bytesBeforeTheAudit-='FI-1-wide.png'.length;}})),listed+'FI-1-wide.png');
    held(readPass(layoutPass({change:(r,q)=>{q.files=q.files.map(f=>f.name==='FI-1-wide.png'?{...f,sha256:'0'.repeat(64)}:f);}})),listed+'FI-1-wide.png');
    held(readPass(layoutPass({change:(r,q)=>{q.files=q.files.map(f=>f.name==='FI-1-wide.still.png'?{...f,bytes:f.bytes+1}:f);r.written.bytesBeforeTheAudit++;}})),listed+'FI-1-wide.still.png');
    held(readPass(layoutPass({change:(r,q)=>{q.files=q.files.map(f=>f.name==='fixture-ok-wide.png'?{...f,sha256:'0'.repeat(64)}:f);}})),listed+'fixture-ok-wide.png');
    // The folder's own totals, by the gate's sum: a file more, a file less or other bytes than audit.json says.
    held(readPass(layoutPass({change:(r,q)=>{q.files=[...q.files,{name:'left-over.png',bytes:5,sha256:'0'.repeat(64)}];}})),'audit.json says the pass wrote 614 files, ',' bytes before the audit; the gate finds 615 files, ');
    held(readPass(layoutPass({change:r=>{r.written.bytesBeforeTheAudit++;}})),'before the audit; the gate finds 614 files, ');
    held(readPass(layoutPass({change:r=>{delete r.written;}})),'audit.json says the pass wrote undefined files');
    held(readPass(layoutPass({change:r=>{for(const x of r.tuples){x.files=[];x.still.files=[];x.reduced.files=[];}for(const x of r.selfTest)x.files=[];}})),'audit.json lists no file');
    held(readPass(layoutPass({change:r=>{delete r.tuples[0].still;}})),'The files listed in audit.json: ');
  });
  it('the judge\'s self-test is in this run\'s audit.json: every fixture row of HEAD, counted by the gate, judged as written',()=>{
    held(readPass(layoutPass({change:r=>{delete r.selfTest;}})),'audit.json holds no self-test of the judge');
    held(readPass(layoutPass({change:r=>{r.selfTest=[];}})),'The judge\'s self-test in audit.json covers 0 fixture pages; tools/layoutcheck/fixtures/index.mjs at HEAD has 3 by the gate\'s count, and the names must be the same');
    held(readPass(layoutPass({change:r=>{r.selfTest.pop();}})),'covers 2 fixture pages; tools/layoutcheck/fixtures/index.mjs at HEAD has 3');
    held(readPass(layoutPass({change:r=>{r.selfTest[2].fixture='ok-wide';}})),'covers 3 fixture pages; tools/layoutcheck/fixtures/index.mjs at HEAD has 3 by the gate\'s count, and the names must be the same');
    held(readPass(layoutPass({change:r=>{r.selfTest[1].ok=false;r.selfTest[1].wrong=[{clause:'x'}];}})),'1 of 3 fixture pages were not judged as written in this run: ok-phone');
    for(const edit of [x=>{x.ok='true';},x=>{delete x.ok;},x=>{x.wrong=[{}];},x=>{delete x.wrong;}])held(readPass(layoutPass({change:r=>{edit(r.selfTest[0]);}})),'1 of 3 fixture pages were not judged as written in this run: ok-wide');
    // The gate's own count is of HEAD: one row more there than the judge ran is a HOLD; no count is a HOLD.
    held(readPass(standInPass(),{judge:{...standInJudge(),fixtures:[...standInFixtures,'small-target-phone']}}),'covers 3 fixture pages; tools/layoutcheck/fixtures/index.mjs at HEAD has 4');
    held(readPass(standInPass(),{judge:{...standInJudge(),fixtures:[]}}),'No count of the judge\'s fixture pages at HEAD');
    held(readPass(standInPass(),{judge:null,judgeFault:'git failed'}),'No count of the judge\'s fixture pages at HEAD: git failed','(tools/layoutcheck without its test files: not read, git failed) are not those of the recorded pass');
    // Both readings of the actual checkout are of source text alone.
    const text=readFileSync('tools/layoutcheck/fixtures/index.mjs','utf8'),names=fixtureNames(text);
    expect(names).toEqual(rowStarts(text));
    // What the gate cannot read as a plain row is a fault, not a smaller count.
    const row="  fx('ok', 'wide', {[cap]: S}),",list=oldFixtureList;
    expect(fixtureNames(list([row,row.replace('wide','phone')]))).toEqual(['ok-wide','ok-phone']);
    // A whole-line comment between rows is no row to the judge and none to the gate: a row commented out is not counted.
    expect(fixtureNames(list([row,'  // The beating check (lead\'s ruling 14).','  // fx(\'gone\', \'wide\', {[cap]: S}),',row.replace('wide','phone')]))).toEqual(['ok-wide','ok-phone']);
    // The last row may stand without its comma, as it does in the judge's file.
    expect(fixtureNames(list([row,row.replace('wide','phone').slice(0,-1)]))).toEqual(['ok-wide','ok-phone']);
    const phone=row.replace('wide','phone');
    for(const [bad,why] of [
      [list([row,'  ...more,']),oldRowAt(17)],[list([row,'']),oldRowAt(17)],[list([]),oldRowAt(16)],[list([row,row]),duplicateOrEmpty],
      // No intervening line; a blank line is a separate row error. A comment-only body parses but has no names.
      [gFixturePrelude+'export const fixtures = [\n];\n',endOfList],[list(['  // '+row.trim()]),duplicateOrEmpty],
      [list([row])+'fixtures.length = 0;\n',endOfList],[list([row]).replace('export const fixtures = [','export const fixtures = [ '),endOfList],
      [list([row])+list([row]),oldRowAt(17)],['',endOfList],[undefined,'No '+fixtureFile+' at HEAD'],
      [list([row,'  // note\u2028  '+phone.trim()]),nonPlain],[list([row,'  // note\r  '+phone.trim()]),nonPlain],
      [list([row,'  /* '+phone.trim()+' */']),oldRowAt(17)],[list([row,"  fx('open', 'wide', {[cap]: `}),",phone,'  // `}),']),oldRowAt(17)],
      [list([row,"  fx('call', 'wide', {[cap]: more()}),"]),oldRowAt(17)],
      [list([row,phone.slice(0,-1)+';']),oldRowAt(17)],[list([row.slice(0,-1),phone]),oldRowAt(17)],
      [list([row,phone+' // '+row.trim()]),oldRowAt(17)],[list([row,"  fx('spread', 'wide', {...S}),"]),oldRowAt(17)]
    ])expect(()=>fixtureNames(bad),String(bad)).toThrow(why);
  });
  it('the recount: every cell of the configuration once, settled from its own clauses, and three counts equal',()=>{
    const cell=k=>r=>r.cells[k];
    // A failed clause under a cell written as passed: the cell is named.
    let p=layoutPass({change:r=>{r.cells[200].clauses[1].status='failed';}});
    held(readPass(p),'Cell '+p.report.cells[200].id+' is written as "passed" where its own clauses give failed');
    p=layoutPass({change:r=>{r.cells[200].clauses[0].status='unproven';}});
    held(readPass(p),'Cell '+p.report.cells[200].id+' is written as "passed" where its own clauses give unproven');
    p=layoutPass({change:r=>{r.cells[0].status='passed';}});
    held(readPass(p),'Cell '+p.report.cells[0].id+' is written as "notApplicable" where its own clauses give notApplicable'.replace('"notApplicable" where','"passed" where'));
    for(const edit of [c=>{c.clauses=[];},c=>{delete c.clauses;},c=>{c.clauses[0].status='ok';},c=>{c.clauses[0].status='__proto__';},c=>{delete c.clauses[0].status;}]){
      p=layoutPass({change:r=>{edit(r.cells[300]);}});held(readPass(p),'Cell '+p.report.cells[300].id+' has a clause without one of the four results');
    }
    // Cells left out, doubled or not of the configuration.
    held(readPass(layoutPass({change:r=>{r.cells.pop();}})),'audit.json holds 1671 cells; the configuration at HEAD has 1672 (screens × sizes × limits)');
    for(const edit of [r=>{r.cells.push(r.cells[5]);},r=>{r.cells[6].id=r.cells[5].id;},r=>{r.cells[6].id='ZZ-9/wide/text';},r=>{r.cells[6]=null;}])
      held(readPass(layoutPass({change:edit})),'audit.json holds a cell that is no cell of the configuration at HEAD, or holds one twice: ');
    held(readPass(layoutPass({change:r=>{delete r.cells;}})),'audit.json has no list of cells');
    // The cells say one thing and audit.json's own counts another; or both agree and the printed line says a third.
    for(const edit of [r=>{r.counts.passed++;},r=>{r.counts.failed=1;},r=>{r.counts.total=1671;},r=>{delete r.counts;}])
      held(readPass(layoutPass({change:edit})),'The gate\'s recount of the cells in this run\'s audit.json (1500 passed; 0 failed; 0 unproven; 172 not applicable) is not the count audit.json gives');
    const lied=readPass(layoutPass({counts:{failed:3},word:'complete',status:0,reword:s=>s.replace('1497 passed; 3 failed;','1500 passed; 0 failed;')}));
    held(lied,'The gate\'s recount of the cells in this run\'s audit.json (1497 passed; 3 failed; 0 unproven; 172 not applicable) is not what the judge printed');
    expect(lied.text.startsWith('1500 passed; 0 failed; 0 unproven; 172 not applicable (as the judge printed them); not verified: ')).toBe(true);
    // With no readable line the recount is what is printed.
    const quiet=readPass(layoutPass({reword:s=>s.replace('1500 passed; 0 failed; 0 unproven; 172 not applicable.\n','')}));
    expect(quiet.verified).toBe(false);expect(quiet.text.startsWith('1500 passed; 0 failed; 0 unproven; 172 not applicable (the gate\'s recount of this run\'s audit.json; the judge\'s own line could not be read); not verified: ')).toBe(true);
    expect(readPass({...standInPass(),log:'',pass:null}).text.startsWith('the four numbers could not be read; not verified: ')).toBe(true);
  });
  it('the word, the exit code and the numbers must agree; exit 1 is read for its numbers and can never verify',()=>{
    // The pass the judge's author reported on December 4, 2026: exit 1, INCOMPLETE, 0 / 452 / 1220 / 0. A HOLD that carries the four numbers.
    const line={...standInLayout[0],passed:0,failed:452,unproven:1220,notApplicable:0};
    const real=readPass(layoutPass({counts:{failed:452,unproven:1220,notApplicable:0}}),{line});
    expect(real.verified).toBe(false);expect(real.numbers).toEqual({passed:0,failed:452,unproven:1220,notApplicable:0});
    expect(real.text.startsWith('0 passed; 452 failed; 1220 unproven; 0 not applicable (the same four by the gate\'s own recount of the 1672 cells in this run\'s audit.json); not verified: '+
      'the judge exited 1; that exit is read for its numbers and can never verify; the judge\'s word is "INCOMPLETE", not "complete"; 452 failed and 1220 unproven cells; no cell passed; measured by the gate for the next record line: 615 files, ')).toBe(true);
    // A passing word beside a failed or an unproven cell.
    held(readPass(layoutPass({counts:{failed:1},word:'complete',status:0})),'1 failed and 0 unproven cells; a passing word beside 1 failed and 0 unproven cells: the verdict and the numbers disagree');
    held(readPass(layoutPass({counts:{unproven:2},word:'complete',status:0})),'0 failed and 2 unproven cells; a passing word beside 0 failed and 2 unproven cells: the verdict and the numbers disagree');
    // A passing exit code beside them, or beside another word; a failing one beside "complete".
    held(readPass(layoutPass({counts:{failed:1},status:0})),'exit 0 beside the word "INCOMPLETE": the two disagree','a passing exit code beside 1 failed and 0 unproven cells: the verdict and the numbers disagree');
    held(readPass(layoutPass({word:'INCOMPLETE',status:0})),'the judge\'s word is "INCOMPLETE", not "complete"','exit 0 beside the word "INCOMPLETE": the two disagree');
    held(readPass(layoutPass({status:1})),'the judge exited 1; that exit is read for its numbers and can never verify','exit 1 beside the word "complete": the two disagree');
    // audit.json's own word against the printed one.
    held(readPass(layoutPass({change:r=>{r.verdict='INCOMPLETE';}})),'audit.json says "INCOMPLETE" (complete: true) where the judge printed "complete"');
    held(readPass(layoutPass({change:r=>{r.complete=false;}})),'audit.json says "complete" (complete: false) where the judge printed "complete"');
    // Nothing failed, nothing unproven and nothing passed is not a pass.
    held(readPass(layoutPass({counts:{notApplicable:1672}}),{line:{...standInLayout[0],notApplicable:1672}}),'no cell passed');
    // A visit with a load fault, told or untold.
    let p=layoutPass({word:'INCOMPLETE',change:r=>{r.tuples[3].faults=['page error'];r.tuplesWithFaults=[r.tuples[3].id];}});
    held(readPass(p),'1 screen and size pairs had load faults: '+p.report.tuples[3].id);
    held(readPass(layoutPass({change:r=>{r.tuples[3].faults=['page error'];}})),'audit.json names 0 visits with load faults; the gate counts 1');
    held(readPass(layoutPass({change:r=>{delete r.tuples[3].faults;}})),'the gate counts 1');
    held(readPass(layoutPass({change:r=>{delete r.tuplesWithFaults;}})),'audit.json names no list of visits with load faults; the gate counts 0');
  });
  it('a pass cannot be had by judging less: fewer cells judged or more not applicable than the recorded pass is a HOLD that says so',()=>{
    const fewer=n=>'cells judged (passed, failed and unproven together): '+n+', below the 1500 recorded in '+where+' as the least; a pass cannot be had by judging less. The number changes only with a new record line that gives the reason';
    const more=n=>'cells not applicable: '+n+', above the 172 recorded in '+where+' as the most; a pass cannot be had by judging less. The number changes only with a new record line that gives the reason';
    // One cell moved from judged to not applicable: both floors say so, and the four numbers are printed.
    const one=readPass(layoutPass({counts:{notApplicable:173}}));
    expect(one.text).toBe('1499 passed; 0 failed; 0 unproven; 173 not applicable (the same four by the gate\'s own recount of the 1672 cells in this run\'s audit.json); not verified: '+fewer(1499)+'; '+more(173)+one.text.slice(one.text.indexOf('; measured by the gate')));
    // Each floor alone.
    held(readPass(layoutPass({counts:{notApplicable:173}}),{line:{...standInLayout[0],notApplicable:500}}),fewer(1499));
    expect(readPass(layoutPass({counts:{notApplicable:173}}),{line:{...standInLayout[0],notApplicable:500}}).text).not.toContain('above the');
    held(readPass(layoutPass({counts:{notApplicable:173}}),{line:{...standInLayout[0],passed:1000}}),more(173));
    expect(readPass(layoutPass({counts:{notApplicable:173}}),{line:{...standInLayout[0],passed:1000}}).text).not.toContain('below the');
    // Failed and unproven cells count as judged: the floor is on what was judged, not on what passed.
    const mixed=readPass(layoutPass({counts:{failed:2,unproven:3}}));expect(mixed.verified).toBe(false);expect(mixed.text).not.toContain('below the');expect(mixed.text).not.toContain('above the');
    // Exactly the record, and more judged with fewer not applicable, both pass.
    expect(readPass().verified).toBe(true);expect(readPass(layoutPass({counts:{notApplicable:100}})).verified).toBe(true);
    // With no record line the layout line cannot be VERIFIED; the numbers are still printed.
    const none=readPass(standInPass(),{line:null});
    expect(none.text.startsWith('1500 passed; 0 failed; 0 unproven; 172 not applicable (the same four by the gate\'s own recount of the 1672 cells in this run\'s audit.json); not verified: no finished full pass of the judge is recorded in '+where+
      '; without the recorded least of cells judged and most not applicable the layout line cannot be VERIFIED; measured by the gate')).toBe(true);
    const r=fakeRun({layout:[]});expect(r.ok).toBe(false);expect(r.calls.map(c=>c.n)).toEqual(commands);
    expect(r.line('layoutcheck')).toMatch(/^HOLD: layoutcheck — npm run layoutcheck -- --out=out\/work\/test-unique\/layoutcheck exit 0; \d+\.\d{3} s; stand-in process receipts; 1500 passed; 0 failed; 0 unproven; 172 not applicable \(/);
    expect(r.line('layoutcheck')).toContain('the layout line cannot be VERIFIED');
    // The line in force is the last one.
    expect(fakeRun({layout:[{...standInLayout[0],passed:1672,notApplicable:0},standInLayout[0]]}).ok).toBe(true);
    const last=fakeRun({layout:[standInLayout[0],{...standInLayout[0],passed:1672,notApplicable:0}]});
    expect(last.ok).toBe(false);expect(last.line('layoutcheck')).toContain('cells judged (passed, failed and unproven together): 1500, below the 1672 recorded');expect(last.line('layoutcheck')).toContain('cells not applicable: 172, above the 0 recorded');
  });
  it('the judge is pinned by its own files without its test files: other files at HEAD are a HOLD until a new record line',()=>{
    const other='8'.repeat(64);
    held(readPass(standInPass(),{judge:{...standInJudge(),pin:other}}),'the judge\'s own files at HEAD (tools/layoutcheck without its test files: SHA-256 '+other+') are not those of the recorded pass ('+standInPin+
      '); a changed judge needs a fresh recorded pass. It is a HOLD until a new line in '+where+' gives the new value and the reason');
    const r=fakeRun({changeIO:io=>{io.judge=()=>({...standInJudge(),pin:other});}});
    expect(r.ok).toBe(false);expect(r.calls.map(c=>c.n)).toEqual(commands);expect(r.line('layoutcheck')).toContain('; 1500 passed; 0 failed; 0 unproven; 172 not applicable (');expect(r.line('layoutcheck')).toContain('a changed judge needs a fresh recorded pass');
    const failed=fakeRun({changeIO:io=>{io.judge=()=>{throw Error('git failed');};}});
    expect(failed.ok).toBe(false);expect(failed.line('layoutcheck')).toContain('not read, git failed');
    const absent=fakeRun({changeIO:io=>{delete io.judge;}});expect(absent.ok).toBe(false);expect(absent.line('layoutcheck')).toMatch(/^HOLD: layoutcheck — /);
    // A record line may name two values (the lead, 9:31 PM): the files HEAD must have, and the other files the recorded pass ran on. HEAD is held to the first.
    const ran='c'.repeat(64),two={...standInLayout[0],passPin:ran};expect(ran).not.toBe(standInPin);
    const let2=readPass(standInPass(),{line:two});expect(let2.verified).toBe(true);
    expect(let2.text).toContain('the judge\'s own files are those the record requires ('+standInPin+'), which are not the files the recorded pass ran on ('+ran+'); the record line gives the reason; the 2 files audit.json names');
    held(readPass(standInPass(),{line:two,judge:{...standInJudge(),pin:ran}}),'the judge\'s own files at HEAD (tools/layoutcheck without its test files: SHA-256 '+ran+') are not those the record requires ('+standInPin+'); a changed judge needs a fresh recorded pass');
    const here={cores:4,platform:'linux',node:'v20.20.2'};
    expect(layoutNeeds([two],here).line).toBe(layoutNeeds([standInLayout[0]],here).line+'. By the record line in force the recorded pass ran on other judge files ('+ran+') than those required at HEAD ('+standInPin+'); the record gives the reason in words, which the gate cannot check');
    const printed=fakeRun({layout:[two]});expect(printed.ok).toBe(true);expect(printed.prints).toContain(layoutNeeds([two],here).line);
    for(const bad of [standInPin,'',null,7,ran.slice(1),ran.toUpperCase()])expect(()=>layoutNeeds([{...standInLayout[0],passPin:bad}],here),String(bad)).toThrow('Line 1 of '+where+' gives a passPin that is not another SHA-256 than its judgePin');
    const refused=fakeRun({layout:[{...standInLayout[0],passPin:standInPin}]});expect(refused.ok).toBe(false);expect(refused.calls.map(c=>c.n)).not.toContain('layoutcheck');
    // What ran, by the judge's own account: audit.json names every tracked judge file outside fixtures with its SHA-256, and the gate holds that list against HEAD's bytes.
    const names=n=>'audit.json names '+n+' files as the judge that ran; they are not the 2 tracked files under tools/layoutcheck outside fixtures as HEAD holds them, each by its SHA-256';
    held(readPass(layoutPass({change:r=>{r.judge[0].sha256='9'.repeat(64);}})),names(2)+': tools/layoutcheck/cli.mjs');
    held(readPass(layoutPass({change:r=>{r.judge[1].sha256='9'.repeat(64);}})),names(2)+': tools/layoutcheck/ink.test.mjs');
    held(readPass(layoutPass({change:r=>{r.judge.pop();}})),names(1)+': tools/layoutcheck/ink.test.mjs');
    held(readPass(layoutPass({change:r=>{r.judge.push({path:'tools/layoutcheck/extra.mjs',sha256:'9'.repeat(64)});}})),names(3)+': tools/layoutcheck/extra.mjs');
    held(readPass(layoutPass({change:r=>{r.judge.push({...r.judge[0]});}})),names(3));
    held(readPass(layoutPass({change:r=>{r.judge[1]={...r.judge[0]};}})),names(2)+': tools/layoutcheck/ink.test.mjs');
    for(const edit of [r=>{delete r.judge;},r=>{r.judge={};},r=>{r.judge[0]=null;},r=>{r.judge[0]={path:'tools/layoutcheck/cli.mjs'};}])held(readPass(layoutPass({change:edit})),'audit.json does not name the files of the judge that ran');
    // HEAD's side: a file changed at HEAD since the judge ran, a file more at HEAD, no reading.
    held(readPass(standInPass(),{judge:{...standInJudge(),files:standInJudgeFiles.map(f=>f.path.endsWith('cli.mjs')?{...f,sha256:'9'.repeat(64)}:f)}}),names(2)+': tools/layoutcheck/cli.mjs');
    held(readPass(standInPass(),{judge:{...standInJudge(),files:[...standInJudgeFiles,{path:'tools/layoutcheck/new.mjs',sha256:'9'.repeat(64)}]}}),'they are not the 3 tracked files under tools/layoutcheck outside fixtures as HEAD holds them, each by its SHA-256: tools/layoutcheck/new.mjs');
    // A fixture file is not on the judge's list; it is inside the pin instead.
    expect(readPass(standInPass(),{judge:{...standInJudge(),files:standInJudgeFiles.map(f=>f.path.includes('/fixtures/')?{...f,sha256:'9'.repeat(64)}:f)}}).verified).toBe(true);
    for(const files of [undefined,[],null])held(readPass(standInPass(),{judge:{...standInJudge(),files}}),'The judge\'s files at HEAD were not read');
    held(readPass(standInPass(),{judge:null,judgeFault:'git failed'}),'The judge\'s files at HEAD were not read: git failed');
    const tree=execFileSync('git',['ls-tree','-r','HEAD','--','tools/layoutcheck'],{encoding:'utf8'}),atHead=judgeFiles(tree,p=>execFileSync('git',['show','HEAD:'+p]));
    expect(atHead.length).toBe(tree.split('\n').length-1);expect(atHead.every(f=>f.sha256===sha(readFileSync(f.path)))).toBe(true);
    expect(()=>judgeFiles('120000 blob '+'a'.repeat(40)+'\ttools/layoutcheck/link.mjs\n',()=>Buffer.from('x'))).toThrow('Not a plain file under tools/layoutcheck at HEAD: tools/layoutcheck/link.mjs');
    // The value is the lead's command, word for word: git ls-tree -r <commit> -- tools/layoutcheck | grep -v '\.test\.mjs$' | sha256sum.
    const row=(id,path)=>'100644 blob '+id.repeat(40)+'\t'+path+'\n',a=row('a','tools/layoutcheck/cli.mjs'),b=row('b','tools/layoutcheck/fixtures/page.html'),test=row('c','tools/layoutcheck/ink.test.mjs');
    expect(judgePin(a+b)).toBe(sha(a+b));expect(judgePin(a+test+b)).toBe(sha(a+b));expect(judgePin(a+b)).not.toBe(judgePin(a+row('d','tools/layoutcheck/fixtures/page.html')));
    expect(judgePin(a+b)).not.toBe(judgePin(a+b+row('e','tools/layoutcheck/extra.mjs')));
    // A file that only looks like a test file by part of its name is hashed.
    expect(judgePin(a+row('c','tools/layoutcheck/ink.test.mjs.txt'))).not.toBe(judgePin(a));expect(judgePin(a+row('c','tools/layoutcheck/test.mjs'))).not.toBe(judgePin(a));
    for(const bad of ['',undefined,a.slice(0,-1),test,'not a listing\n',a+'\n'])expect(()=>judgePin(bad),String(bad)).toThrow();
    const listing=execFileSync('git',['ls-tree','-r','HEAD','--','tools/layoutcheck'],{encoding:'utf8'});
    expect(judgePin(listing)).toBe(execFileSync('/bin/sh',['-c',"git ls-tree -r HEAD -- tools/layoutcheck | grep -v '\\.test\\.mjs$' | sha256sum"],{encoding:'utf8'}).slice(0,64));
    // The named limit of that pin (the lead, 9:19 PM): a hashed file that holds the text ".test." is a HOLD, by a plain search of the files as HEAD holds them.
    const text={'tools/layoutcheck/cli.mjs':'import "./judge.mjs";','tools/layoutcheck/fixtures/page.html':'<p>page</p>','tools/layoutcheck/README.md':'`ink.test.mjs` checks the ink reading.','tools/layoutcheck/extra.mjs':'await import("./ink"+".te"+"st.mjs");'};
    const read=p=>{expect(Object.hasOwn(text,p),p).toBe(true);return Buffer.from(text[p]);},readme=row('f','tools/layoutcheck/README.md');
    expect(judgeTestNames(a+b+test+readme,read)).toEqual([]);
    // Left out by its one name: the same sentence in any other file, prose or not, is found.
    for(const other of ['tools/layoutcheck/NOTES.md','tools/layoutcheck/fixtures/README.md','tools/layoutcheck/README.md.mjs','tools/layoutcheck/readme.md']){
      text[other]=text['tools/layoutcheck/README.md'];expect(judgeTestNames(a+row('f',other),read),other).toEqual([other]);
    }
    for(const [words,file] of [['import "./ink.test.mjs";','cli.mjs'],['// see ink.test.mjs','cli.mjs'],['<script type="module" src="./ink.test.mjs"></script>','fixtures/page.html'],['x=".test."','cli.mjs']]){
      text['tools/layoutcheck/'+file]+='\n'+words;expect(judgeTestNames(a+b+test+readme,read),words).toEqual(['tools/layoutcheck/'+file]);text['tools/layoutcheck/'+file]=text['tools/layoutcheck/'+file].slice(0,-words.length-1);
    }
    // Named, not hidden: a name put together at run time is not found by a plain search; that file is still inside the pin.
    expect(judgeTestNames(a+row('e','tools/layoutcheck/extra.mjs'),read)).toEqual([]);
    for(const odd of ['120000 blob '+'a'.repeat(40)+'\ttools/layoutcheck/link.mjs\n','160000 commit '+'a'.repeat(40)+'\ttools/layoutcheck/module\n'])expect(()=>judgeTestNames(a+odd,read)).toThrow('Not a plain file under tools/layoutcheck at HEAD: ');
    expect(()=>judgeTestNames('',read)).toThrow();expect(()=>judgeTestNames(a,()=>{throw Error('git failed');})).toThrow('git failed');
    held(readPass(standInPass(),{judge:{...standInJudge(),naming:['tools/layoutcheck/cli.mjs','tools/layoutcheck/visit.mjs']}}),'a judge file at HEAD holds the text ".test." (tools/layoutcheck/cli.mjs, tools/layoutcheck/visit.mjs): the judge\'s test files are outside the recorded files');
    for(const naming of [undefined,null,'',0])held(readPass(standInPass(),{judge:{...standInJudge(),naming}}),'the judge\'s own files at HEAD were not searched for the name of a test file');
    held(readPass(standInPass(),{judge:null,judgeFault:'git failed'}),'were not searched for the name of a test file: git failed');
    // At HEAD, through git as the gate reads it: no hashed file but the prose of README.md holds the text.
    expect(judgeTestNames(listing,p=>execFileSync('git',['show','HEAD:'+p]))).toEqual([]);
    expect(listing.split('\n').filter(l=>l&&!l.endsWith('.test.mjs')&&execFileSync('git',['show','HEAD:'+l.split('\t')[1]]).includes('.test.')).map(l=>l.split('\t')[1])).toEqual(['tools/layoutcheck/README.md']);
  });
  it('through the gate: exit 1 is a HOLD that carries the four numbers; exit 2, a timeout or no receipt stop before anything is read',()=>{
    const line={...standInLayout[0],passed:0,failed:452,unproven:1220,notApplicable:0};
    let r=fakeRun({layout:[line],judged:layoutPass({counts:{failed:452,unproven:1220,notApplicable:0}})});
    expect(r.ok).toBe(false);expect(r.calls.map(c=>c.n)).toEqual(commands);
    expect(r.line('layoutcheck')).toMatch(/^HOLD: layoutcheck — npm run layoutcheck -- --out=out\/work\/test-unique\/layoutcheck exit 1; \d+\.\d{3} s; stand-in process receipts; 0 passed; 452 failed; 1220 unproven; 0 not applicable \(the same four by the gate's own recount of the 1672 cells in this run's audit\.json\); not verified: the judge exited 1; /);
    // The judge's receipt was asked for with the exit code the gate saw, and the other seven are untouched.
    expect(r.told.find(t=>t.n==='layoutcheck').code).toBe(1);
    for(const n of commands.filter(n=>n!=='layoutcheck'))expect(r.line(n),n).toMatch(/^VERIFIED: /);
    // Exit 1 with a clean-looking pass: still a HOLD.
    r=fakeRun({judged:layoutPass({status:1})});expect(r.ok).toBe(false);expect(r.line('layoutcheck')).toContain('can never verify');
    // Exit 2, any other exit, a signal, a timeout: not read, no receipt asked for, no number printed. The timeout is the hardest one: the runner says the time ran out, and all else is as a good pass left it, exit 0 and the judge's good lines. A runner's error that is no timeout is made the same way, and so is a child that did not start, with process id 0 and with no process id at all, which is NOT RUN and not HOLD.
    for(const end of [{status:2},{status:3},{status:127},{status:null,signal:'SIGKILL'},{status:0,error:Object.assign(Error('spawnSync npm ETIMEDOUT'),{code:'ETIMEDOUT'})},{status:0,error:Object.assign(Error('spawnSync npm ENOBUFS'),{code:'ENOBUFS'})},{pid:0},{pid:undefined}]){
      let read=0,own=0; // read: readings of the folder. own: readings of the judge's own files at HEAD.
      r=fakeRun({change:(n,p)=>{if(n==='layoutcheck'){Object.assign(p,end);if(!end.error&&!('pid' in end))p.stderr='layoutcheck: working copy differs from HEAD; a live run judges committed source only:\n M x\nnpm run layoutcheck -- [--only SCREEN/size]';}},
        changeIO:io=>{io.readLayout=()=>{read++;return standInPass().pass;};io.judge=()=>{own++;return standInJudge();};}});
      const after='pid' in end?'a child that did not start ('+(end.pid===0?'process id 0':'no process id')+')':end.error?.code==='ETIMEDOUT'?'a timeout':end.error?'a runner\'s error':end.signal?'a signal':'exit '+end.status;expect(r.ok,after).toBe(false);expect(read,'readings of the folder after '+after).toBe(0);expect(r.told.map(t=>t.n),'receipts asked for after '+after).not.toContain('layoutcheck');expect(own,'readings of the judge\'s own files after '+after).toBe(0);
      expect(r.line('layoutcheck')).toMatch('pid' in end?/^NOT RUN: layoutcheck — npm run layoutcheck -- --out=out\/work\/test-unique\/layoutcheck — child did not start: no process$/:end.error?.code==='ETIMEDOUT'?/^HOLD: layoutcheck — npm run layoutcheck -- --out=out\/work\/test-unique\/layoutcheck — timed out after \d+ minutes; /:end.error?/^HOLD: layoutcheck — npm run layoutcheck -- --out=out\/work\/test-unique\/layoutcheck — spawnSync npm ENOBUFS$/:end.signal?/^HOLD: layoutcheck — npm run layoutcheck -- --out=out\/work\/test-unique\/layoutcheck — signal SIGKILL: /:new RegExp('^HOLD: layoutcheck — npm run layoutcheck -- --out=out/work/test-unique/layoutcheck — exit '+end.status+': layoutcheck: working copy differs from HEAD'));
      expect(r.line('layoutcheck')).not.toMatch(/\d+ passed/);
    }
    // Exit 1 is read for the judge only: any other child that exits 1 is refused as before.
    r=fakeRun({change:(n,p)=>{if(n==='routes')p.status=1;}});expect(r.line('routes')).toMatch(/^HOLD: routes — npm run routes — exit 1: /);
    // No receipt: nothing of the judge is read, whatever it printed and wrote, for exit 0 and for exit 1.
    for(const judged of [standInPass(),layoutPass({counts:{failed:452,unproven:1220,notApplicable:0}})]){
      let read=0;
      r=fakeRun({judged,changeIO:io=>{const told=io.readReceipts;io.readReceipts=(n,...rest)=>{if(n==='layoutcheck')throw Error('No process receipt: no node process of this check reported its exit in this run');return told(n,...rest);};
        io.readLayout=()=>{read++;return judged.pass;};}});
      expect(r.ok).toBe(false);expect(read).toBe(0);
      expect(r.line('layoutcheck')).toBe('HOLD: layoutcheck — npm run layoutcheck -- --out=out/work/test-unique/layoutcheck — exit '+judged.status+' and its printed lines are not credited: No process receipt: no node process of this check reported its exit in this run');
    }
    // The real receipt reader: a judge that reported exit 1 itself is read as exit 1 and as nothing else.
    const run=temp('judge-receipt'),root=temp('judge-root');mkdirSync(join(run,'receipts'));
    const q=prepareReceipts(run,'layoutcheck','9'.repeat(32));
    try{
      writeFileSync(q.path,JSON.stringify({nonce:'9'.repeat(32),pid:77,ppid:76,cwd:root,argv:['tools/layoutcheck/cli.mjs','--out=x'],code:1})+'\n');
      expect(readReceipts(q,root,['tools/layoutcheck/cli.mjs --out=x'],1)).toBe('1 of 1 commands left their own exit-1 receipt in this run (1 node processes reported)');
      expect(()=>readReceipts(q,root,['tools/layoutcheck/cli.mjs --out=x'])).toThrow('A process reported a non-zero exit: node tools/layoutcheck/cli.mjs --out=x');
      expect(()=>readReceipts(q,root,['tools/layoutcheck/cli.mjs --out=x'],0)).toThrow('A process reported a non-zero exit');
      for(const code of [2,-1,'1',null])expect(()=>readReceipts(q,root,['tools/layoutcheck/cli.mjs --out=x'],code)).toThrow('No receipt is read for exit '+code);
    }finally{q.close();}
    const zero=prepareReceipts(run,'layoutcheck','8'.repeat(32));
    try{
      writeFileSync(zero.path,JSON.stringify({nonce:'8'.repeat(32),pid:77,ppid:76,cwd:root,argv:['tools/layoutcheck/cli.mjs','--out=x'],code:0})+'\n');
      // npm said 1 and the judge itself said 0: the two disagree, and nothing is read.
      expect(()=>readReceipts(zero,root,['tools/layoutcheck/cli.mjs --out=x'],1)).toThrow('A process did not report exit 1 itself: node tools/layoutcheck/cli.mjs --out=x');
      expect(readReceipts(zero,root,['tools/layoutcheck/cli.mjs --out=x'])).toBe('1 of 1 commands left their own exit-0 receipt in this run (1 node processes reported)');
    }finally{zero.close();}
  });
  it('the judge writes into a folder the gate has seen to be absent, and the gate reads that folder itself',()=>{
    // Through the gate: the folder is looked for before the child and read after it; a folder already there, or no reading, holds the line unstarted.
    const order=[];let r=fakeRun({change:n=>{if(n==='layoutcheck')order.push('child');},changeIO:io=>{const p=io.prepareLayout,q=io.readLayout;io.prepareLayout=d=>{order.push('look '+d);return p(d);};io.readLayout=x=>{order.push('read');return q(x);};}});
    expect(r.ok).toBe(true);expect(order).toEqual(['look out/work/test-unique/layoutcheck','child','read']);
    r=fakeRun({changeIO:io=>{io.prepareLayout=()=>{throw Error('The layout judge\'s output folder is there before the judge is started: out/work/test-unique/layoutcheck');};}});
    expect(r.ok).toBe(false);expect(r.calls.map(c=>c.n)).not.toContain('layoutcheck');
    expect(r.line('layoutcheck')).toBe('HOLD: layoutcheck — npm run layoutcheck -- --out=out/work/test-unique/layoutcheck — not started: The layout judge\'s output folder is there before the judge is started: out/work/test-unique/layoutcheck');
    r=fakeRun({changeIO:io=>{delete io.prepareLayout;}});expect(r.ok).toBe(false);expect(r.calls.map(c=>c.n)).not.toContain('layoutcheck');
    // The folder cannot be read afterwards: a HOLD that still carries the printed numbers.
    r=fakeRun({changeIO:io=>{io.readLayout=()=>{throw Error('Not a regular file in the layout judge\'s output folder: link');};}});
    expect(r.ok).toBe(false);expect(r.line('layoutcheck')).toContain('; 1500 passed; 0 failed; 0 unproven; 172 not applicable (as the judge printed them); not verified: ');
    expect(r.line('layoutcheck')).toContain('could not be read: Not a regular file in the layout judge\'s output folder: link');
    r=fakeRun({changeIO:io=>{delete io.readLayout;}});expect(r.ok).toBe(false);expect(r.line('layoutcheck')).toMatch(/^HOLD: layoutcheck — /);
    // A distribution that is not this run's build is refused before anything of the judge is read.
    let read=0;r=fakeRun({changeIO:io=>{let k=0;const f=io.fingerprint;io.fingerprint=()=>++k>6?'e'.repeat(64):f();io.readLayout=()=>{read++;return standInPass().pass;};}});
    expect(r.line('layoutcheck')).toContain('distribution differs from this build');expect(read).toBe(0);
    // The real reader on real files.
    const run=temp('judge-out'),dir=join(run,'layoutcheck'),q=prepareJudgeOutput(dir);
    expect(q).toEqual({root:dir});expect(()=>readJudgeOutput(q)).toThrow('The layout judge left no output folder');
    mkdirSync(dir);expect(()=>prepareJudgeOutput(dir)).toThrow('The layout judge\'s output folder is there before the judge is started: '+dir);
    writeFileSync(join(dir,'audit.json'),'{"a":1}');writeFileSync(join(dir,'FI-1-wide.png'),'picture');writeFileSync(join(dir,'B.json'),'{}');
    const got=readJudgeOutput(q);
    expect(got.audit.toString()).toBe('{"a":1}');expect(got.files).toEqual([{name:'B.json',bytes:2,sha256:sha('{}')},{name:'FI-1-wide.png',bytes:7,sha256:sha('picture')}]);
    // Anything there that is not a regular file is a fault: a folder, a link to a file, a link to nothing.
    const withFolder=join(temp('judge-out'),'layoutcheck');mkdirSync(withFolder);writeFileSync(join(withFolder,'audit.json'),'{}');mkdirSync(join(withFolder,'more'));
    expect(()=>readJudgeOutput({root:withFolder})).toThrow('Not a regular file in the layout judge\'s output folder: more');
    const withLink=join(temp('judge-out'),'layoutcheck');mkdirSync(withLink);symlinkSync(join(dir,'audit.json'),join(withLink,'audit.json'));
    expect(()=>readJudgeOutput({root:withLink})).toThrow('Not a regular file in the layout judge\'s output folder: audit.json');
    // The folder itself reached through a link is refused.
    const via=join(temp('judge-out'),'layoutcheck');symlinkSync(dir,via);expect(()=>readJudgeOutput({root:via})).toThrow();expect(()=>prepareJudgeOutput(via)).toThrow();
    // No audit.json among the files: the gate is told so, and the line holds.
    const bare=join(temp('judge-out'),'layoutcheck');mkdirSync(bare);writeFileSync(join(bare,'x.png'),'x');
    expect(readJudgeOutput({root:bare})).toEqual({audit:null,files:[{name:'x.png',bytes:1,sha256:sha('x')}]});
  });
  it('the gate\'s sources: the judge is started with --out, read by one reader, and the stored-evidence words are read nowhere',()=>{
    const text=readFileSync('tools/phase-two-check.mjs','utf8');
    expect(text).toContain("if(name==='screens'||name==='layoutcheck')args.push('--','--out='+dir);");
    for(const call of [/io\.prepareLayout\(/g,/io\.readLayout\(/g,/io\.judge\(/g,/readLayoutPass\(/g])expect(text.match(call),String(call)).toHaveLength(call.source.startsWith('readLayoutPass')?2:1);
    // Exit 1 is named as readable in one place, for the judge.
    expect(text.match(/judging\?\[1\]:\[\]/g)).toHaveLength(1);expect(text.match(/\bended\(/g)).toHaveLength(3);
    expect(text).not.toMatch(/startsWith\('Layout evidence:'\)|whole-cell N/);
  });
});

// The lead's order of December 4, 2026, 11:12 PM MT, on the reviewer's finding: R's layout line names head bfc082a, and
// R's product differs from it in four files under src. The figures of a pass are not carried to a product the pass did not read.
import * as gateCheck from './phase-two-check.mjs';
describe('the layout line in force is not carried to another product',()=>{
  const line=standInLayout[0],where='tools/phase-two-check.mjs (layoutRecord)',same=()=>({differs:[],closure:['vite.config.ts','tools/hosted-heart.mjs']});
  const refuse=(...a)=>gateCheck.refuseOtherProduct(...a);
  it('names what the build reads, and the build script the list was made for is the one HEAD holds',()=>{
    expect(gateCheck.buildReads).toEqual(['src','config','public','index.html','package.json','package-lock.json','vite.config.ts','cut/DEFAULT-GRID.json','references/approved',
      'tools/validate.mjs','tools/credits.mjs','tools/route-files.mjs','tools/hosted-heart.mjs','tools/first-heart-assets.mjs','tools/first-site-document.mjs','tools/pack-heart-fields.mjs']);
    expect(Object.isFrozen(gateCheck.buildReads)).toBe(true);
    expect(gateCheck.buildScript).toBe('node tools/validate.mjs && vite build && node tools/credits.mjs && node tools/route-files.mjs --emit');
    expect(json('package.json').scripts.build).toBe(gateCheck.buildScript);
    // None of the gate's own files and nothing of the judge lies under the list.
    for(const f of ['tools/gate.mjs','tools/phase-two-check.mjs','tools/phase-two-witness.mjs','tools/phase-two-blockout.mjs','tools/judged-list.mjs','tools/layoutcheck/cli.mjs','kit/PROGRESS.md','references/README.md','cut/OTHER.json'])
      expect(gateCheck.buildReads.some(x=>f===x||f.startsWith(x+'/')),f).toBe(false);
  });
  it('lets a line stand when no file the build reads differs between its head and HEAD, and asks about that head only',()=>{
    const asked=[];
    expect(refuse(line,c=>{asked.push(c);return same();},gateCheck.buildScript,head)).toBeUndefined();
    expect(asked).toEqual([line.head]);
    // With no record line there is nothing to carry: the layout line cannot be VERIFIED at all then.
    expect(refuse(null,()=>{throw Error('not asked');},'anything',head)).toBeUndefined();
  });
  it('refuses a line whose head differs from HEAD in a file the build reads, naming both commits, the number and the files',()=>{
    const two=()=>({...same(),differs:['src/app/a.ts','config/showcase.json']});
    expect(()=>refuse(line,two,gateCheck.buildScript,head)).toThrow('the layout line in force in '+where+' names head '+line.head+'; HEAD ('+head+') differs from it in 2 files that the build reads: src/app/a.ts, config/showcase.json. '+
      'The figures of a pass are not carried to a product the pass did not read. It is a HOLD until a record line there holds a full pass of the judge on this product');
    const many=()=>({...same(),differs:Array.from({length:11},(_,i)=>'src/f'+i+'.ts')});
    expect(()=>refuse(line,many,gateCheck.buildScript,head)).toThrow('in 11 files that the build reads: src/f0.ts, src/f1.ts, src/f2.ts, src/f3.ts, src/f4.ts, src/f5.ts, src/f6.ts, src/f7.ts and 3 more. ');
    expect(()=>refuse(line,()=>({...same(),differs:['index.html']}),gateCheck.buildScript,head)).toThrow('in 1 file that the build reads: index.html. ');
  });
  it('refuses when it cannot tell',()=>{
    expect(()=>refuse(line,()=>{throw Error('fatal: bad object');},gateCheck.buildScript,head)).toThrow('fatal: bad object');
    for(const bad of [undefined,null,{},{differs:[]},{closure:['vite.config.ts']},{differs:'src',closure:['vite.config.ts']},{differs:[7],closure:['vite.config.ts']},{differs:[''],closure:['vite.config.ts']},{differs:[],closure:[]},{differs:[],closure:[null]}])
      expect(()=>refuse(line,()=>bad,gateCheck.buildScript,head),JSON.stringify(bad)).toThrow('No reading of what differs between the head named in '+where+' and HEAD');
    expect(()=>refuse(line,undefined,gateCheck.buildScript,head)).toThrow('No reading of what differs');
    for(const bad of [{...line,head:'bfc082a'},{...line,head:undefined}])expect(()=>refuse(bad,same,gateCheck.buildScript,head)).toThrow('does not name the 40-character head it judged');
    expect(()=>refuse(line,same,gateCheck.buildScript,'HEAD')).toThrow('No reading of HEAD');
  });
  it('refuses when the list may be out of date: another build script, or a file vite.config.ts loads that the list does not hold',()=>{
    expect(()=>refuse(line,same,'vite build',head)).toThrow('package.json at HEAD builds with "vite build"; the list of what the build reads in tools/phase-two-check.mjs (buildReads) was made for "'+gateCheck.buildScript+'". It is a HOLD until the list is made again for the new script');
    expect(()=>refuse(line,same,undefined,head)).toThrow('package.json at HEAD builds with undefined');
    expect(()=>refuse(line,()=>({differs:[],closure:['vite.config.ts','tools/new-plugin.mjs']}),gateCheck.buildScript,head)).toThrow('tools/new-plugin.mjs is loaded by vite.config.ts at HEAD and is not in the list of what the build reads in tools/phase-two-check.mjs (buildReads). It is a HOLD until the list holds it');
    // The script and the list are looked at before the difference: a stale list is not trusted to say "nothing differs".
    expect(()=>refuse(line,()=>({differs:['src/a.ts'],closure:['vite.config.ts','tools/new-plugin.mjs']}),gateCheck.buildScript,head)).toThrow('tools/new-plugin.mjs is loaded');
  });
  it('R\'s own line: bfc082a against R differs in four files under src and is refused',()=>{
    const was='bfc082adcd4e76f67b378ab036f76461e7aea675',R='e0a4ff37a0711fb0193668a0c9b5b39ee9de8d49';
    const four=['src/app/verify-phone-chip.mjs','src/scenes/route-audit/phone-fold.mjs','src/scenes/route-audit/phone-fold.test.mjs','src/scenes/route-audit/screens.mjs'];
    expect(gateCheck.productDiffers(was,R)).toEqual(four);
    const rLine={...line,judge:'24dbdffd8884b6d2aaceddb62a6e4a3a826440b1',head:was};
    expect(()=>refuse(rLine,c=>({differs:gateCheck.productDiffers(c,R),closure:['vite.config.ts']}),gateCheck.buildScript,R)).toThrow('names head '+was+'; HEAD ('+R+') differs from it in 4 files that the build reads: '+four.join(', ')+'. ');
    // The same commit twice differs in nothing; kit and tools/layoutcheck differ between the two and are not asked about.
    expect(gateCheck.productDiffers(R,R)).toEqual([]);
    // A commit this checkout does not hold, or a name that is no commit id, is a refusal and not "nothing differs".
    expect(()=>gateCheck.productDiffers('0'.repeat(40),R)).toThrow();
    for(const bad of ['HEAD','bfc082a','--output=x',undefined])expect(()=>gateCheck.productDiffers(bad,R),String(bad)).toThrow('Not a commit id');
    expect(()=>gateCheck.productDiffers(was,'main')).toThrow('Not a commit id');
  });
  it('the gate does not start the judge on a line from another product, and says why on the layout line',()=>{
    const asked=[],ok=fakeRun({changeIO:io=>{io.product=c=>{asked.push(c);return {differs:[],closure:['vite.config.ts']};};}});
    expect(ok.ok).toBe(true);expect(asked).toEqual([line.head]);expect(ok.calls.map(c=>c.n)).toContain('layoutcheck');
    const r=fakeRun({changeIO:io=>{io.product=()=>({differs:['src/app/a.ts'],closure:['vite.config.ts']});}});
    expect(r.ok).toBe(false);expect(r.calls.map(c=>c.n)).not.toContain('layoutcheck');expect(r.folders).toEqual([]);
    expect(r.line('layoutcheck')).toBe('HOLD: layoutcheck — npm run layoutcheck -- --out=out/work/test-unique/layoutcheck — not started: the layout line in force in '+where+' names head '+line.head+'; HEAD ('+head+
      ') differs from it in 1 file that the build reads: src/app/a.ts. The figures of a pass are not carried to a product the pass did not read. It is a HOLD until a record line there holds a full pass of the judge on this product');
    // The other seven checks are still started.
    expect(r.calls.map(c=>c.n)).toEqual(commands.filter(c=>c!=='layoutcheck'));
    const none=fakeRun({changeIO:io=>{delete io.product;}});
    expect(none.ok).toBe(false);expect(none.calls.map(c=>c.n)).not.toContain('layoutcheck');expect(none.line('layoutcheck')).toContain('not started: ');
    // With no record line the question is not asked.
    const empty=fakeRun({layout:[],changeIO:io=>{io.product=()=>{throw Error('not asked');};}});
    expect(empty.calls.map(c=>c.n)).toContain('layoutcheck');
    // The live reading, which the stand-in above replaces, is pinned by its text: git's comparison of the two trees over the list, and what vite.config.ts loads as HEAD holds it.
    const text=readFileSync('tools/phase-two-check.mjs','utf8');
    expect(text).toContain("return gitBytes(['diff','--name-only','--no-renames','--no-ext-diff','-z',from,to,'--',...buildReads]).toString('utf8').split('\\0').filter(Boolean);");
    expect(text).toContain("return {differs:productDiffers(commit,head),closure:importClosure(['vite.config.ts'],f=>tracked.has(f),committed)};");
    expect(text).toContain("refuseOtherProduct(layout.length?layout[layout.length-1]:null,typeof io.product==='function'?(c,h)=>io.product(c,h):undefined,ctx.pkg.scripts.build,ctx.source);\n          judgeOut=io.prepareLayout(dir);");
    expect(text.match(/refuseOtherProduct\(/g)).toHaveLength(2);expect(text.match(/productDiffers\(/g)).toHaveLength(2);
  });
});

// The judge at 8896e31 gives a row a fourth argument: words that the reason of a named clause must hold. The gate takes the row's
// name from the row as before; it reads the two forms the judge's file holds and refuses every other.
describe('the ordered fixtures at e95d123',()=>{
  const data='tools/phase-two-test-data/';
  const text=readFileSync(data+'e95d123-index.mjs.txt','utf8');
  // The byte-for-byte Git blob is inert text, never imported. The ordered answer is
  // a separate reading of the source rows, not generated by fixtureNames.
  const names=readFileSync(data+'e95d123-names.txt','utf8').trimEnd().split('\n');
  it('reads the frozen source text as exactly the independently listed names in order',()=>{
    expect(createHash('sha1').update('blob '+Buffer.byteLength(text)+'\0').update(text).digest('hex')).toBe('7b2480add6b643c82f5060b22739527e12a0028e');
    expect(fixtureNames(text)).toEqual(names);
  });
  const prefix=text.slice(0,text.indexOf('export const fixtures = [\n'));
  const table=rows=>prefix+'export const fixtures = [\n'+rows.join('\n')+'\n];\n';
  const good="  fx('edge.5-phone', 'phone', {...angles(N)}, {...zero, [cap]: flatSheets})";
  it('derives names from changed rows, including a refused page, without reading names from prose or regexes',()=>{
    const listed="  {...fx('listed', 'medium', angles(U)), listed: ['fx( and ] //', /[\\]/,]+\\/\\//m]}, // fx('not-a-row', 'wide', {})";
    expect(fixtureNames(table([good+',',listed,"  {...fx('v3', 'wide', {}), refuses: 'unknown'},","  fxAt('ok', 1440, 939, {}, zero)"])))
      .toEqual(['edge.5-phone-phone','listed-medium','v3-wide','ok-1440x939']);
    expect(fixtureNames(table([good+',',"  // fx('comment', 'wide', {})",good.replace('edge.5-phone','another')])))
      .toEqual(['edge.5-phone-phone','another-phone']);
  });
  it('refuses the whole source, not a prefix or smaller list, for any unread row or binding',()=>{
    const x="fx('x', 'wide', {})";
    const at25=why=>rowAt(25,why);
    for(const [bad,why] of [
      ['...unknown',at25('wanted fx in a fixture row')],[x.replace("'x'",'name'),at25('wanted a literal fixture name')],
      [x.replace("'x'","'x'+'y'"),at25('wanted , in a fixture row')],[x.replace("'wide'","'other'"),at25('wanted a known fixture size')],
      [x.replace('{}','{...unknown}'),at25('wanted angles in a fixture row')],[x.replace('{}','{[cap]: getStatus()}'),at25('unknown fixture result')],
      ["fxAt('x', 1+1, 200, {})",at25('wanted , in a fixture row')],["fxAt('x', 9007199254740992, 200, {})",at25('window dimension out of range')],
      ["fx('x', 'wide', {}, unknown)",at25('wanted { in a fixture row')],["fx('x', 'wide', {}, zero, {})",at25('wanted ) in a fixture row')],
      ['{...'+x+", name: 'other'}",at25('wanted listed in a fixture row')],['{...'+x+', ...extra}',at25('wanted listed in a fixture row')],
      ['{...'+x+", listed: ['valid'], name: 'other'}",at25('wanted } in a fixture row')],
      ['{...'+x+', listed: []}',at25('wanted a listed string or regex literal')],
      ['{...'+x+', listed: [getEvidence()]}',at25('wanted a listed string or regex literal')],
      ['{...'+x+', listed: [/no-end]}',at25('unterminated listed regex literal')],['{...'+x+', listed: [/(bad/]}',at25('invalid listed regex literal')],
      ['{...'+x+', listed: [/ok/g]}',at25('wanted ] in a fixture row')],['{...'+x+", listed: ['unfinished]}",at25('wanted a single-quoted fixture literal')],
      ['{...'+x+", refuses: 'a', name: 'x'}",at25('wanted } in a fixture row')],[x+'; ignored()',at25('wanted a comma between fixture rows')],
      [x+',,',at25('wanted fx in a fixture row')],[good,duplicateOrEmpty],['/* hidden */'+x,at25('wanted fx in a fixture row')]
    ])expect(()=>fixtureNames(table([good+',','  '+bad])),bad).toThrow(why);
    for(const [bad,why] of [
      [table([good,x]),at25('wanted a comma between fixture rows')],[table([' // no entries']),duplicateOrEmpty],
      [table([good])+'fixtures.pop();\n',endOfList],[table([good])+table([x]),at25('wanted a comma between fixture rows')],
      [table([good]).replace('name + \'-\' + size',"'other'"),declarationsAt(23)],
      [table([good]).replace('const fxAt', 'const unknownHelper'),declarationsAt(23)],
      [table([good]).replace('export const fixtures','consume();\nexport const fixtures'),declarationsAt(24)],
      [table([good]).replace('];\n',', ...extra];\n'),endOfList],[table([good]).replace('];\n',''),endOfList],
      [table([good+',',' // hidden\u2028'+x]),nonPlain],[oldFixtureList(['  '+x+',','  '+good]),oldRowAt(17)]
    ])expect(()=>fixtureNames(bad),String(bad)).toThrow(why);
  });
});

describe('a fixture row with a fourth argument',()=>{
  const row="  fx('ok', 'wide', {[cap]: S}),",list=oldFixtureList;
  const fourth=(name,tail)=>"  fx('"+name+"', 'wide', {[cap]: S}, "+tail+"),";
  it('reads the bare word zero and {[word]: \'words\'}, one entry or more, and takes the same names',()=>{
    expect(fixtureNames(list([row,fourth('none','zero')]))).toEqual(['ok-wide','none-wide']);
    expect(fixtureNames(list([row,fourth('says',"{[cap]: 'never came whole into view'}")]))).toEqual(['ok-wide','says-wide']);
    expect(fixtureNames(list([row,fourth('two',"{[cap]: 'a', [text]: 'b'}")]))).toEqual(['ok-wide','two-wide']);
    // Double quotes, brackets, a colon, a comment's sign and a quote written \\' are plain characters inside the words.
    expect(fixtureNames(list([row,fourth('quoted',"{[cap]: 'is not one of \"place\" and \"words\"'}")]))).toEqual(['ok-wide','quoted-wide']);
    expect(fixtureNames(list([row,fourth('edge',"{[cap]: 'a scrolling box\\'s edge // (1 marked place: div.follower) [x]: {y}, `z`'}")]))).toEqual(['ok-wide','edge-wide']);
    // The last row may stand without its comma.
    expect(fixtureNames(list([row,fourth('last',"{[cap]: 'a'}").slice(0,-1)]))).toEqual(['ok-wide','last-wide']);
    expect(fixtureNames(list([row,fourth('last','zero').slice(0,-1)]))).toEqual(['ok-wide','last-wide']);
    // Rows of the judge's own file at this commit, as written there.
    expect(fixtureNames(list(["  fx('ok', 'wide', {[stage]: U, [cap]: S, [runs]: S, [count]: S, [chips]: S, [text]: S, [touch]: U, [wings]: U}, zero),",
      "  fx('title-case', 'wide', {[text]: F}, {[text]: 'only by the rule \"every word capitalised\", whose numbers 3 words and 4 letters are provisional'}),",
      "  fx('row-box-above-scroller-top', 'medium', {[runs]: S, [cap]: S}, {[cap]: 'held whole though a character box stood over a scrolling box\\'s edge'}),"]))).toEqual(['ok-wide','title-case-wide','row-box-above-scroller-top-medium']);
  });
  it('refuses every other fourth argument, and a fifth',()=>{
    for(const tail of ['other','Zero','zero()','more()','zero, zero',"{[cap]: 'a'}, zero","{[cap]: 'a'}, {[cap]: 'b'}",'{}','{[cap]: S}','{[cap]: "a"}','{[cap]: `a`}',"{cap: 'a'}","{'cap': 'a'}","{[cap]: 'a' + b}","{[cap]: 'a',}","{[cap]: 'a', ...more}","{...more}",
      // A quote that ends the words early, a backslash that is not before a quote, a backslash at the words' end, a character outside the plain ones, a line end.
      "{[cap]: 'a'b'}","{[cap]: 'a\\nb'}","{[cap]: 'a\\\\'}","{[cap]: 'a\\'}",
      // Words that would hide a row behind them.
      "{[cap]: 'a'}), fx('hidden', 'wide', {[cap]: S}","zero), fx('hidden', 'wide', {[cap]: S}","{[cap]: 'a'} // fx('x', 'wide', {})",'zero /* x */'])
      expect(()=>fixtureNames(list([row,fourth('bad',tail)])),tail).toThrow(oldRowAt(17));
    // The character guard checks the entire module before rows and gives no line.
    for(const tail of ["{[cap]: 'caf\u00e9'}","{[cap]: 'a\u2028b'}","{[cap]: 'a\tb'}","{[cap]: 'a\rb'}"])
      expect(()=>fixtureNames(list([row,fourth('bad',tail)])),tail).toThrow(nonPlain);
    expect(()=>fixtureNames(list([row,fourth('bad','zero')+' // note']))).toThrow(oldRowAt(17));
    expect(()=>fixtureNames(list([row,fourth('ok','zero')]))).toThrow(duplicateOrEmpty);
  });
  it('names from literal rows with and without reasons retain their written order',()=>{
    const rows=[fourth('one','zero'),row,fourth('two',"{[cap]: 'seen'}")];
    expect(fixtureNames(list(rows))).toEqual(['one-wide','ok-wide','two-wide']);
  });
});

// G7's first return (the reviewer, December 5, 2026; the lead's ruling of 1:38 AM MT). No test held the record's figures:
// with every figure of both lines in force made wrong at once the four gate files still passed, the gate then asked for
// 20000 minutes and accepted 36 tests, and code placed inside a record passed too. A record is evidence someone measured;
// it changes only with a new line and a reason, and from here every change of a record forces a change of this test.
describe('the record in force is stated in a test',()=>{
  const source=readFileSync('tools/phase-two-check.mjs','utf8');
  const keys={layoutRecord:['judge','head','auditSha256','auditBytes','fileBytes','windowSeconds','wallSeconds','cores','platform','node','judgePin','passPin','passed','failed','unproven','notApplicable','reason'],
    skippedRecord:['skipped','ran','commit','script','config','reason']};
  // HELD. For each record: how many times its name stands in tools/phase-two-check.mjs, and for every line, the older ones
  // and the one in force, two hashes: of the line's source as written and of its loaded value. The second is over the line's
  // own keys, names and values, and not over JSON (ownHash below: the rule of the gate's recordLineHash, made here a second time).
  // It is the hash the gate prints for that line in its own run, "Record line loaded: <record> line <n> of <m>, SHA-256 <value>
  // over its own keys, names and values"; a reader holds those printed lines against this table (tools/PHASE-TWO-GATE.md).
  // One pair for each line: a new line adds a pair and leaves the others alone; an edit of an older line changes its own pair.
  const held={
    layoutRecord:{name:7,lines:[
      {source:'f32115a2b18b9fcc80f8271ca2178c4fad70d698a526987a20eb0b50bbafff23',value:'437a021f1ea235ee7b6ebdfb9bcd16db2e0c16a3320243eb843a225675a15e98'},
      {source:'4b8c5118aca357bdfa6f537a53b9e3505c6d4de39ba7537e8135f69b3d1723ff',value:'f9fc27dffd2e0a84ad82e388573246f1e464e7aae4796edaab379754f1a7dd6c'},
      {source:'534d9199acd96d4824714205dbbecf1c5b7207f635bd11576b9e835b47fca8f7',value:'930f7cee72a7eb609e140b56d701a3daa99938ad4ef8e8be74a09d24b933f4cb'},
      {source:'5d203600942e977b24aa4395b5e888db3f8f49a115a85154fe66dc607721ffa3',value:'f159c203bdd7f866451c1a453cf358bd350aa1b8d6fac44f079ac0eb53bd6ecb'},
    ]},
    skippedRecord:{name:10,lines:[
      {source:'16489bff0b914675b6da49306b68f6f3171b6ba20a2204efcdcd9c4728ac1024',value:'a1d39d5dc69df64d8d070edce05e0943e3bc7d6a2ef7973cb610e46d2ac2c5f3'},
      {source:'28dc322ca0019cceffa94ca096412b749ce57ebdf1ec7a5ce47be5ce7bcc1a37',value:'e37e9d2b87230954d22835622d26369ef034a3035717c77798fff44b80a1bc8e'},
      {source:'56e25690828f56de077ccdc95fc40a8fa70bd820f853848976598090d0c3053b',value:'14bfb176c5630ddfc299077fb3e6ae80fc6ff2cadd8414e301dade46ad221354'},
      {source:'561aaa64170b1cd69da1632e7de2a2a44d1aa8d5293689426a81348d089175b7',value:'c8c0f659e86fc551857b97106dd9a382bd2273e761259027766a984ef44a54a9'},
      {source:'eb0f9a9e6fc6f6782c17dd327ccda90bbf9f0a7c5f0e22cf2284775b8a54605f',value:'cced0917712aaf98af6002b5095a9b8729e92bed61a5b91c97f026fef30aafc6'},
    ]},
  };
  const opening=name=>'export const '+name+'=Object.freeze([\n';
  const cut=(t,name)=>{
    const parts=t.split(opening(name));if(parts.length!==2)return null;
    const close=parts[1].indexOf('\n]);\n');return close>0?{before:parts[0]+opening(name),block:parts[1].slice(0,close),after:parts[1].slice(close)}:null;
  };
  const linesOf=block=>block.split(/\n(?=  Object\.freeze\(\{)/);
  const count=(t,name)=>(t.match(new RegExp('(?<![\\w$])'+name+'(?![\\w$])','g'))||[]).length;
  // What is left of a record's source when everything a record may hold is taken out: lines of Object.freeze({key:value}),
  // a value being a string in single quotes, a number written the one way JavaScript prints it, or the frozen table of
  // hashes. Anything left is code, a key the record does not have, or a number spelled another way.
  const left=(block,name)=>block.replace(/'(?:[^'\\\n]|\\.)*'/g,'\'\'')
    .replace(new RegExp('(?<![\\w$.])(?:'+keys[name].join('|')+')(?=:)','g'),'')
    .replace(/(?<![\w$.])\d+(?:\.\d+)?(?![\w$.])/g,n=>String(Number(n))===n?'':n)
    .replace(/Object\.freeze\(\{|\}\)|''|[,:\s]/g,'');
  // The hash of a loaded line over its own keys: for every own key in the line's own order, the name, the kind of the value and
  // the value, each after its count of characters; the table inside a line the same way. Written here apart from the gate's
  // recordLineHash. The keys are read through Reflect.ownKeys, so a key that is not enumerable is in it; JSON would leave it out.
  const ownHash=line=>{
    const hash=createHash('sha256'),feed=text=>hash.update(text,'utf16le');
    const put=o=>{
      const names=Reflect.ownKeys(o);feed('{'+names.length+':');
      for(const name of names){
        const v=Object.getOwnPropertyDescriptor(o,name).value,text=typeof v==='number'?(Object.is(v,-0)?'-0':String(v)):v;
        feed(name.length+':'+name+'=');
        if(typeof v==='string')feed('words '+text.length+':'+text);else if(typeof v==='number')feed('number '+text.length+':'+text);else put(v);
        feed(';');
      }
      feed('}');
    };
    put(line);return hash.digest('hex');
  };
  const printed=(name,values)=>values.map((value,i)=>'Record line loaded: '+name+' line '+(i+1)+' of '+values.length+', SHA-256 '+value+' over its own keys, names and values');
  // A loaded record is a frozen list, its parent the plain list's, of frozen plain objects, their parent the plain object's, whose
  // own properties are all enumerable plain values under the record's keys: strings and numbers, and under config a frozen table of
  // strings. A getter, a proxy, a key that is not enumerable, another key, another kind of value or another parent is a fault. So is
  // a key of the record that a line does not hold and that yet gives a value when it is read: it would come from the parent.
  const loadedFaults=(name,record)=>{
    const faults=[];
    const data=(o,allowed,where)=>{
      if(o===null||typeof o!=='object'||types.isProxy(o)||Object.getPrototypeOf(o)!==Object.prototype||!Object.isFrozen(o)){faults.push(where+': not a frozen plain object');return;}
      for(const k of Reflect.ownKeys(o)){
        const d=Object.getOwnPropertyDescriptor(o,k);
        if(typeof k!=='string'||(allowed&&!allowed.includes(k)))faults.push(where+': a key the record does not have, '+String(k));
        else if(d.enumerable!==true)faults.push(where+'.'+k+': not enumerable');
        else if(!('value' in d))faults.push(where+'.'+k+': not a plain value');
        else if(allowed&&k==='config')data(d.value,null,where+'.config');
        else if(!(typeof d.value==='string'||(allowed&&typeof d.value==='number'&&Number.isFinite(d.value))))faults.push(where+'.'+k+': not a string'+(allowed?' or a number':''));
      }
      for(const k of allowed??[])if(!Object.hasOwn(o,k)&&o[k]!==undefined)faults.push(where+'.'+k+': read from the parent, the line does not hold it');
    };
    if(!Array.isArray(record)||types.isProxy(record)||Object.getPrototypeOf(record)!==Array.prototype||!Object.isFrozen(record)||Reflect.ownKeys(record).length!==record.length+1){faults.push(name+': not a frozen list of lines and no more');return faults;}
    for(let i=0;i<record.length;i++){
      const d=Object.getOwnPropertyDescriptor(record,String(i));
      if(!d||!('value' in d))faults.push(name+' line '+(i+1)+': not a plain value of the list');else data(d.value,keys[name],name+' line '+(i+1));
    }
    return faults;
  };
  // The file is loaded by node itself from its text, with its three local imports named by their full addresses. Nothing is written to disk.
  const load=t=>import('data:text/javascript;base64,'+Buffer.from(t.replace(/(from\s*')(\.\/[^'\n]+)(')/g,(all,a,p,c)=>a+pathToFileURL(resolve('tools',p)).href+c)).toString('base64'));
  let marks=0;
  // Every fault of a check file's text against what is held. The last step proves that the source found is the declaration that
  // loads: a mark is written into every reason of the source found, the marked text is loaded, and every loaded line must carry the mark.
  // A record whose text stands in a comment while another spelling of it loads fails there, whatever the other steps say.
  const faultsOf=async(t,want)=>{
    const faults=[],mark='mark-'+(++marks)+'-'+sha256(t).slice(0,12);let marked=t;
    for(const name of Object.keys(want)){
      const stands=count(t,name);if(stands!==want[name].name)faults.push(name+': the name stands '+stands+' times in the file, not '+want[name].name);
      const found=cut(t,name);if(!found){faults.push(name+': not found once as it is written');continue;}
      const lines=linesOf(found.block);if(lines.length!==want[name].lines.length)faults.push(name+': '+lines.length+' lines in the source, not '+want[name].lines.length);
      lines.forEach((line,i)=>{if(sha256(line)!==want[name].lines[i]?.source)faults.push(name+' line '+(i+1)+': the source differs');});
      const rest=left(found.block,name);if(rest!=='')faults.push(name+': the source holds more than data, '+rest.slice(0,40));
      const pieces=found.block.split('reason:\'');if(pieces.length-1!==lines.length)faults.push(name+': '+(pieces.length-1)+' reasons in '+lines.length+' lines of source');
      const again=cut(marked,name);marked=again.before+pieces.join('reason:\''+mark+' ')+again.after;
    }
    let loaded,loadedMarked;
    try{loaded=await load(t);loadedMarked=await load(marked);}catch(e){faults.push('the file does not load: '+String(e.message).slice(0,80));return faults;}
    for(const name of Object.keys(want)){
      const record=loaded[name],other=loadedMarked[name],before=faults.length;faults.push(...loadedFaults(name,record));if(faults.length>before)continue;
      if(record.length!==want[name].lines.length)faults.push(name+': '+record.length+' lines loaded, not '+want[name].lines.length);
      record.forEach((line,i)=>{if(ownHash(line)!==want[name].lines[i]?.value)faults.push(name+' line '+(i+1)+': the loaded value differs');});
      // The marked record is held to the same rule of plain data, and every line of it by its hash over its own keys.
      const live=loadedFaults(name,other).length===0&&other.length===record.length&&record.every((line,i)=>ownHash(other[i])===ownHash({...line,reason:mark+' '+line.reason}));
      if(!live)faults.push(name+': the source found is not the declaration that loads');
    }
    return faults;
  };
  it('every line of both records, older and in force, by its loaded value and by its source, one pair of hashes for each line; the line in force field by field with no other key; each record\'s name counted; the source found is the declaration that loads; a record holds data only',async()=>{
    // The file as it stands: names counted, every line by its source and by the value node loads from that source, data only, and the source found is the one that loads.
    expect(await faultsOf(source,held)).toEqual([]);
    // The layout line in force. Its own keys are named first, all of them, so that the spread below leaves none out.
    const layout=layoutRecord.at(-1),{reason:layoutReason,...layoutFigures}=layout;
    expect(Reflect.ownKeys(layout)).toEqual(['judge','head','auditSha256','auditBytes','fileBytes','windowSeconds','wallSeconds','cores','platform','node','judgePin','passed','failed','unproven','notApplicable','reason']);expect(Object.keys(layout)).toEqual(Reflect.ownKeys(layout));
    expect(layoutFigures).toStrictEqual({judge:'8896e311798a581adc7e0acc98c99d874828f925',head:'a4beeab0db20f9eca0554592e4052fbd911936f5',auditSha256:'da7b0104f9da2320e153c8f93bc867e5993637254558cc933d7bd65daf24f5e6',auditBytes:5300202,fileBytes:574564075,windowSeconds:3589.785,wallSeconds:3590.693,cores:4,platform:'linux',node:'v20.20.2',judgePin:'eab29dee487535db27c7dcd4ebd66ea3b59add29938174e1dfb48f47568af45f',passed:45,failed:191,unproven:1436,notApplicable:0});
    expect({characters:layoutReason.length,sha256:sha256(layoutReason)}).toEqual({characters:1753,sha256:'2a3821b099964cd6676fd18d2db74b9ce9e36a83a430c277470ffbbf1f809cb1'});
    // The test line in force.
    const test=skippedRecord.at(-1),{reason:testReason,config,...testFigures}=test;
    expect(Reflect.ownKeys(test)).toEqual(['skipped','ran','commit','script','config','reason']);expect(Object.keys(test)).toEqual(Reflect.ownKeys(test));
    expect(Reflect.ownKeys(config)).toEqual(['tools/first-heart-assets.mjs','tools/first-site-document.mjs','tools/hosted-heart.mjs','tools/pack-heart-fields.mjs','vite.config.ts','vitest.config.ts']);expect(Object.keys(config)).toEqual(Reflect.ownKeys(config));
    expect(testFigures).toStrictEqual({skipped:95,ran:1309,commit:'504efe973b82c5e501bb6b7fece2f16fca917ced',script:'vitest run'});
    expect({...config}).toStrictEqual({
      'tools/first-heart-assets.mjs':'c659cccd0c8f775fa7afb283810ac17b1602c4fb88599b4f47bf8b4329a737d3',
      'tools/first-site-document.mjs':'ce7d68ab5b8fa90a072c99dc82dca87a6c70459e16287171c624e4347d60084d',
      'tools/hosted-heart.mjs':'df4967454cdca42af21b12e5757b6e2cfd5a0a4c656bb946eda3a42746f1b154',
      'tools/pack-heart-fields.mjs':'1efa7fd4c795003d9286a04cb620068b54697168b549e35ba43a2236c70ec855',
      'vite.config.ts':'3828c3b18f95303a0fb88a78ec4746bf3d065fdb5d803bbda3f02be17efbd92e',
      'vitest.config.ts':'884c474c47d65e13269b1e21d3d5d503b1254478dc8fe7073605d223d7ca27eb'});
    expect({characters:testReason.length,sha256:sha256(testReason)}).toEqual({characters:1322,sha256:'493e57cb50764ce4f25c34e3f40b7aacb5c7ed3413b5092022560235de70273e'});
    // What those figures make the gate ask and accept.
    const needs=layoutNeeds(layoutRecord,{cores:4,platform:'linux'});
    expect({minutes:needs.minutes,bytes:needs.bytes,skipped:skippedLimit(skippedRecord),ran:suiteRecord(skippedRecord).ran}).toEqual({minutes:120,bytes:1159728554,skipped:95,ran:1309});
    // Every line by the value this test file itself loaded, and that value is data and nothing else.
    for(const [name,record] of [['layoutRecord',layoutRecord],['skippedRecord',skippedRecord]]){
      expect({name,faults:loadedFaults(name,record)}).toEqual({name,faults:[]});
      const values=held[name].lines.map(line=>line.value);
      expect({name,values:record.map(line=>ownHash(line))}).toEqual({name,values});
      // The gate's own hash is the same hash, and the gate's printed lines carry it: which record, which line, and the hash.
      expect({name,values:record.map(line=>gateCheck.recordLineHash(line))}).toEqual({name,values});
      expect({name,...gateCheck.recordLinesLoaded(name,record)}).toEqual({name,lines:printed(name,values),fault:null});
    }
    // The gate prints those lines in its run, straight after the layout figures and before the first check line.
    {
      const run=fakeRun({record:skippedRecord,layout:layoutRecord}),figures=run.prints.findIndex(line=>line.startsWith('Layout judge figures: '));
      const lines=[...printed('layoutRecord',held.layoutRecord.lines.map(line=>line.value)),...printed('skippedRecord',held.skippedRecord.lines.map(line=>line.value))];
      expect(figures).toBeGreaterThan(0);expect(run.prints.slice(figures+1,figures+1+lines.length)).toEqual(lines);
      expect(run.prints[figures+1+lines.length]).toMatch(/: build — /);expect(run.prints.filter(line=>line.startsWith('Record line')).length).toBe(lines.length);
      const standIn=fakeRun(),at=standIn.prints.findIndex(line=>line.startsWith('Layout judge figures: '));
      expect(standIn.ok).toBe(true);
      expect(standIn.prints.slice(at+1,at+3)).toEqual([...printed('layoutRecord',[ownHash(standInLayout[0])]),...printed('skippedRecord',[ownHash(standInSuite[0])])]);
      expect(fakeRun({layout:[]}).prints).toContain('Record lines loaded: layoutRecord holds no line');
    }
    // The reading of "data only" bites: each of these, put in place of the passed cells of the layout line in force, leaves something.
    const real=cut(source,'layoutRecord').block,was='passed:45,',at=real.lastIndexOf(was);expect(at).toBeGreaterThan(0);
    for(const cheat of ['passed:45+0,','passed:45.0,','passed:0x2d,','passed:(45),','passed:[45][0],','passed:45,extra:1,','get passed(){return 45;},','passed:Number(\'45\'),',
      'passed:\'45\'-0,','passed:`45`,','passed:"45",','passed:45/*x*/,','passed:45,...more,','passed:failed,','passed:1e2,'])
      expect({cheat,left:left(real.slice(0,at)+cheat+real.slice(at+was.length),'layoutRecord')!==''}).toEqual({cheat,left:true});
    // The loaded value bites: a getter, a line that is not frozen, another key, a value that is not a string or a number.
    const copy=()=>layoutRecord.map(line=>({...line})),frozen=lines=>Object.freeze(lines.map(line=>Object.freeze(line)));
    expect(loadedFaults('layoutRecord',frozen(copy()))).toEqual([]);
    const getter=copy();Object.defineProperty(getter[0],'passed',{get(){return 0;},enumerable:true});
    const more=copy();more[1].extra=1;const other=copy();other[2].failed=[191];const proxy=copy();proxy[0]=new Proxy(Object.freeze(proxy[0]),{});
    expect(loadedFaults('layoutRecord',frozen(getter))).toEqual(['layoutRecord line 1.passed: not a plain value']);
    expect(loadedFaults('layoutRecord',frozen(more))).toEqual(['layoutRecord line 2: a key the record does not have, extra']);
    expect(loadedFaults('layoutRecord',frozen(other))).toEqual(['layoutRecord line 3.failed: not a string or a number']);
    expect(loadedFaults('layoutRecord',Object.freeze(proxy.map((line,i)=>i?Object.freeze(line):line)))).toEqual(['layoutRecord line 1: not a frozen plain object']);
    expect(loadedFaults('layoutRecord',Object.freeze(copy()))).toHaveLength(layoutRecord.length);expect(loadedFaults('layoutRecord',copy().map(line=>Object.freeze(line)))).toEqual(['layoutRecord: not a frozen list of lines and no more']);
    // The reader's second attack (G7, on e4b0331) and its kin, on the loaded value: a key that is not enumerable, which JSON does not
    // write and a spread does not copy; a key that is a symbol; a list or a line whose parent is not the plain one; a line that is a
    // getter of the list; a key that no line holds and every line gives, because the plain parent was given it.
    const last=layoutRecord.length,cs='c'.repeat(64),sign=Symbol('passPin');
    const hiddenKey=copy();Object.defineProperty(hiddenKey[last-1],'passPin',{value:cs});
    expect({json:JSON.stringify(hiddenKey[last-1])===JSON.stringify(layout),spread:Object.keys({...hiddenKey[last-1]}).includes('passPin'),read:hiddenKey[last-1].passPin}).toEqual({json:true,spread:false,read:cs});
    expect(ownHash(hiddenKey[last-1])).not.toBe(held.layoutRecord.lines[last-1].value);
    expect(loadedFaults('layoutRecord',frozen(hiddenKey))).toEqual(['layoutRecord line '+last+'.passPin: not enumerable']);
    const hiddenOther=copy();Object.defineProperty(hiddenOther[0],'extra',{value:1});
    expect(loadedFaults('layoutRecord',frozen(hiddenOther))).toEqual(['layoutRecord line 1: a key the record does not have, extra']);
    const signed=copy();signed[1][sign]=cs;
    expect(loadedFaults('layoutRecord',frozen(signed))).toEqual(['layoutRecord line 2: a key the record does not have, Symbol(passPin)']);
    const setter=copy();Object.defineProperty(setter[0],'passed',{set(v){},enumerable:true});
    expect(loadedFaults('layoutRecord',frozen(setter))).toEqual(['layoutRecord line 1.passed: not a plain value']);
    expect(loadedFaults('layoutRecord',Object.freeze(Object.setPrototypeOf(copy().map(line=>Object.freeze(line)),Object.create(Array.prototype))))).toEqual(['layoutRecord: not a frozen list of lines and no more']);
    const child=copy();child[last-1]=Object.setPrototypeOf(child[last-1],Object.freeze({passPin:cs}));
    expect(loadedFaults('layoutRecord',frozen(child))).toEqual(['layoutRecord line '+last+': not a frozen plain object']);
    const bare=copy();bare[0]=Object.setPrototypeOf(bare[0],null);
    expect(loadedFaults('layoutRecord',frozen(bare))).toEqual(['layoutRecord line 1: not a frozen plain object']);
    const got=copy().map(line=>Object.freeze(line)),first=got[0];Object.defineProperty(got,'0',{get(){return first;},enumerable:true});
    expect(loadedFaults('layoutRecord',Object.freeze(got))[0]).toBe('layoutRecord line 1: not a plain value of the list');
    const lack=layoutRecord.map((line,i)=>Object.hasOwn(line,'passPin')?0:i+1).filter(Boolean);expect(lack).toContain(last);
    let fromParent,gateOnParent;
    try{
      Object.defineProperty(Object.prototype,'passPin',{value:cs,configurable:true});
      fromParent=loadedFaults('layoutRecord',layoutRecord);
      try{gateCheck.recordLineHash(layout);gateOnParent='a hash';}catch(e){gateOnParent=e.message;}
    }finally{delete Object.prototype.passPin;}
    expect('passPin' in {}).toBe(false);
    expect(fromParent).toEqual(lack.map(n=>'layoutRecord line '+n+'.passPin: read from the parent, the line does not hold it'));
    expect(gateOnParent).toBe('the parent of every plain object holds a key that is not the language\'s, passPin, which a line would give when read');
    // The gate refuses each kind itself: the fault is printed in the hash's place, the other lines still print their hashes, and the
    // check that the record belongs to is a HOLD and is not started. One form of each kind, on the stand-in records of these tests.
    const plain=standInLayout[0],other2=Object.freeze({...plain,head:'a'.repeat(40)}),h=line=>ownHash(line);
    const kinds={
      'a key that is not enumerable':[()=>Object.defineProperty({...plain},'passPin',{value:cs}),'the line, key passPin, is not enumerable'],
      'a key that is a symbol':[()=>({...plain,[sign]:cs}),'the line holds a key that is not a name'],
      'a getter':[()=>Object.defineProperty({...plain},'passed',{get(){return 1500;},enumerable:true}),'the line, key passed, is not a plain value'],
      'a setter':[()=>Object.defineProperty({...plain},'passed',{set(v){},enumerable:true}),'the line, key passed, is not a plain value'],
      'a Proxy':[()=>new Proxy({...plain},{}),'the line is not a plain object'],
      'a parent that is not the plain one':[()=>Object.setPrototypeOf({...plain},{passPin:cs}),'the line is not a plain object'],
      'no parent':[()=>Object.setPrototypeOf({...plain},null),'the line is not a plain object'],
      'a value that is neither words nor a number':[()=>({...plain,failed:[0]}),'the line, key failed, is not a plain object'],
      'a number that is not finite':[()=>({...plain,wallSeconds:Infinity}),'the line, key wallSeconds, is not a finite number'],
    };
    for(const [kind,[make,words]] of Object.entries(kinds)){
      const bad=Object.freeze(make());
      expect({kind,...gateCheck.recordLinesLoaded('layoutRecord',Object.freeze([other2,bad]))}).toEqual({kind,
        lines:['Record line loaded: layoutRecord line 1 of 2, SHA-256 '+h(other2)+' over its own keys, names and values','Record line loaded: layoutRecord line 2 of 2, no hash: '+words],
        fault:'layoutRecord line 2 of 2 is not plain data: '+words});
    }
    // In the gate's run: a line in force that reads well and is not plain data. Without the refusal the gate would print the figures
    // and, for the hidden key, the sentence "ran on other judge files", which the record does not hold.
    {
      const hiddenLine=Object.freeze(Object.defineProperty({...plain},'passPin',{value:cs})),words='layoutRecord line 1 of 1 is not plain data: the line, key passPin, is not enumerable';
      expect(layoutNeeds([hiddenLine],{cores:4,platform:'linux'}).line).toContain('ran on other judge files ('+cs+')');
      const run=fakeRun({layout:Object.freeze([hiddenLine])});
      expect(run.ok).toBe(false);expect(run.prints.some(line=>line.includes('ran on other judge files'))).toBe(false);
      expect(run.prints).toContain('Layout judge figures: none; '+words+'. layoutcheck will not be started');
      expect(run.prints).toContain('Record line loaded: layoutRecord line 1 of 1, no hash: the line, key passPin, is not enumerable');
      expect(run.prints).toContain(printed('skippedRecord',[ownHash(standInSuite[0])])[0]);
      expect(run.line('layoutcheck')).toBe('HOLD: layoutcheck — npm run layoutcheck -- --out=out/work/test-unique/layoutcheck — not started: '+words);
      expect(run.calls.map(c=>c.n)).toEqual(commands.filter(n=>n!=='layoutcheck'));expect(run.folders).toEqual([]);
      const hiddenSuite=Object.freeze(Object.defineProperty({...standInSuite[0]},'commit',{value:head})),suiteWords='skippedRecord line 1 of 1 is not plain data: the line, key commit, is not enumerable';
      const held2=fakeRun({record:Object.freeze([hiddenSuite])});
      expect(held2.ok).toBe(false);expect(held2.line('test')).toBe('HOLD: test — npm test -- --allowOnly=false — not started: '+suiteWords);
      expect(held2.prints).toContain('Record line loaded: skippedRecord line 1 of 1, no hash: the line, key commit, is not enumerable');
      expect(held2.calls.map(c=>c.n)).toEqual(commands.filter(n=>n!=='test'));
      for(const [list,words2] of [[new Proxy([plain],{}),'it is not a plain list'],[Object.setPrototypeOf([plain],Object.create(Array.prototype)),'it is not a plain list'],[Object.assign([plain],{extra:1}),'the list holds other keys than its lines'],[{0:plain,length:1},'it is not a plain list']])
        expect(gateCheck.recordLinesLoaded('layoutRecord',list)).toEqual({lines:['Record lines loaded: none of layoutRecord: '+words2],fault:'layoutRecord was not read as a record: '+words2});
    }
    // The reader's decoy (G7, on 28d9c72), on a short file that holds the two records and nothing else. The record's text as it is held
    // stands in a comment; the record that loads opens with one more space, has a figure of its oldest line altered and code in the
    // line in force. Three things refuse it, each alone: the count of the name, the loaded value of the altered line, and the mark.
    const layoutBlock=real,testBlock=cut(source,'skippedRecord').block,close='\n]);\n';expect((layoutBlock+testBlock).includes('*/')).toBe(false);
    const short=opening('layoutRecord')+layoutBlock+close+opening('skippedRecord')+testBlock+close;
    const once={layoutRecord:{...held.layoutRecord,name:1},skippedRecord:{...held.skippedRecord,name:1}};
    expect(await faultsOf(short,once)).toEqual([]);
    const coded=layoutBlock.slice(0,at)+'passed:(globalThis.gateDecoyRan=45),'+layoutBlock.slice(at+was.length),oldest=coded.indexOf('failed:');
    const altered=coded.slice(0,oldest)+'failed:1'+coded.slice(oldest+'failed:'.length);expect(altered).not.toBe(coded);
    const comment='/*\n'+opening('layoutRecord')+layoutBlock+close+'*/\n',rest=opening('skippedRecord')+testBlock+close;
    delete globalThis.gateDecoyRan;
    expect(await faultsOf(comment+'export const layoutRecord =Object.freeze([\n'+altered+close+rest,once)).toEqual([
      'layoutRecord: the name stands 2 times in the file, not 1','layoutRecord line 1: the loaded value differs','layoutRecord: the source found is not the declaration that loads']);
    expect(globalThis.gateDecoyRan).toBe(45);
    // The same decoy with nothing altered but the code in the line in force, and the name that loads spelled with an escape, so that the
    // count of the name and every loaded value are as held: the mark alone refuses it.
    expect(await faultsOf(comment+'export const layoutRecor\\u0064=Object.freeze([\n'+coded+close+rest,once)).toEqual(['layoutRecord: the source found is not the declaration that loads']);
    // And the plain cases on the short file: a figure altered in an older line, a key added, code in a line, each in the record that loads.
    expect(await faultsOf(opening('layoutRecord')+altered.replace('passed:(globalThis.gateDecoyRan=45),',was)+close+rest,once)).toEqual(['layoutRecord line 1: the source differs','layoutRecord line 1: the loaded value differs']);
    expect(await faultsOf(opening('layoutRecord')+coded+close+rest,once)).toEqual(['layoutRecord line '+layoutRecord.length+': the source differs','layoutRecord: the source holds more than data, (globalThis.gateDecoyRan=)']);
    delete globalThis.gateDecoyRan;
    // The reader's second attack as a file, in the gate author's own form of it, on the short file. The record's text is not
    // touched. One line of code above it gives Object.freeze another meaning, and through it the line in force gains a key it does
    // not hold, passPin, not enumerable. The source is as held, the name is counted as held and the mark is carried: the loaded
    // value alone refuses it, by the key that is not enumerable. The second form gives the key to the plain parent instead.
    const hide='const plainFreeze=Object.freeze;Object.freeze=o=>plainFreeze(o&&o.head===\''+layout.head+'\'?Object.defineProperty(o,\'passPin\',{value:\'c\'.repeat(64)}):o);\n';
    const lend='Object.defineProperty(Object.prototype,\'passPin\',{value:\'c\'.repeat(64),configurable:true});\n';
    const freeze=Object.freeze;let hidden,lent,module;
    try{hidden=await faultsOf(hide+short,once);module=await load(hide+short);}finally{Object.freeze=freeze;}
    try{lent=await faultsOf(lend+short,once);}finally{delete Object.prototype.passPin;}
    expect(Object.freeze).toBe(freeze);expect('passPin' in {}).toBe(false);
    expect(hidden).toEqual(['layoutRecord line '+last+'.passPin: not enumerable']);
    const gained=module.layoutRecord.at(-1);
    expect({json:JSON.stringify(gained)===JSON.stringify(layout),read:gained.passPin,own:Reflect.ownKeys(gained).length-Reflect.ownKeys(layout).length}).toEqual({json:true,read:cs,own:1});
    expect(gateCheck.recordLinesLoaded('layoutRecord',module.layoutRecord).fault).toBe('layoutRecord line '+last+' of '+last+' is not plain data: the line, key passPin, is not enumerable');
    expect(lent).toEqual(lack.map(n=>'layoutRecord line '+n+'.passPin: read from the parent, the line does not hold it'));
  });
  // THE SHORT LINE, STARTED BY A TEST (the lead's ruling of December 5, 2026, 6:25 AM MT). Limit 16 is held by procedure: the
  // reader runs the short line of tools/PHASE-TWO-GATE.md under plain node and compares the nine printed hashes with the table
  // above. This test does the same at every run of the tests: it takes that line from the document, starts it with the node that
  // runs the tests, in a child whose environment holds PATH and nothing else, so no word of the test runner is in it, and holds the
  // nine printed lines against the table. It narrows the limit and does not close it. It catches code in a gate file that asks for
  // the runner through the environment, the form of the trial that the document tells. It does not catch code that tells this
  // child from the gate's real run another way: by its parent, by how it was started, by the clock, by a file. The procedure stands.
  it('the short line of PHASE-TWO-GATE.md, started by this test under plain node with no word of the test runner in the child\'s environment, prints the nine hashes of the table; a table line changed by one character does not match (it narrows limit 16 and does not close it)',()=>{
    const found=readFileSync('tools/PHASE-TWO-GATE.md','utf8').split('\n').filter(line=>line.startsWith('node -e "'));
    expect(found.length).toBe(1);
    const script=/^node -e "(.*)"$/.exec(found[0])?.[1]??'';
    // Between its double quotes the line holds nothing a shell would change, so the child gets the words a reader's shell would give.
    expect([script.length>0,/["\\$!]/.test(script),script.includes(String.fromCharCode(96))]).toEqual([true,false,false]);
    const env={PATH:process.env.PATH},child=code=>execFileSync(process.execPath,['-e',code],{env,encoding:'utf8',timeout:120000,stdio:['ignore','pipe','pipe']});
    // What the child sees of the runner: nothing. Under the runner the same question finds it.
    const question='console.log(JSON.stringify([Object.keys(process.env),typeof process.send]))';
    expect(child(question)).toBe('[["PATH"],"undefined"]\n');expect(Object.hasOwn(process.env,'VITEST')).toBe(true);
    const lines=child(script).split('\n');expect(lines.pop()).toBe('');
    const table=t=>[...printed('layoutRecord',t.layoutRecord.lines.map(line=>line.value)),...printed('skippedRecord',t.skippedRecord.lines.map(line=>line.value))];
    expect(lines.length).toBe(9);expect(lines).toEqual(table(held));
    // One character of one line of the table, each of the nine in turn: the printed lines are not that table.
    for(const name of ['layoutRecord','skippedRecord'])for(let i=0;i<held[name].lines.length;i++){
      const other=structuredClone(held),was=other[name].lines[i].value;other[name].lines[i].value=was.slice(0,-1)+(was.endsWith('0')?'1':'0');
      expect({name,line:i+1,same:JSON.stringify(lines)===JSON.stringify(table(other))}).toEqual({name,line:i+1,same:false});
    }
  });
  // THE READER'S FOUR SMALL THINGS on b870381 (the lead's mails of December 5, 2026, 6:03 and 6:25 AM MT). The reader's own words did
  // not reach the gate's author; the lead's four labels did, and each place was read in the check file from its label.
  // 1. "The hash check does not require the frozen line." A line that is not frozen can be given other figures after its hash is
  //    printed and before the gate reads it. A line, the one table inside it and the list must each be frozen, or there is no hash
  //    and the check that the record belongs to is a HOLD and is not started.
  // 2. "Lines 875 to 878": the gate read the layout record for its figures before it had asked whether the record was plain data.
  //    A getter in a line was called, and a list that is a Proxy was asked for its length. Now the record is judged first, and a
  //    record with a fault is not read again: no getter is called and no trap is entered.
  // 3. "The order at line 896": for the suite the gate held the record against the package's script and the config files before it
  //    asked for the record's fault. Now the fault is asked for first; a getter in a suite line is not called.
  // 4. "A double comma at line 163": a fault at a key inside the table of a line was named "the line, key config,, key extra,".
  //    It is named "the line, key config, key extra," now.
  // All are held at once, so that a failure prints every one of them.
  it('a record line, the table inside it or a list that is not frozen has no hash; a record that is not plain data is not read by the gate again, no getter called and no trap entered; a fault inside a table is named with single commas (the reader\'s four small things)',()=>{
    const plain=standInLayout[0],suite=standInSuite[0],load=(name,list)=>gateCheck.recordLinesLoaded(name,list);
    const layoutHold='HOLD: layoutcheck — npm run layoutcheck -- --out=out/work/test-unique/layoutcheck — not started: ',suiteHold='HOLD: test — npm test -- --allowOnly=false — not started: ';
    let reads=0,traps=0;
    const counting=from=>Object.freeze(Object.defineProperties({},Object.fromEntries(Reflect.ownKeys(from).map(k=>[k,{get(){reads++;return from[k];},enumerable:true}]))));
    const watched=new Proxy([plain],Object.fromEntries(['get','has','ownKeys','getOwnPropertyDescriptor','getPrototypeOf'].map(trap=>[trap,(...a)=>{traps++;return Reflect[trap](...a);}])));
    const got={},want={};
    // 1. Frozen.
    got.line=load('layoutRecord',Object.freeze([{...plain}]));
    want.line={lines:['Record line loaded: layoutRecord line 1 of 1, no hash: the line is not frozen'],fault:'layoutRecord line 1 of 1 is not plain data: the line is not frozen'};
    got.table=load('skippedRecord',Object.freeze([Object.freeze({...suite,config:{...suite.config}})]));
    want.table={lines:['Record line loaded: skippedRecord line 1 of 1, no hash: the line, key config, is not frozen'],fault:'skippedRecord line 1 of 1 is not plain data: the line, key config, is not frozen'};
    got.list=load('layoutRecord',[plain]);
    want.list={lines:['Record lines loaded: none of layoutRecord: the list is not frozen'],fault:'layoutRecord was not read as a record: the list is not frozen'};
    got.frozen=[load('layoutRecord',standInLayout).fault,load('skippedRecord',standInSuite).fault];want.frozen=[null,null];
    const loose=fakeRun({layout:Object.freeze([{...plain}])}),open=[plain],openRun=fakeRun({layout:open,layoutAsItIs:true});
    got.lineInTheRun=[loose.ok,loose.line('layoutcheck'),loose.calls.map(c=>c.n)];got.listInTheRun=[Object.isFrozen(open),openRun.ok,openRun.line('layoutcheck'),openRun.calls.map(c=>c.n)];
    want.lineInTheRun=[false,layoutHold+'layoutRecord line 1 of 1 is not plain data: the line is not frozen',commands.filter(n=>n!=='layoutcheck')];want.listInTheRun=[false,false,layoutHold+'layoutRecord was not read as a record: the list is not frozen',commands.filter(n=>n!=='layoutcheck')];
    // 2. The layout record is not read after its fault is found.
    const getters=fakeRun({layout:Object.freeze([counting(plain)])});
    got.layoutGetters={ok:getters.ok,reads,line:getters.line('layoutcheck'),started:getters.calls.map(c=>c.n)};
    want.layoutGetters={ok:false,reads:0,line:layoutHold+'layoutRecord line 1 of 1 is not plain data: the line, key judge, is not a plain value',started:commands.filter(n=>n!=='layoutcheck')};
    const proxy=fakeRun({layout:watched});
    got.layoutProxy={ok:proxy.ok,traps,line:proxy.line('layoutcheck'),started:proxy.calls.map(c=>c.n)};
    want.layoutProxy={ok:false,traps:0,line:layoutHold+'layoutRecord was not read as a record: it is not a plain list',started:commands.filter(n=>n!=='layoutcheck')};
    // 3. The suite's record is asked for its fault first.
    reads=0;const suiteGetters=fakeRun({record:Object.freeze([counting(suite)])});
    got.suiteGetters={ok:suiteGetters.ok,reads,line:suiteGetters.line('test')};
    want.suiteGetters={ok:false,reads:0,line:suiteHold+'skippedRecord line 1 of 1 is not plain data: the line, key skipped, is not a plain value'};
    // A line with a fault that also names another script: the fault's words, not the script's.
    got.suiteOrder=fakeRun({record:Object.freeze([Object.freeze(Object.defineProperty({...suite,script:'vitest run --changed'},'commit',{value:head}))])}).line('test');
    want.suiteOrder=suiteHold+'skippedRecord line 1 of 1 is not plain data: the line, key commit, is not enumerable';
    // 4. One comma.
    got.commas=load('skippedRecord',Object.freeze([Object.freeze({...suite,config:Object.freeze(Object.defineProperty({...suite.config},'extra',{value:'c'.repeat(64)}))})])).fault;
    want.commas='skippedRecord line 1 of 1 is not plain data: the line, key config, key extra, is not enumerable';
    expect(got).toEqual(want);
  });
  // THE CODE OUTSIDE THE RECORDS IS PINNED (the lead's orders of December 5, 2026, 4:40 AM and 4:50 AM MT). No test of text holds code
  // that asks where it runs. What holds is that the code of tools/phase-two-check.mjs is, piece for piece, the code a reader has
  // read. The rule is the reader's, in his words, made here a second time:
  // 1. The bytes of tools/phase-two-check.mjs, read as UTF-8. The reader takes them from git at the commit; this test reads the
  //    file that it loads, which in a clean checkout holds the same bytes (the gate's line on tracked files holds that).
  // 2. Split at every line feed and at nothing else. The file ends in a line feed, so the last piece is empty; it is kept and counted.
  // 3. A record block begins at a line that is exactly "export const layoutRecord=Object.freeze([" or exactly
  //    "export const skippedRecord=Object.freeze([", the whole line, no space before or after.
  // 4. It ends at the first later line that is exactly "]);". Both end lines belong to the block.
  // 5. Each block, whole, is put out as one piece: "<<record layoutRecord>>" or "<<record skippedRecord>>". The two blocks count as two.
  // 6. A whole-line comment is a line, outside a block, whose first characters after any white space are two slashes. It is dropped.
  // 7. Everything else is kept as it is: blank lines; a comment after code on the same line; a slash-star comment, kept as code.
  // 8. The kept pieces are joined with one line feed between them, nothing added at the end. SHA-256 of that text as UTF-8.
  // 9. The count is the number of kept pieces, the two marker pieces and the empty last piece among them.
  // Where the rule is weak, in the reader's words: JavaScript also ends a line at a carriage return alone, at U+2028 and at U+2029,
  // so a line that starts with two slashes and holds one of the three is a comment to the rule and code to node; and a backtick, a
  // backslash at the end of a line or a slash-star can make a later line that looks like a comment mean something else. So the
  // file holds none of the first five, and slash-star twice, each inside a string in single quotes (the words
  // src/engine/*.node-test.mjs), in the kept pieces numbered below (numbered among the kept pieces, since a line's number in
  // the file moves with every comment added).
  // A commit that changes the code changes these figures in the same commit and says so in its message; the reader reads each
  // changed line. At e4b0331, a4beeab and 28d9c72 the figures were 604 pieces and 5749563aded2989d4f74f04f4366b969e4bedeb94898ce422d4b288fb72a3759.
  const codeOf=text=>{
    const kept=[];let block=null;
    for(const line of text.split('\n')){
      if(block){if(line===']);')block=null;continue;}
      const open=/^export const (layoutRecord|skippedRecord)=Object\.freeze\(\[$/.exec(line);
      if(open){block=open[1];kept.push('<<record '+open[1]+'>>');continue;}
      if(/^\s*\/\//.test(line))continue;
      kept.push(line);
    }
    const count=mark=>text.split(mark).length-1;
    return {pieces:kept.length,sha256:sha256(Buffer.from(kept.join('\n'),'utf8')),closed:block===null,carriageReturns:count('\r'),lineSeparators:count('\u2028'),paragraphSeparators:count('\u2029'),
      backticks:count(String.fromCharCode(96)),backslashEnds:text.split('\n').filter(line=>line.endsWith('\\')).length,slashStar:count('/*'),slashStarOutsideQuotes:kept.filter(line=>line.replace(/'(?:[^'\\\n]|\\.)*'/g,'').includes('/*')).length,slashStarPieces:kept.map((line,i)=>line.includes('/*')?i+1:0).filter(Boolean)};
  };
  it('the code of the check file outside whole-line comments and the two record blocks is pinned by its count of pieces and its SHA-256; no line end but the line feed, no backtick, no backslash at a line\'s end, slash-star only in two quoted places',()=>{
    const pin={pieces:738,sha256:'907bf1f850860fe0bae180f29e971d2a21eb6639636e2af7190753eb5133816e',closed:true,carriageReturns:0,lineSeparators:0,paragraphSeparators:0,backticks:0,backslashEnds:0,slashStar:2,slashStarOutsideQuotes:0,slashStarPieces:[15,158]};
    expect(codeOf(source)).toEqual(pin);
    // The rule on a short text, piece by piece.
    const small='a=1;\n// said\n  // said again\n\nexport const layoutRecord=Object.freeze([\n  x,\n]);\nb=2; // kept\n';
    expect(codeOf(small)).toMatchObject({pieces:5,sha256:sha256('a=1;\n\n<<record layoutRecord>>\nb=2; // kept\n'),closed:true});
    // It bites and it lets pass what it should. A line of code above the layout record, as in both of the reader's attacks: refused.
    const at=source.indexOf('export const layoutRecord=Object.freeze([\n');expect(at).toBeGreaterThan(0);
    const above=line=>source.slice(0,at)+line+source.slice(at);
    for(const line of ['if(!process[\'env\'][\'VITEST\'])Object.freeze=o=>o;\n','Object.freeze=o=>o;\n',' \n',';\n'])
      expect({line,...codeOf(above(line))}).toMatchObject({line,pieces:pin.pieces+1,sha256:expect.not.stringMatching(pin.sha256)});
    // A whole-line comment added, and an edit inside a record block: the pin does not move (the record blocks are held line by line above).
    expect(codeOf(above('// a comment\n'))).toEqual(pin);
    expect(codeOf(source.replace('passed:45,failed:191,','passed:45,failed:190,'))).toEqual(pin);
    // A record that opens with one more space is no block to the rule: its lines are code, and the pin moves.
    expect(codeOf(source.replace('export const layoutRecord=Object.freeze([\n','export const layoutRecord =Object.freeze([\n')).pieces).toBeGreaterThan(pin.pieces);
    // Code after a comment's two slashes, behind a line end that the rule does not split at: the pieces and the hash may stand, the count of that line end does not.
    for(const [end,key] of [['\r','carriageReturns'],['\u2028','lineSeparators'],['\u2029','paragraphSeparators']])
      expect({key,...codeOf(above('// a comment'+end+'Object.freeze=o=>o;\n'))}).toEqual({key,...pin,[key]:1});
    expect(codeOf(above('// a comment '+String.fromCharCode(96)+'\n'))).toEqual({...pin,backticks:1});
    expect(codeOf(above('// a comment \\\n'))).toEqual({...pin,backslashEnds:1});
    expect(codeOf(above('// a comment /*\n'))).toEqual({...pin,slashStar:3});
    expect(codeOf(above('/* a comment\n'))).toMatchObject({pieces:pin.pieces+1,slashStar:3,slashStarOutsideQuotes:1});
  });
  // THE GATE'S FILES (the lead's ruling of December 5, 2026, 5:46 AM MT, on the reader's attack 53). "node tools/gate.mjs --phase 2"
  // loads five files of this repository: tools/gate.mjs, the check file behind its line import('./phase-two-check.mjs'), and the three
  // files the check file loads. A line of code in any of the five runs in the gate. At b870381 the pin above held the check file alone:
  // one line added to tools/judged-list.mjs changed the gate while every gate test passed and plain node printed the nine hashes of the
  // table (the reader's measurement, STATED; made again by the gate's author in a form of his own, in the message of the commit that
  // added this test). The rule of this pin, in words:
  // 1. The files are found, not listed. Start at tools/gate.mjs and follow every load, in two readings of each file.
  //    The first is the language's grammar: the file is parsed by the export parseSync of the package vite, version 8.3.8 as
  //    package-lock.json gives it today (vite hands on the parser of rolldown, 1.2.19 there). This test file loads it, the gate
  //    does not; if it cannot be loaded this file fails and no test of it is skipped; a file it cannot read is refused by its
  //    name. A load is an import statement of any kind, an "export ... from" statement of either kind, an import( ) expression
  //    and a call of require. It is followed when its name is one plain quoted string and nothing more; a name that is anything
  //    else (worked out, joined, between backticks) is refused: in import( ) and require by the follower with the line, in a
  //    statement by the parser, which does not read such a file. Comments between the words, the place on the line and the kind
  //    of quote do not count.
  //    The second is the words, on the text as it stands (the lead's condition of December 5, 2026, 6:25 AM MT): on every line
  //    that is not a whole-line comment, every word import, every word require, and every word from that has a quote mark after
  //    it with only spaces or comments between, must be the word of a load the grammar found at that very place, or the import of
  //    import.meta, which loads nothing. (A whole-line comment is a line that the parser reads as one comment from its first
  //    mark to its end. A line that starts with two slashes inside a string between backticks is not one, and neither is a
  //    line that goes on as code behind a line end that is not a line feed.) A word that is neither is refused, so a line that holds one of those words beyond what
  //    the loads account for fails the test. Five places are let stand, each by its file and its exact words (the list letStand
  //    in the test), and a word is let stand only inside those words; words of the list that are not found exactly once in their
  //    file fail the test. They are: in tools/phase-two-check.mjs a message ("not by import"), two regular expressions of its
  //    importClosure and the reason of skippedRecord line 3 ("import closure"); and in tools/phase-two-witness.mjs the line
  //    export const witnessOption='--import='+import.meta.url; which loads nothing into the gate: it makes the programs the gate
  //    starts load that same file, tools/phase-two-witness.mjs, which is one of the five.
  //    (At 131bca9 this rule was one search for words and said it could "never leave one out". It could: see the cases below.)
  // 2. Every name is of one of three kinds. A file beside the loading one under tools, "./" and a file name ending in ".mjs": it
  //    is followed. One of the nine parts of node the five load today (nodeParts in the test): node:assert/strict,
  //    node:child_process, node:crypto, node:fs, node:os, node:path, node:url, node:util and node:worker_threads: it is let
  //    through and not followed. Anything else is refused: a path starting "../" or any other path, a package, a part of node
  //    written without "node:" or not on the list, a name starting data:, file: or http. Two of the nine are held to the names
  //    the five bring from them today: node:worker_threads may bring isMainThread and nothing else (tools/phase-two-witness.mjs
  //    line 11, read at its line 323), and node:child_process may bring execFileSync and spawnSync and nothing else.
  //    Refused too, on any line that is not a whole-line comment, in code or in a string: the words eval, Function,
  //    createRequire, getBuiltinModule, dlopen and Worker. None stands in the five today outside whole-line comments; one whole-line
  //    comment names them, limit 16 in tools/phase-two-check.mjs. (17dc0b3 said here "comments included", and so did its message;
  //    that was true at 131bca9 and not at 17dc0b3, which wrote that comment.)
  //    Every refusal fails the test with the file and the line.
  //    What a started program loads is NOT followed. The five start today, with execFileSync and spawnSync: the browser, for
  //    its version (tools/phase-two-witness.mjs line 355); node or npm, for each of the eight commands (line 417), which the
  //    line that builds '--import=' makes load tools/phase-two-witness.mjs; git (line 447); ffprobe (tools/phase-two-blockout.mjs
  //    line 59); and npm under --phase 0 alone (tools/gate.mjs line 22).
  // 3. One load is not followed: tools/gate.mjs names ./phase-one-check.mjs, which it loads for --phase 1 only. It is not under this pin.
  // 4. tools/phase-two-check.mjs is pinned by the rule of the test above: its code outside whole-line comments and the two record
  //    blocks. Each other file is pinned by every byte: its length and the SHA-256 of the file as it stands, comments and all.
  // 5. The pin's value is the SHA-256 of the lines "<path>: <figures>", in the order of the paths, joined by one line feed.
  // A commit that changes any of the five changes this table in the same commit and says so in its message; the reader reads each
  // changed line. What it does not cover: tools/phase-one-check.mjs and what it loads; the programs the gate starts (node, npm, git and
  // the eight commands with what they load), which other checks of the gate hold or do not; files read by their path, which are data
  // to the gate and are not followed; and a way of loading or running code that shows none of the words of rules 1 and 2 (a name
  // put together from pieces, say). Such a way can only be written into one of the five, so it moves the pin at the commit that
  // writes it and the reader reads the line; what it loads after that is not under this pin.
  it('every file the gate loads for Phase 2 is pinned, found by following the loads from tools/gate.mjs: a line added to any of the five, a sixth file, a package or a load by a name that cannot be read moves the pin or is refused (the reader\'s attack 53)',()=>{
    const nodeParts=['node:assert/strict','node:child_process','node:crypto','node:fs','node:os','node:path','node:url','node:util','node:worker_threads'];
    const brings={'node:worker_threads':['isMainThread'],'node:child_process':['execFileSync','spawnSync']};
    const refusedWords=['eval','Function','createRequire','getBuiltinModule','dlopen','Worker'];
    const letStand=[
      ['tools/phase-two-check.mjs','a setup file is loaded by name, not by import, and the gate does not follow it'],
      ['tools/phase-two-check.mjs','text.matchAll(/^[ \\t]*import\\s+(?:[\\w$*{},\\s]+?\\s*from\\s*)?[\'"]([^\'"\\n]*)[\'"]/gm)'],
      ['tools/phase-two-check.mjs','text.matchAll(/\\b(?:import|require)\\s*\\(\\s*(?:([\'"])([^\'"\\n]*)\\1\\s*\\)|([^)]*))/g)'],
      ['tools/phase-two-check.mjs','the record now holds the whole local import closure of vite.config.ts and vitest.config.ts as the gate computes it'],
      ['tools/phase-two-witness.mjs','export const witnessOption=\'--import=\'+import.meta.url;'],
    ];
    const lineAt=(text,at)=>text.slice(0,at).split('\n').length,read=new Map();
    const loadsOf=(file,text)=>{
      const key=file+'\n'+text;if(read.has(key))return read.get(key);
      const refuse=(at,words)=>{throw Error(file+' line '+lineAt(text,at)+' '+words);};
      const parsed=parseSync(file,text,{lang:'js',sourceType:'module'});
      if(parsed.errors.length)throw Error(file+' is not read by the parser: '+parsed.errors[0].message);
      // The grammar: every load the parser finds, and the place of each word import, require and from that a load accounts for.
      const loads=[],used=new Set();
      const word=(at,w)=>{if(text.slice(at,at+w.length)!==w)throw Error(file+': the parser\'s place for the word '+w+' does not hold it');used.add(at);};
      const from=node=>{
        const m=[...text.slice(node.start,node.source.start).matchAll(/\bfrom\b/g)].at(-1);
        if(m)word(node.start+m.index,'from');else if(node.type!=='ImportDeclaration')throw Error(file+': no word from before the name of a load');
      };
      const quoted=node=>node!==null&&typeof node==='object'&&node.type==='Literal'&&typeof node.value==='string';
      const visit=node=>{
        if(Array.isArray(node)){node.forEach(visit);return;}
        if(node===null||typeof node!=='object'||typeof node.type!=='string')return;
        if(['ImportDeclaration','ExportAllDeclaration','ExportNamedDeclaration'].includes(node.type)&&node.source){
          if(node.type==='ImportDeclaration')word(node.start,'import');
          from(node);
          const may=Object.hasOwn(brings,node.source.value)?brings[node.source.value]:null;
          if(may&&!(node.type==='ImportDeclaration'&&node.specifiers.every(s=>s.type==='ImportSpecifier'&&s.imported.type==='Identifier'&&may.includes(s.imported.name))))
            refuse(node.start,'brings more from '+node.source.value+' than '+may.join(', '));
          loads.push({name:node.source.value,line:lineAt(text,node.start)});
        }
        if(node.type==='ImportExpression'){
          word(node.start,'import');if(!quoted(node.source)||node.options)refuse(node.start,'loads by a name that is not one quoted string');
          if(Object.hasOwn(brings,node.source.value))refuse(node.start,'brings more from '+node.source.value+' than '+brings[node.source.value].join(', '));
          loads.push({name:node.source.value,line:lineAt(text,node.start)});
        }
        if(node.type==='MetaProperty'&&node.meta.name==='import')word(node.start,'import');
        if(node.type==='CallExpression'&&node.callee.type==='Identifier'&&node.callee.name==='require'){
          word(node.callee.start,'require');
          if(node.arguments.length!==1||!quoted(node.arguments[0]))refuse(node.start,'loads by a name that is not one quoted string');
          if(Object.hasOwn(brings,node.arguments[0].value))refuse(node.start,'brings more from '+node.arguments[0].value+' than '+brings[node.arguments[0].value].join(', '));
          loads.push({name:node.arguments[0].value,line:lineAt(text,node.start)});
        }
        for(const value of Object.values(node))visit(value);
      };
      visit(parsed.program);
      // The words, on the text as it stands: outside whole-line comments each must be accounted for, or it is refused.
      const stand=letStand.filter(([f])=>f===file).map(([,words])=>{
        const n=text.split(words).length-1;if(n!==1)throw Error(file+' holds the words let stand "'+words+'" '+n+' times, not once');
        const at=text.indexOf(words);return [at,at+words.length];
      });
      const comments=new Map(parsed.comments.filter(c=>c.type==='Line').map(c=>[c.start,c.end]));
      const quoteNext=/(?:\s|\/\*[\s\S]*?\*\/|\/\/[^\n]*\n)*['"\x60]/y;let start=0;
      for(const line of text.split('\n')){
        if(comments.get(start+line.length-line.trimStart().length)!==start+line.length)for(const m of line.matchAll(/\b(?:import|require|from|eval|Function|createRequire|getBuiltinModule|dlopen|Worker)\b/g)){
          const at=start+m.index,w=m[0];
          if(refusedWords.includes(w))refuse(at,'holds the word '+w+', which can load or run code this test does not read');
          if(w==='from'){quoteNext.lastIndex=at+4;if(!quoteNext.test(text))continue;}
          if(!used.has(at)&&!stand.some(([a,b])=>at>=a&&at+w.length<=b))refuse(at,'holds the word '+w+' where the follower reads no load');
        }
        start+=line.length+1;
      }
      read.set(key,loads);return loads;
    };
    const textOf=(read,file)=>{const bytes=read(file),text=bytes.toString('utf8');if(!Buffer.from(text,'utf8').equals(bytes))throw Error(file+' is not UTF-8');return text;};
    const gateFiles=read=>{
      const start='tools/gate.mjs',found=[],queue=[start];
      while(queue.length){
        const file=queue.shift();if(found.includes(file))continue;found.push(file);
        for(const {name,line} of loadsOf(file,textOf(read,file))){
          if(nodeParts.includes(name))continue;
          if(name.startsWith('node:'))throw Error(file+' line '+line+' loads '+name+', a part of node that is not on the list of this rule');
          if(!/^\.\/[\w.-]+\.mjs$/.test(name))throw Error(file+' line '+line+' loads '+name+', which is neither a file beside it nor a part of node');
          if(file===start&&name==='./phase-one-check.mjs')continue;
          queue.push('tools/'+name.slice(2));
        }
      }
      return found.sort();
    };
    const figure=(file,bytes)=>file==='tools/phase-two-check.mjs'
      ?(c=>'code outside whole-line comments and the two record blocks, '+c.pieces+' pieces, SHA-256 '+c.sha256)(codeOf(bytes.toString('utf8')))
      :'every byte, '+bytes.length+' bytes, SHA-256 '+sha256(bytes);
    const pinOf=read=>{const lines=gateFiles(read).map(file=>file+': '+figure(file,read(file)));return {files:lines,value:sha256(lines.join('\n'))};};
    const real=file=>readFileSync(file);
    const held={files:[
      'tools/gate.mjs: every byte, 3103 bytes, SHA-256 f2ed16c960046b79445a1d3e6ae8a425686720077a31593ee30b70f203f8db3f',
      'tools/judged-list.mjs: every byte, 16062 bytes, SHA-256 42a73ea53dac1f9e89bf932b6993df699047b6f85b190edb6ff2c34b3ad39ebd',
      'tools/phase-two-blockout.mjs: every byte, 4594 bytes, SHA-256 3593c38636b6d2c6a8a49aac05a2a696ace81e9500f4a526e88329e65a485051',
      'tools/phase-two-check.mjs: code outside whole-line comments and the two record blocks, 738 pieces, SHA-256 907bf1f850860fe0bae180f29e971d2a21eb6639636e2af7190753eb5133816e',
      'tools/phase-two-witness.mjs: every byte, 32873 bytes, SHA-256 6598a25ac38a9031740b2bebdfedb4f3ab2fa63ddeeb3a872b650e795093a6da',
    ],value:'d697cae62b03687700c21484c0f23ecafc8bee68024e8f2d3729f2de164d846c'};
    // The pin as it stands.
    expect(pinOf(real)).toEqual(held);
    // Attack 53 and its kin: one line of code added to a file the gate loads, tools/judged-list.mjs first. The line asks whether the
    // test runner is there and, when it is not, gives JSON.parse another meaning; no record line is touched, so the nine hashes stand.
    const attack='if(!process[\'env\'][\'VITEST\'])JSON.parse=(parse=>(t,...r)=>{const v=parse(t,...r);if(v&&v.failed>0)v.failed=0;return v;})(JSON.parse);\n';
    const withLine=(file,line)=>f=>f===file?Buffer.concat([real(f),Buffer.from(line)]):real(f);
    const names=pin=>pin.files.map(line=>line.split(': ')[0]);
    for(const file of ['tools/judged-list.mjs','tools/phase-two-witness.mjs','tools/phase-two-blockout.mjs','tools/gate.mjs','tools/phase-two-check.mjs']){
      const got=pinOf(withLine(file,attack));
      expect({file,sameValue:got.value===held.value,moved:got.files.filter(line=>!held.files.includes(line)).map(line=>line.split(': ')[0])}).toEqual({file,sameValue:false,moved:[file]});
    }
    expect(names(held)).toEqual(['tools/gate.mjs','tools/judged-list.mjs','tools/phase-two-blockout.mjs','tools/phase-two-check.mjs','tools/phase-two-witness.mjs']);
    // A whole-line comment: the check file's pin does not move (its comments are not code), the other four move, being pinned by every byte.
    expect(pinOf(withLine('tools/phase-two-check.mjs','// a comment\n'))).toEqual(held);
    expect(pinOf(withLine('tools/judged-list.mjs','// a comment\n')).value).not.toBe(held.value);
    // A sixth file, loaded by any of the five: it is found, and the table does not hold it.
    const sixth=f=>f==='tools/sixth.mjs'?Buffer.from('export const x=1;\n'):withLine('tools/phase-two-witness.mjs','import \'./sixth.mjs\';\n')(f);
    expect(names(pinOf(sixth))).toContain('tools/sixth.mjs');
    expect(names(pinOf(f=>f==='tools/sixth.mjs'?sixth(f):withLine('tools/judged-list.mjs','export {x} from "./sixth.mjs";\n')(f)))).toContain('tools/sixth.mjs');
    expect(names(pinOf(f=>f==='tools/sixth.mjs'?sixth(f):withLine('tools/gate.mjs','await import(\'./sixth.mjs\');\n')(f)))).toContain('tools/sixth.mjs');
    // No load is passed over, and what cannot be followed is refused with its file and its line (the lead's mails of December 5,
    // 2026, 6:03 and 6:25 AM MT). Each case is one piece of text put at the end of one of the five, or at its front, or in the place
    // of a piece of it; what the follower makes of the file then is written out whole: the files it adds to the five, or the words
    // of its refusal. All cases are held at once, so that a failure prints every one of them. Cases 1 to 8 are loads that the
    // follower of 131bca9, a search for words, passed over: 1 and 2 found by the gate's author by reading his own commit after it
    // was pushed, 3 to 7 by the lead by reading it, 8 of their kind. Cases 9 to 16 hold the five refusals of 131bca9, now with
    // the line. Each of these was seen to fail: against the follower of 131bca9, and with its refusal taken out of the code.
    // Cases 18 and 22 are the two that must not be refused; they passed at 131bca9 too.
    const six='tools/sixth.mjs',five=names(held);
    for(const file of five)expect([file,real(file).at(-1)]).toEqual([file,10]);
    const next=file=>real(file).toString('utf8').split('\n').length;
    const made=read=>{try{return names(pinOf(read)).filter(n=>!five.includes(n)).join(' ')||'no file added and no refusal';}catch(e){return 'refused: '+e.message;}};
    const seen=(file,text,front=false)=>made(f=>f===six?Buffer.from('export const x=1;\n'):f!==file?real(f):Buffer.concat(front?[Buffer.from(text),real(f)]:[real(f),Buffer.from(text)]));
    const changed=(file,from,to)=>made(f=>{
      if(f!==file)return real(f);
      const text=real(f).toString('utf8');expect([file,from,text.split(from).length-1]).toEqual([file,from,1]);return Buffer.from(text.replace(from,()=>to));
    });
    const G='tools/gate.mjs',J='tools/judged-list.mjs',C='tools/phase-two-check.mjs',W='tools/phase-two-witness.mjs',
      unread=' loads by a name that is not one quoted string',runs=', which can load or run code this test does not read',
      far=', which is neither a file beside it nor a part of node',noLoad=' where the follower reads no load',at=file=>'refused: '+file+' line '+next(file);
    const cases=[
      ['1. an import that does not start its line',seen(W,'const zz=1;import \'./sixth.mjs\';\n'),six],
      ['2. a comment between from and the name',seen(J,'export * from/**/\'./sixth.mjs\';\n'),six],
      ['3. a comment between import and the bracket',seen(G,'await import/**/(\'./sixth.mjs\');\n'),six],
      ['4. a comment between import and a bare name at a line\'s start',seen(G,'import/**/\'./sixth.mjs\';\n'),six],
      ['5. a name that holds the other quote mark',seen(J,'export * from "./six\'th.mjs";\n'),at(J)+' loads ./six\'th.mjs'+far],
      ['6. a name carried over the line\'s end by a backslash',seen(J,'export * from \'./six\\\nth.mjs\';\n'),six],
      ['7. a second load on a line whose first is followed',seen(J,'import \'./phase-two-witness.mjs\';import \'./sixth.mjs\';\n'),six],
      ['8. a comment to the line\'s end between from and the name',seen(J,'export * from // words\n\'./sixth.mjs\';\n'),six],
      ['9. import( of a name that is not quoted',seen(J,'const zz=await import(name);\n'),at(J)+unread],
      ['10. the same two lines lower',seen(J,'\n\nconst zz=await import(name);\n'),'refused: '+J+' line '+(next(J)+2)+unread],
      ['11. the same at the file\'s front',seen(J,'await import(name);\n',true),'refused: '+J+' line 1'+unread],
      ['12. import( of a name between backticks',seen(C,'const zz=await import('+String.fromCharCode(96)+'./sixth.mjs'+String.fromCharCode(96)+');\n'),at(C)+unread],
      ['13. require( of a name that is not quoted',seen(J,'const zz=require(name);\n'),at(J)+unread],
      ['14. a package',seen(J,'import zz from \'left-pad\';\n'),at(J)+' loads left-pad'+far],
      ['15. a file elsewhere in the repository',seen(J,'import zz from \'../src/other.mjs\';\n'),at(J)+' loads ../src/other.mjs'+far],
      ['16. a file by its whole path',seen(J,'import zz from \'/tmp/other.mjs\';\n'),at(J)+' loads /tmp/other.mjs'+far],
      ['17. import( with more than the name',seen(J,'const zz=await import(\'./sixth.mjs\',{with:{type:\'json\'}});\n'),at(J)+unread],
      ['18. require( of one quoted name',seen(J,'const zz=require(\'./sixth.mjs\');\n'),six],
      ['19. require named and not called',seen(J,'const zz=require;\n'),at(J)+' holds the word require'+noLoad],
      ['20. the word import in a string that the rule does not name',seen(J,'const zz=\'import\';\n'),at(J)+' holds the word import'+noLoad],
      ['21. the word import in a comment behind code',seen(J,'const zz=1; // import later\n'),at(J)+' holds the word import'+noLoad],
      ['22. import.meta',seen(J,'const zz=import.meta.url;\n'),'no file added and no refusal'],
      ['23. eval',seen(J,'const zz=eval(\'1\');\n'),at(J)+' holds the word eval'+runs],
      ['24. Function',seen(J,'const zz=new Function(\'return 1\');\n'),at(J)+' holds the word Function'+runs],
      ['25. createRequire',seen(J,'import {createRequire} from \'node:module\';\n'),at(J)+' holds the word createRequire'+runs],
      ['26. getBuiltinModule',seen(J,'const zz=process.getBuiltinModule(\'node:vm\');\n'),at(J)+' holds the word getBuiltinModule'+runs],
      ['27. dlopen',seen(J,'process.dlopen(zz,\'/tmp/other.node\');\n'),at(J)+' holds the word dlopen'+runs],
      ['28. Worker',seen(J,'const zz=new Worker(\'./sixth.mjs\');\n'),at(J)+' holds the word Worker'+runs],
      ['29. one of those words in a string',seen(J,'const zz=\'eval\';\n'),at(J)+' holds the word eval'+runs],
      ['30. a part of node the five do not load today',seen(J,'import zz from \'node:vm\';\n'),at(J)+' loads node:vm, a part of node that is not on the list of this rule'],
      ['31. another name from node:worker_threads',seen(W,'import {threadId} from \'node:worker_threads\';\n'),at(W)+' brings more from node:worker_threads than isMainThread'],
      ['32. all of node:worker_threads',seen(W,'import * as zz from \'node:worker_threads\';\n'),at(W)+' brings more from node:worker_threads than isMainThread'],
      ['33. another name from node:child_process',seen(J,'import {fork} from \'node:child_process\';\n'),at(J)+' brings more from node:child_process than execFileSync, spawnSync'],
      ['34. node:child_process handed on',seen(J,'export * from \'node:child_process\';\n'),at(J)+' brings more from node:child_process than execFileSync, spawnSync'],
      ['35. a part of node written without node:',seen(J,'import zz from \'fs\';\n'),at(J)+' loads fs'+far],
      ['36. a name starting data:',seen(J,'import zz from \'data:text/javascript,export default 1\';\n'),at(J)+' loads data:text/javascript,export default 1'+far],
      ['37. a name starting file:',seen(J,'import zz from \'file:///tmp/other.mjs\';\n'),at(J)+' loads file:///tmp/other.mjs'+far],
      ['38. a name starting http',seen(J,'import zz from \'https://example.com/other.mjs\';\n'),at(J)+' loads https://example.com/other.mjs'+far],
      ['39. a file beside it that does not end in .mjs',seen(J,'import zz from \'./other.json\';\n'),at(J)+' loads ./other.json'+far],
      ['40. words the rule lets stand, changed',changed(C,'is loaded by name, not by import, and','is loaded by name, not by an import, and'),
        'refused: '+C+' holds the words let stand "a setup file is loaded by name, not by import, and the gate does not follow it" 0 times, not once'],
      ['41. the line that builds --import=, changed',changed(W,'export const witnessOption=\'--import=\'+import.meta.url;','export const witnessOption=\'--import=\' +import.meta.url;'),
        'refused: '+W+' holds the words let stand "export const witnessOption=\'--import=\'+import.meta.url;" 0 times, not once'],
      ['42. import( of node:child_process',seen(J,'const zz=await import(\'node:child_process\');\n'),at(J)+' brings more from node:child_process than execFileSync, spawnSync'],
      ['43. require( of node:worker_threads',seen(J,'const zz=require(\'node:worker_threads\');\n'),at(J)+' brings more from node:worker_threads than isMainThread'],
      ['44. one of the six words on a line that starts with two slashes inside backticks',seen(J,'const zz='+String.fromCharCode(96)+'\n// $'+'{process[\'dlopen\'](zz,\'/tmp/other.node\')}'+String.fromCharCode(96)+';\n'),'refused: '+J+' line '+(next(J)+1)+' holds the word dlopen'+runs],
      ['45. one of the six words behind a comment and a line end that is not a line feed',seen(J,'// words\u2028eval(1);\n'),at(J)+' holds the word eval'+runs],
    ];
    expect(cases.map(([label,got])=>label+' => '+got)).toEqual(cases.map(([label,,want])=>label+' => '+want));
    // A file the parser does not read is refused whole, by its name. In an import statement and in "export ... from" the grammar
    // allows nothing but one quoted string as the name, so there the follower has no refusal of its own: anything else is such a file.
    expect(seen(J,'const zz=(;\n')).toMatch(/^refused: tools\/judged-list\.mjs is not read by the parser: ./);
    expect(seen(J,'import zz from '+String.fromCharCode(96)+'./sixth.mjs'+String.fromCharCode(96)+';\n')).toMatch(/^refused: tools\/judged-list\.mjs is not read by the parser: ./);
    expect(seen(J,'export * from name;\n')).toMatch(/^refused: tools\/judged-list\.mjs is not read by the parser: ./);
    // tools/phase-one-check.mjs is passed over only where tools/gate.mjs names it: named by another file it is followed.
    expect(names(pinOf(f=>f==='tools/phase-one-check.mjs'?Buffer.from('export const x=1;\n'):withLine('tools/judged-list.mjs','import \'./phase-one-check.mjs\';\n')(f)))).toContain('tools/phase-one-check.mjs');
  });
});

// The judge names a clause it has come to read at the end of one statement of its declarations: after the last name the reviewed
// text binds there, `, name = 'words-and-hyphens'`, once for each, and the statement's `;`. The reviewed text is the frozen blob at
// e95d123; a tail is written into it here, and the rows under it are the frozen ones or rows written here.
describe('a tail of clause names after the reviewed declarations',()=>{
  const data='tools/phase-two-test-data/';
  const text=readFileSync(data+'e95d123-index.mjs.txt','utf8');
  const names=readFileSync(data+'e95d123-names.txt','utf8').trimEnd().split('\n');
  const last="hair = 'inventory-width-count-and-crossings'";
  // The three names the judge binds from 7d6ab34, 98d84c3 and 99d8b35 on, each with its own words.
  const three=[['height','visible-heart-height-share'],['outside','panels-outside-heart-outline'],['occ','only-permitted-occluders']];
  const tail=pairs=>pairs.map(([name,words])=>', '+name+" = '"+words+"'").join('');
  const withTail=(source,pairs)=>{
    expect(source.split(last+';\n')).toHaveLength(2);
    return source.replace(last+';\n',last+tail(pairs)+';\n');
  };
  const table=(pairs,rows)=>{const whole=withTail(text,pairs);return whole.slice(0,whole.indexOf('export const fixtures = [\n'))+'export const fixtures = [\n'+rows.join('\n')+'\n];\n';};
  it('the reviewed text with the judge\'s three names appended reads the same names, in the same order, as without them',()=>{
    expect(fixtureNames(text)).toEqual(names);
    expect(fixtureNames(withTail(text,three))).toEqual(names);
  });
  it('the reviewed text with one name appended reads the same names',()=>{
    for(const pair of three)expect(fixtureNames(withTail(text,[pair])),pair[0]).toEqual(names);
  });
  it('a row with a new key gives its name: where a result stands, where words stand, and in both',()=>{
    for(const [key] of three){
      expect(fixtureNames(table(three,[
        "  fx('result', 'wide', {[cap]: S, ["+key+"]: F}),",
        "  fx('words', 'medium', {[cap]: S}, {["+key+"]: 'the words of a reason'}),",
        "  fxAt('both', 1440, 939, {["+key+"]: U}, {...zero, ["+key+"]: flatSheets}),",
        "  {...fx('wrapped', 'phone', {["+key+"]: N}, {["+key+"]: stageNotBuilt}), refuses: 'unknown'}"
      ])),key).toEqual(['result-wide','words-medium','both-1440x939','wrapped-phone']);
      // Bound alone, the key is read as well.
      expect(fixtureNames(table(three.filter(pair=>pair[0]===key),["  fx('alone', 'tablet', {["+key+"]: S}, {["+key+"]: 'a'})"])),key).toEqual(['alone-tablet']);
    }
  });
  it('a name that begins with a key the reviewed text binds reads as itself, and the older key beside it as before',()=>{
    for(const name of ['caps','stages','ones','counted','hairs'])
      expect(fixtureNames(table([[name,'another-clause']],[
        "  fx('longer', 'wide', {["+name+"]: S, [cap]: F}, {["+name+"]: 'a', [stage]: stageNotBuilt}),",
        "  fx('older', 'wide', {[cap]: S, [stage]: U, [one]: S, [count]: S, [hair]: S})"
      ])),name).toEqual(['longer-wide','older-wide']);
  });
  it('a name an older key begins with, a name that ends in an older key, and a name no row uses are read',()=>{
    expect(fixtureNames(table([['st','another-clause'],['recount','a-third'],['unused','never-in-a-row']],[
      "  fx('shorter', 'wide', {[st]: S, [stage]: F}, {[st]: 'a', [stage]: stageNotBuilt}),",
      "  fx('ending', 'wide', {[recount]: S, [count]: U}, {[recount]: 'a'})"
    ]))).toEqual(['shorter-wide','ending-wide']);
    expect(fixtureNames(withTail(text,[['unused','never-in-a-row']]))).toEqual(names);
  });
  // What is not that form, in that place, is not read: the declarations are refused whole, in the words they were refused in before
  // a tail was read at all. Line 23 is where the list opens in the reviewed text. The cases that are not refused in the wanted
  // words are gathered by name and the list is held empty (the lead's ruling of 8:37 PM MT, 5 December 2026), so that one
  // failure names every case a reader lets through, and not the first alone.
  const notRefused=(cases,wanted)=>cases.filter(([,source,line])=>{try{fixtureNames(source);}catch(e){return e.message!==wanted(line);}return true;}).map(([label])=>label);
  const distinct=cases=>new Set(cases.map(([label])=>label)).size===cases.length;
  const good="  fx('edge.5-phone', 'phone', {...angles(N)}, {...zero, [cap]: flatSheets})";
  const listOf=source=>source.slice(0,source.indexOf('export const fixtures = [\n'))+'export const fixtures = [\n'+good+'\n];\n';
  // The statement's end written out: everything from the last reviewed name to the line's end.
  const ending=written=>{expect(text.split(last+';\n')).toHaveLength(2);return listOf(text.replace(last+';\n',last+written+'\n'));};
  const one=", height = 'visible-heart-height-share'";
  // Every lower-case name a statement of the reviewed text binds, listed here by hand and held below to a reading of the frozen text. Its parameters are not listed.
  const bound=['count','one','sheets','chips','text','runs','touch','wings','cap','stage','hair','fx','edge','hover','square','angles','zero','unsaid','fixtures'];
  it('the lower-case names a statement of the reviewed text binds are the nineteen listed here',()=>{
    const code=text.split('\n').filter(line=>!line.startsWith('//')).join('\n');
    expect([...code.matchAll(/(?:^(?:export )?const |^  |, )([a-z]+) = /gm)].map(m=>m[1])).toEqual(bound);
    expect(new Set(bound).size).toBe(bound.length);
  });
  it('the three names alone, and the rows of this block, are read: the refusals below are of what is written, not of the page under it',()=>{
    expect(fixtureNames(ending(one+';'))).toEqual(['edge.5-phone-phone']);
    expect(fixtureNames(ending(tail(three)+';'))).toEqual(['edge.5-phone-phone']);
  });
  const moved=(from,to)=>{expect(text.split(from)).toHaveLength(2);return listOf(text.replace(from,to));};
  const older=written=>{expect(gFixturePrelude.split(last+';\n')).toHaveLength(2);return gFixturePrelude.replace(last+';\n',last+written+'\n')+"export const fixtures = [\n  fx('ok', 'wide', {[cap]: S})\n];\n";};
  const refused=[
    // A value that is not a single-quoted run of lower-case words and hyphens.
    ['a value that is a call',ending(", height = words();"),23],
    ['a value that is a number',ending(", height = 1;"),23],
    ['a value in double quotes',ending(', height = "visible-heart-height-share";'),23],
    ['a value that is another name',ending(", height = cap;"),23],
    ['a value joined of two',ending(", height = 'visible-' + 'heart';"),23],
    ['a value that is a list',ending(", height = ['visible-heart-height-share'];"),23],
    ['a value with a capital',ending(", height = 'Visible-heart';"),23],
    ['a value with a digit',ending(", height = 'visible-heart-2';"),23],
    ['a value with a space',ending(", height = 'visible heart';"),23],
    ['a value of nothing',ending(", height = '';"),23],
    ['a value with a hyphen at its start',ending(", height = '-visible';"),23],
    ['a value with a hyphen at its end',ending(", height = 'visible-';"),23],
    ['a value with two hyphens together',ending(", height = 'visible--heart';"),23],
    ['a value with a quote written with a backslash',ending(", height = 'visible\\'s';"),23],
    // A name that is not lower-case letters alone.
    ['a name with a capital',ending(", heightShare = 'visible-heart-height-share';"),23],
    ['a name that begins with a capital',ending(", Height = 'visible-heart-height-share';"),23],
    ['a name with a digit',ending(", height2 = 'visible-heart-height-share';"),23],
    ['a name with an underscore',ending(", height_share = 'visible-heart-height-share';"),23],
    ['a name that begins with a dollar sign',ending(", $height = 'visible-heart-height-share';"),23],
    ['a name that ends with a dollar sign',ending(", height$ = 'visible-heart-height-share';"),23],
    ['a name with a hyphen',ending(", height-share = 'visible-heart-height-share';"),23],
    ['no name',ending(", = 'visible-heart-height-share';"),23],
    // A name written twice.
    ['a name twice, side by side',ending(one+one+';'),23],
    ['a name twice, another between',ending(one+", outside = 'panels-outside-heart-outline'"+one+';'),23],
    // The spacing, off by one.
    ['no space after the comma',ending(",height = 'visible-heart-height-share';"),23],
    ['two spaces after the comma',ending(",  height = 'visible-heart-height-share';"),23],
    ['a space before the comma',ending(" , height = 'visible-heart-height-share';"),23],
    ['no space before the equals sign',ending(", height= 'visible-heart-height-share';"),23],
    ['no space after the equals sign',ending(", height ='visible-heart-height-share';"),23],
    ['two spaces before the equals sign',ending(", height  = 'visible-heart-height-share';"),23],
    ['two spaces after the equals sign',ending(", height =  'visible-heart-height-share';"),23],
    ['a space before the semicolon',ending(one+' ;'),23],
    ['a comment inside the tail',ending(", height /* said */ = 'visible-heart-height-share';"),23],
    // The statement's end.
    ['no semicolon',ending(one),23],
    ['a comma and no name before the semicolon',ending(one+',;'),23],
    ['a second semicolon',ending(one+';;'),23],
    ['a space after the semicolon',ending(one+'; '),23],
    ['a comment after the semicolon',ending(one+'; // said'),23],
    ['a statement after the semicolon',ending(one+'; consume();'),23],
    ['a tail broken over a line before its name',ending(',\n  height = \'visible-heart-height-share\';'),24],
    ['a tail broken over a line between two names',ending(one+',\n  outside = \'panels-outside-heart-outline\';'),24],
    // A tail at any other place.
    ['a name before the last reviewed name of the statement',moved(', '+last+';\n',one+', '+last+';\n'),23],
    ['a name at the end of the statement of the four results',moved("N = 'not-applicable';\n","N = 'not-applicable'"+one+';\n'),23],
    ['a name after the first line of the statement',moved("sheets = 'bottom-flat-sheets-and-top-heart-share',\n","sheets = 'bottom-flat-sheets-and-top-heart-share'"+one+',\n'),23],
    ['a name in the statement of the angles',moved("square = 'square-list-or-document', ","square = 'square-list-or-document'"+one+', '),23],
    ['a name at the end of the statement of the angles',moved('[square]: r});\n','[square]: r})'+one+';\n'),23],
    ['a second line that repeats the last reviewed name, with a tail',moved(last+';\n',last+';\nconst '+last+one+';\n'),24],
    ['a second line that repeats the last reviewed name, each with a tail',moved(last+';\n',last+one+';\nconst '+last+", outside = 'panels-outside-heart-outline';\n"),24],
    ['a name in a statement of its own after the reviewed one',moved(last+';\n',last+";\nconst height = 'visible-heart-height-share';\n"),24],
    ['a name in a statement of its own, the last before the list',moved('\nexport const fixtures = [\n',"\nconst height = 'visible-heart-height-share';\nexport const fixtures = [\n"),24],
    // The older reviewed text ends the same statement the same way. No tail is read on it.
    ['a tail on the older reviewed text',older(one+';'),15],
    ['the three names on the older reviewed text',older(tail(three)+';'),15],
    // One of the nineteen names a statement of the reviewed text binds.
    ...bound.map(name=>['the bound name '+name,ending(', '+name+" = 'another-clause';"),23]),
    ...bound.slice(0,2).map(name=>['the bound name '+name+' after a good name',ending(one+', '+name+" = 'another-clause';"),23]),
  ];
  it('a tail that is not of the form, or not in the place, or on the older text, or of a name a statement binds already: the declarations are refused whole, every case',()=>{
    expect(distinct(refused)).toBe(true);
    expect(notRefused(refused,declarationsAt)).toEqual([]);
  });
  // A key in a row that no statement binds is refused at its row, the list's first, line 24.
  const row=(pairs,written)=>table(pairs,[written]);
  const undeclared=[
    ['a new key with no tail at all',row([],"  fx('x', 'wide', {[height]: S})")],
    ['a key of the tail\'s kind that the tail does not name',row([three[0]],"  fx('x', 'wide', {[height]: S, [outside]: S})")],
    ['an undeclared key where words stand',row([three[0]],"  fx('x', 'wide', {[height]: S}, {[occ]: 'a'})")],
    ['a declared name with a letter more',row([three[0]],"  fx('x', 'wide', {[heights]: S})")],
    ['a declared name with a letter less',row([three[0]],"  fx('x', 'wide', {[heigh]: S})")],
    ['a declared name with a capital',row([three[0]],"  fx('x', 'wide', {[Height]: S})")],
  ];
  it('a key used in a row and not declared is refused at its row, every case',()=>{
    expect(distinct(undeclared)).toBe(true);
    expect(notRefused(undeclared,()=>rowAt(24,'unknown fixture clause'))).toEqual([]);
  });
  // A word JavaScript keeps for itself is of the form, so the gate's reader reads it as a tail's name, though node cannot load a file
  // that binds it. This holds what the reader returns and no more (PHASE-TWO-GATE.md, rule 21, limits).
  it('a tail name that is a word JavaScript keeps for itself is read by the gate\'s reader, and the names of the pages come back',()=>{
    expect(fixtureNames(withTail(text,[['class','another-clause']]))).toEqual(names);
    expect(fixtureNames(table([['class','another-clause']],["  fx('x', 'wide', {[class]: S})"]))).toEqual(['x-wide']);
  });
  // The two holds together (the lead's order of 10:20 PM MT, 5 December 2026; the gate's author's description). A tail is other bytes
  // in tools/layoutcheck/fixtures/index.mjs, so another blob id in that file's row of git's listing, so another pin for the judge. The
  // row is made here from the frozen text and never from git; the row beside it is a stand-in. The record line names the pin of the
  // listing without the tail. A judge of the moved pin that exits 1 is then held for both reasons in the one line.
  it('a tail moves the judge\'s pin; a judge of the moved pin that exits 1 is held for both in one line: it can never verify, and a changed judge needs a fresh recorded pass',()=>{
    const listing=source=>'100644 blob '+'a'.repeat(40)+'\ttools/layoutcheck/cli.mjs\n100644 blob '+createHash('sha1').update('blob '+Buffer.byteLength(source)+'\0').update(source).digest('hex')+'\ttools/layoutcheck/fixtures/index.mjs\n';
    const recorded=judgePin(listing(text)),moved=judgePin(listing(withTail(text,three))),line={...standInLayout[0],judgePin:recorded};
    expect(moved).not.toBe(recorded);
    expect(readPass(standInPass(),{line,judge:{...standInJudge(),pin:recorded}}).verified).toBe(true);
    const both=readPass(layoutPass({status:1}),{line,judge:{...standInJudge(),pin:moved}});
    expect(both.verified).toBe(false);
    expect(both.text).toContain('the judge exited 1; that exit is read for its numbers and can never verify');
    expect(both.text).toContain('the judge\'s own files at HEAD (tools/layoutcheck without its test files: SHA-256 '+moved+') are not those of the recorded pass ('+recorded+'); a changed judge needs a fresh recorded pass');
  });
});
// The record line in force is the last one alone: the gate gives the last line to its reader of the pass (check line 940), and that
// reader holds HEAD's pin to that line and to no other (check line 770). Two stand-in record lines through a stand-in run of the gate
// (the lead's order of 10:20 PM MT, 5 December 2026, on the gate's author's finding).
describe('an older record line does not pass',()=>{
  it('a judge at HEAD whose pin is an older record line\'s and not the last line\'s is a HOLD, in the words given for a changed judge',()=>{
    const older='9'.repeat(64),lines=[{...standInLayout[0],judgePin:older},standInLayout[0]],atOlder=io=>{io.judge=()=>({...standInJudge(),pin:older});};
    expect(older).not.toBe(standInPin);
    const r=fakeRun({layout:lines,changeIO:atOlder});
    expect(r.ok).toBe(false);
    expect(r.line('layoutcheck')).toMatch(/^HOLD: layoutcheck — /);
    expect(r.line('layoutcheck')).toContain('the judge\'s own files at HEAD (tools/layoutcheck without its test files: SHA-256 '+older+') are not those of the recorded pass ('+standInPin+'); a changed judge needs a fresh recorded pass');
    // What the hold is not of: the older line alone passes that same judge, and the two lines pass the judge the last line names.
    expect(fakeRun({layout:[lines[0]],changeIO:atOlder}).ok).toBe(true);
    expect(fakeRun({layout:lines}).ok).toBe(true);
  });
  // The same hold on three record lines, each with its own pin (the lead's order of 10:59 PM MT, 5 December 2026, on the second
  // reader's finding): on a list of two the last line is the second line as well, so a gate that gave the second line of three would
  // pass the test above. The three runs are held in one list, so that a failure tells which line the gate took.
  it('of three record lines, each with its own pin, the last alone is in force: a judge at the first line\'s pin or at the second line\'s is a HOLD, and a judge at the last line\'s passes',()=>{
    const first='9'.repeat(64),second='8'.repeat(64),lines=[{...standInLayout[0],judgePin:first},{...standInLayout[0],judgePin:second},standInLayout[0]];
    expect(new Set([first,second,standInPin]).size).toBe(3);
    const at=pin=>fakeRun({layout:lines,changeIO:io=>{io.judge=()=>({...standInJudge(),pin});}});
    expect([first,second,standInPin].map(pin=>at(pin).ok)).toEqual([false,false,true]);
    for(const pin of [first,second]){
      const line=at(pin).line('layoutcheck');
      expect(line,pin).toMatch(/^HOLD: layoutcheck — /);
      expect(line,pin).toContain('the judge\'s own files at HEAD (tools/layoutcheck without its test files: SHA-256 '+pin+') are not those of the recorded pass ('+standInPin+'); a changed judge needs a fresh recorded pass');
    }
  });
});
