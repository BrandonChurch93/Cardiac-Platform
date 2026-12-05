// Measure the capital ratio (capital height over font size) of the shipped
// interface font two ways: from the font's own tables, and from the pixels
// Chromium paints. Writes pipeline/fonts/cap-measure.json.
//
//   node pipeline/fonts/measure-caps.mjs
//
// The browser is the workspace's own (CARDIAC_CHROME, else /opt/pplx-chromium/chrome).
// The font reaches the page as a data URL, so nothing is fetched from anywhere.
import {mkdtempSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import sharp from 'sharp';
import {axes,metrics,names,readWoff2} from './woff2.mjs';

const config=JSON.parse(readFileSync('config/showcase.json','utf8'));
const manifest=JSON.parse(readFileSync('pipeline/fonts/manifest.json','utf8'));
const file=manifest.shipped.file,bytes=readFileSync(file),tables=readWoff2(bytes);
const family=names(tables)[1],table=metrics(tables),ratio=table.capHeight/table.unitsPerEm;
const weight=config.layout.text.weightOnGlass,share=config.layout.text.minCapShare;
const executable=process.env.CARDIAC_CHROME??'/opt/pplx-chromium/chrome';

const css='@font-face{font-family:"'+family+'";src:url(data:font/woff2;base64,'+bytes.toString('base64')+') format("woff2");'+
  'font-weight:'+axes(tables).wght.min+' '+axes(tables).wght.max+';font-style:normal;font-display:block}'+
  'html,body{margin:0;background:#fff}'+
  // No fallback family: if the font did not load, nothing of ours would paint and the check below fails.
  '.g{position:absolute;left:40px;color:#000;font-family:"'+family+'";font-weight:'+weight+';line-height:1.5;white-space:pre;font-variant-numeric:tabular-nums}';

const launch=env=>chromium.launch({executablePath:executable,headless:true,env:{...process.env,...env},
  args:['--no-sandbox','--disable-dev-shm-usage','--no-first-run','--disable-background-networking']});
// Two passes. "asThisMachinePaints" is the browser as the repo's other tools start it: this Linux
// machine fits letters to whole pixels (fontconfig hinting). "hintingOff" switches that off through a
// fontconfig file of its own, so the outline is painted where it falls, as a Mac does. The browser
// flag --font-render-hinting=none changed nothing here, so it is not used.
const noHinting=join(mkdtempSync(join(tmpdir(),'cardiac-fonts-')),'fonts.conf');
writeFileSync(noHinting,'<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig>'+
  '<include ignore_missing="yes">/etc/fonts/fonts.conf</include>'+
  ['font','pattern'].map(t=>'<match target="'+t+'"><edit name="hinting" mode="assign"><bool>false</bool></edit>'+
    '<edit name="autohint" mode="assign"><bool>false</bool></edit>'+
    '<edit name="hintstyle" mode="assign"><const>hintnone</const></edit></match>').join('')+'</fontconfig>');
const modes={asThisMachinePaints:{},hintingOff:{FONTCONFIG_FILE:noHinting}};
const result={about:'Written by pipeline/fonts/measure-caps.mjs. Painted heights are Chromium pixels, black text on white, in CSS px. '+
    'Coverage is 1 minus a pixel\'s brightness. inkRows counts rows with any ink darker than 2%. halfRows counts rows whose darkest pixel is at least half covered. '+
    'heightPx adds the darkest coverage of every row, measured against the letter\'s usual row (its median), so a part-covered top or bottom row counts as a part of a row.',
  browser:null,font:{file,sha256:manifest.shipped.sha256,family,weight},
  fromTables:{unitsPerEm:table.unitsPerEm,capHeight:table.capHeight,capRatio:ratio},paintedWith:null,painted:{},floor:{},tabularFigures:null};

// Paint one string, return what the rows of pixels say.
async function paint(page,scale,text,sizePx,extra=''){
  await page.evaluate(([text,sizePx,extra])=>{
    document.body.innerHTML='<div class="g" id="g" style="top:60px;font-size:'+sizePx+'px;'+extra+'">'+text+'</div>';
  },[text,sizePx,extra]);
  await page.evaluate(()=>document.fonts.ready);
  const box=await page.evaluate(()=>{const r=document.getElementById('g').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};});
  const clip={x:Math.floor(box.x-20),y:Math.floor(box.y-20),width:Math.ceil(box.w+40),height:Math.ceil(box.h+40)};
  const png=await page.screenshot({clip,type:'png'});
  const {data,info}=await sharp(png).greyscale().raw().toBuffer({resolveWithObject:true});
  const rowMax=[];
  for(let y=0;y<info.height;y++){
    let m=0;
    for(let x=0;x<info.width;x++){const c=1-data[y*info.width+x]/255;if(c>m)m=c;}
    rowMax.push(m);
  }
  const inked=rowMax.filter(c=>c>0.02),half=rowMax.filter(c=>c>=0.5).length;
  const usual=[...inked].sort((a,b)=>a-b)[Math.floor(inked.length/2)]??1;
  const height=inked.reduce((a,c)=>a+Math.min(c,usual),0)/usual;
  const round=v=>Math.round(v*1000)/1000;
  return {inkRows:round(inked.length/scale),halfRows:round(half/scale),heightPx:round(height/scale)};
}

