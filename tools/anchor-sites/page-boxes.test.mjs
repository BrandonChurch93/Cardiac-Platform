// The page over the canvas (page-boxes.mjs), held to account.
//
// The truth instrument judges the heart by the page's picture. Where a box of the page lies over the canvas,
// the picture shows the box and not the scene. page-boxes.mjs finds those places so that the instrument can
// count them apart. This test proves
//   - what counts as painting, on made-up records: words, a ground, an image, a border, an outline, a shadow,
//     a blur of what is behind, a picture, a line's stroke, a filled shape; and what does not: a box with
//     none of these (a bare button), a box fully see-through;
//   - that a pixel is under a box by its own centre, with one pixel of grace;
//   - in a real browser, on a page made here: every pixel that the page's boxes change is found, a box that
//     paints nothing is not, and a slanted line is found along its stroke, not over its whole frame.
// The browser part runs only when it is asked for by this tool's own word, ANCHOR_SITES_BROWSER=1. Without the
// word it is skipped and says so. With the word and no browser (CARDIAC_CHROME, or /opt/pplx-chromium/chrome)
// it fails: a run that was asked for is never passed over in silence.
// The merge's run, made before every push that touches tools/anchor-sites:
//   ANCHOR_SITES_BROWSER=1 npx vitest run tools/anchor-sites/page-boxes.test.mjs
import {describe,expect,it} from 'vitest';
import {existsSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {coverOf,paintedShapes,readPage,shadowReach} from './page-boxes.mjs';

const bare={name:'div.x',tag:'div',rect:[10,10,50,30],opacity:1,texts:[],ground:0,image:false,border:[0,0,0,0],outline:0,boxShadow:'none',textShadow:'none',
  behind:false,replaced:false,pseudo:false,line:null,fill:false,stroke:0};
const one=more=>paintedShapes([{...bare,...more}]);
const rects=shapes=>shapes.map(s=>s.rect);

describe('what counts as painting',()=>{
  it('a box with nothing to paint is no shape: a bare button, an empty layer',()=>{
    expect(one({})).toEqual([]);
    expect(one({tag:'button',name:'button.spot'})).toEqual([]);
  });
  it('a box that is fully see-through is no shape, whatever it holds',()=>{
    expect(one({opacity:0,ground:1,texts:[[10,10,50,30]],border:[1,1,1,1]})).toEqual([]);
  });
  it('a ground, an image, a blur of what is behind, a picture and a before-or-after part each take the whole box',()=>{
    for(const [more,kind] of [[{ground:.5},'ground'],[{image:true},'image'],[{behind:true},'blur behind'],[{replaced:true},'graphic'],[{pseudo:true},'before or after']]){
      const s=one(more);expect(s).toHaveLength(1);expect(s[0].kind).toBe(kind);expect(s[0].rect).toEqual([10,10,50,30]);expect(s[0].name).toBe('div.x');
    }
  });
  it('words take their own lines, not the box',()=>{
    const s=one({texts:[[12,12,40,20],[12,20,30,28]]});
    expect(s.map(x=>x.kind)).toEqual(['words','words']);expect(rects(s)).toEqual([[12,12,40,20],[12,20,30,28]]);
  });
  it('words with a shadow reach as far as the shadow',()=>{
    expect(rects(one({texts:[[12,12,40,20]],textShadow:'rgb(0, 0, 0) 1px 2px 3px'}))).toEqual([[7,7,45,25]]);
  });
  it('a border alone takes its four strips, not the inside',()=>{
    const s=one({border:[2,3,4,5]});
    expect(s.every(x=>x.kind==='border')).toBe(true);
    expect(rects(s)).toEqual([[10,10,50,12],[47,10,50,30],[10,26,50,30],[10,10,15,30]]);
  });
  it('an outline alone takes a ring outside the box',()=>{
    const s=one({outline:2});
    expect(s.every(x=>x.kind==='outline')).toBe(true);
    expect(rects(s)).toEqual([[8,8,52,10],[50,8,52,32],[8,30,52,32],[8,8,10,32]]);
  });
  it('a shadow takes the box and its reach; a ground with a shadow or an outline is grown by it',()=>{
    expect(one({boxShadow:'rgba(0, 0, 0, 0.3) 0px 4px 6px 2px'})).toEqual([{name:'div.x',kind:'shadow',rect:[-2,-2,62,42]}]);
    expect(rects(one({ground:1,boxShadow:'rgba(0, 0, 0, 0.3) 0px 4px 6px 2px'}))).toEqual([[-2,-2,62,42]]);
    expect(rects(one({ground:1,outline:3}))).toEqual([[7,7,53,33]]);
  });
  it('a line is its stroke: the points along it and half its width',()=>{
    const line={points:[[0,0],[1,1],[2,2]],half:.5};
    expect(one({tag:'line',name:'line',rect:[0,0,2,2],line})).toEqual([{name:'line',kind:'line',points:line.points,half:.5}]);
  });
  it('a filled shape takes its box, grown by half its stroke',()=>{
    expect(one({tag:'circle',name:'circle',fill:true,stroke:1})).toEqual([{name:'circle',kind:'shape',rect:[9,9,51,31]}]);
  });
  it('a box with no size is no shape',()=>{
    expect(one({rect:[10,10,10,30],ground:1})).toEqual([]);
  });
});

describe('how far a shadow reaches',()=>{
  it('none reaches nowhere; the farthest of several counts; an inner shadow does not reach out',()=>{
    expect(shadowReach('none')).toBe(0);
    expect(shadowReach('rgb(0, 0, 0) 1px 2px 3px')).toBe(5);
    expect(shadowReach('rgba(0, 0, 0, 0.3) 0px 4px 6px 2px')).toBe(12);
    expect(shadowReach('rgba(0, 0, 0, 0.3) 0px 1px 2px 0px, rgba(10, 20, 30, 0.5) -8px 0px 4px 1px')).toBe(13);
    expect(shadowReach('rgb(0, 0, 0) 0px 0px 10px 5px inset')).toBe(0);
  });
});

describe('which pixels are under a box',()=>{
  it('a pixel is under a box by its own centre, with one pixel of grace',()=>{
    const c=coverOf([{name:'a',kind:'ground',rect:[10,10,12,11]}],30,30);
    const under=[];for(let k=0;k<900;k++)if(c.at(k))under.push([k%30,Math.floor(k/30)]);
    // Centres at .5: columns 9 to 12 (centres 9.5 to 12.5 within 9..13), rows 9 to 11 (centres within 9..12).
    expect(under).toEqual([9,10,11].flatMap(y=>[9,10,11,12].map(x=>[x,y])));
    expect(c.pixels).toBe(12);expect(c.by).toEqual([12]);
    expect(coverOf([{name:'a',kind:'ground',rect:[10,10,12,11]}],30,30,{grace:0}).pixels).toBe(2);
  });
  it('names the first box over a pixel, and counts each box',()=>{
    const c=coverOf([{name:'a',kind:'ground',rect:[0,0,4,4]},{name:'b',kind:'words',rect:[2,2,6,6]}],20,20,{grace:0});
    expect(c.at(0)).toBe(1);expect(c.at(3*20+3)).toBe(1);expect(c.at(5*20+5)).toBe(2);expect(c.at(10*20+10)).toBe(0);
    expect(c.by).toEqual([16,16]);expect(c.pixels).toBe(28);
  });
  it('a line covers the pixels along its stroke, not its frame',()=>{
    const points=[];for(let i=0;i<=100;i++)points.push([10+i,10+i]);
    const c=coverOf([{name:'l',kind:'line',points,half:.5}],130,130);
    expect(c.at(60*130+60)).toBe(1);expect(c.at(60*130+61)).toBe(1);
    expect(c.at(20*130+100)).toBe(0);expect(c.at(100*130+20)).toBe(0);
    expect(c.pixels).toBeLessThan(100*8);expect(c.pixels).toBeGreaterThan(100);
  });
  it('a box beyond the picture covers nothing and breaks nothing',()=>{
    expect(coverOf([{name:'a',kind:'ground',rect:[-50,-50,-10,-10]},{name:'b',kind:'ground',rect:[25,25,90,90]}],30,30,{grace:0}).by).toEqual([0,25]);
  });
});

const chrome=process.env.CARDIAC_CHROME||'/opt/pplx-chromium/chrome',asked=process.env.ANCHOR_SITES_BROWSER==='1';
const html=`<!doctype html><meta charset="utf-8"><style>
 html,body{margin:0;background:#101418;font:16px/1 monospace;color:#f3f0e9}
 #priorbeat-heart{position:absolute;left:0;top:0;width:400px;height:300px;background:#203040}
 canvas{position:absolute;left:0;top:0;width:400px;height:300px}
 #over{position:fixed;inset:0;pointer-events:none}
 #over>*{position:absolute}
 .hide #over{visibility:hidden}
 #ground{left:20px;top:20px;width:40px;height:30px;background:rgba(200,30,30,.6)}
 #border{left:100px;top:20px;width:60px;height:40px;border:2px solid #fff}
 #words{left:200px;top:30px;margin:0;white-space:pre}
 #shadow{left:40px;top:120px;width:30px;height:30px;box-shadow:0 0 6px 2px #fff}
 #spot{left:300px;top:200px;width:44px;height:44px;border:0;padding:0;background:none;appearance:none;border-radius:50%}
 #clear{left:250px;top:120px;width:40px;height:40px;background:#fff;opacity:0}
 #unseen{left:320px;top:40px;visibility:hidden}
 #empty{left:0;top:0;width:400px;height:300px}
 svg{left:0;top:0;width:100%;height:100%;overflow:visible}
 svg line{stroke:#fff;stroke-width:1px;vector-effect:non-scaling-stroke;fill:none}
 svg circle{fill:#fff;stroke:none}
</style><div id="priorbeat-heart"><canvas width="400" height="300"></canvas></div>
<div id="over"><div id="ground"></div><div id="border"></div><p id="words">Mitral ring</p><div id="shadow"></div>
<button id="spot" type="button" aria-label="spot"></button><div id="clear"></div><p id="unseen">not seen</p><div id="empty"></div>
<svg><line id="slant" x1="120" y1="110" x2="330" y2="260"></line><circle id="dot" cx="120" cy="110" r="3"></circle></svg></div>`;

describe('the real-browser run and its word',()=>{
  it('says whether the real-browser run was asked for',()=>{
    console.log(asked?`ANCHOR_SITES_BROWSER=1: the real-browser test runs, with the browser at ${chrome}`
      :'ANCHOR_SITES_BROWSER is not 1: the real-browser test is SKIPPED. This is not the merge\'s run.');
    expect(typeof asked).toBe('boolean');
  });
});

describe.skipIf(!asked)('in a real browser, on a page made here (ANCHOR_SITES_BROWSER=1)',()=>{
  it('finds every pixel the page\'s boxes change, and no box that paints nothing',async()=>{
    expect(existsSync(chrome),`ANCHOR_SITES_BROWSER=1 asks for a real browser and none is at ${chrome}`).toBe(true);
    const {chromium}=await import('playwright-core'),{default:sharp}=await import('sharp');
    // The browser keeps a profile; it is given one folder that stays, so nothing is removed when the browser closes.
    const profile=join(tmpdir(),'anchor-sites-page-boxes-test-profile');mkdirSync(profile,{recursive:true});
    const W=400,H=300,ctx=await chromium.launchPersistentContext(profile,{executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage'],viewport:{width:W,height:H},deviceScaleFactor:1});
    try{
      const page=await ctx.newPage();await page.setContent(html);
      const shot=async()=>(await sharp(await page.screenshot()).ensureAlpha().raw().toBuffer());
      const records=await page.evaluate(readPage,{within:[0,0,W,H]}),withBoxes=await shot();
      await page.evaluate(()=>document.documentElement.classList.add('hide'));
      const without=await shot(),shapes=paintedShapes(records),cover=coverOf(shapes,W,H);
      const names=[...new Set(shapes.map(s=>s.name.split(' ')[0]))].sort();
      expect(names).toEqual(['circle#dot','div#border','div#ground','div#shadow','line#slant','p#words']);
      let changed=0,missed=0;const perShape=new Array(shapes.length).fill(0);
      for(let k=0;k<W*H;k++){
        if(withBoxes[4*k]===without[4*k]&&withBoxes[4*k+1]===without[4*k+1]&&withBoxes[4*k+2]===without[4*k+2])continue;
        changed++;const s=cover.at(k);if(s)perShape[s-1]++;else missed++;
      }
      expect(changed).toBeGreaterThan(2000);
      expect(missed).toBe(0);
      // Every shape named is one that changed the picture.
      const changedBy={};shapes.forEach((s,i)=>{const n=s.name.split(' ')[0];changedBy[n]=(changedBy[n]??0)+perShape[i];});
      for(const n of names)expect(changedBy[n],n).toBeGreaterThan(0);
      // The slanted line is found along its stroke: its frame is 210 by 150 pixels, its stroke about 258 long.
      const slant=shapes.findIndex(s=>s.name.startsWith('line#slant'));
      expect(shapes[slant].kind).toBe('line');
      expect(cover.by[slant]).toBeLessThan(258*5);
      // The border is found as its strips: the inside of the frame is not under a box.
      expect(cover.at(40*W+130)).toBe(0);
      // The bare button, the see-through box, the unseen words and the empty layer are under no box.
      for(const [x,y] of [[322,222],[270,140],[340,45],[380,280]])expect(cover.at(y*W+x),x+','+y).toBe(0);
    }finally{await ctx.close();}
  },120000);
});