for(const [mode,env] of Object.entries(modes)){
 const browser=await launch(env);
 result.browser=browser.version();result.painted[mode]={};result.floor[mode]={};
 try{
  for(const scale of [1,8]){
    const context=await browser.newContext({viewport:{width:600,height:400},deviceScaleFactor:scale});
    const page=await context.newPage();
    await page.setContent('<!doctype html><meta charset="utf-8"><style>'+css+'</style><body></body>');
    const loaded=await page.evaluate(async([family,weight])=>{
      await document.fonts.load(weight+' 100px "'+family+'"','H0');
      return document.fonts.check(weight+' 100px "'+family+'"','H0');
    },[family,weight]);
    if(!loaded)throw new Error('the font did not load in the browser');
    // Which face really painted: ask the browser.
    await page.evaluate(()=>{document.body.innerHTML='<div class="g" id="g" style="top:60px;font-size:100px">HE08</div>';});
    const cdp=await context.newCDPSession(page);
    await cdp.send('DOM.enable');await cdp.send('CSS.enable');
    const {root}=await cdp.send('DOM.getDocument'),{nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'#g'});
    let used=[];
    for(let tries=0;tries<20&&!used.length;tries++){
      // The answer is empty until the letters have been laid out and painted once.
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
      used=(await cdp.send('CSS.getPlatformFontsForNode',{nodeId})).fonts;
    }
    if(used.length!==1||!used[0].isCustomFont||used[0].familyName!==family)throw new Error('another face painted: '+JSON.stringify(used));
    result.paintedWith=used[0];

    const at=result.painted[mode]['devicePixelRatio'+scale]={};
    // The limit judges the letter as the product sets it: optical size follows the font size (32 at 100 px).
    // The second pass pins optical size 14, the cut that paints the small text near the floor.
    for(const [label,extra] of [['opticalSizeAuto',''],['opticalSize14','font-variation-settings:"opsz" 14;']]){
      at[label]={};
      for(const glyph of ['H','E','0','8']){
        const m=await paint(page,scale,glyph,100,extra);
        at[label][glyph]={...m,ratio:Math.round(m.heightPx*10)/1000};
      }
    }
    if(scale===1){
      // Figures of equal width, as the browser lays them out at the weight for text on glass.
      result.tabularFigures=await page.evaluate(()=>{
        const widths=on=>{
          document.body.innerHTML=[...'0123456789'].map(d=>'<span class="g" style="top:60px;font-size:100px;font-variant-numeric:'+on+'">'+d+'</span>').join('');
          return [...document.querySelectorAll('span')].map(s=>Math.round(s.getBoundingClientRect().width*1000)/1000);
        };
        const tabular=widths('tabular-nums'),plain=widths('normal');
        return {tabularWidthsPx:tabular,plainWidthsPx:plain,equal:new Set(tabular).size===1};
      });
      // The floor at each judged size: the smallest font size whose capital reaches the share of the height.
      for(const [name,size] of Object.entries(config.layout.sizes)){
        const capPx=share*size.height,exact=capPx/ratio,up=Math.ceil(exact*100)/100,whole=Math.ceil(exact-1e-9);
        const rows=Math.ceil(capPx-1e-9),forRows=Math.ceil(rows/ratio*100)/100;
        const row={screen:size.width+'x'+size.height,capitalPx:Math.round(capPx*1e4)/1e4,
          smallestFontPx:Math.round(exact*1e4)/1e4,smallestFontPxTo2Places:up,smallestWholeFontPx:whole,
          wholeRowsOfInkWanted:rows,fontPxForThoseRowsByTables:forRows,paintedH:{}};
        for(const px of [...new Set([up,whole,forRows])].sort((a,b)=>a-b)){
          const m=await paint(page,1,'H',px);
          row.paintedH[px+'px']={capitalByTablesPx:Math.round(px*ratio*1000)/1000,...m};
        }
        result.floor[mode][name]=row;
      }
    }
    await context.close();
  }
 }finally{await browser.close();}
}

writeFileSync('pipeline/fonts/cap-measure.json',JSON.stringify(result,null,1)+'\n');
console.log(JSON.stringify(result,null,1));
