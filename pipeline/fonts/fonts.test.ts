import {createHash} from 'node:crypto';
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {describe,expect,it} from 'vitest';
import config from '../../config/showcase.json';
import manifest from './manifest.json';
import {axes,characterMap,featureTags,metrics,names,readWoff2,tabularFigures} from './woff2.mjs';

// The interface font the product serves from itself (ASSETS.md, "Cleared source
// and font record"; kit/05-ARCHITECTURE.md, build-time tools). These tests fail
// when the shipped file is not the one the recipe made, when its licence is not
// beside it, or when its figures of equal width are gone.

// The pin, as ASSETS.md gives it. Not read from the manifest: a wrong manifest must not pass.
const SOURCE_SHA256='693b77d4f32ee9b8bfc995589b5fad5e99adf2832738661f5402f9978429a8e3';
const LICENCE_SHA256='262481e844521b326f5ecd053e59b98c8b2da78c8ee1bdbb6e8174305e54935a';

const sha=(file:string)=>createHash('sha256').update(readFileSync(file)).digest('hex');
const fontFile=manifest.shipped.file,licenceFile=manifest.licence.file,noticeFile=manifest.notice;
const font=()=>readWoff2(readFileSync(fontFile));

describe('the pinned source',()=>{
  it('is the upstream Inter Variable 4.1 file, byte for byte, with its licence beside it',()=>{
    expect(sha('pipeline/fonts/source/InterVariable.woff2')).toBe(SOURCE_SHA256);
    expect(sha('pipeline/fonts/source/LICENSE.txt')).toBe(LICENCE_SHA256);
    expect(manifest.source.sha256).toBe(SOURCE_SHA256);
    expect(manifest.licence.sha256).toBe(LICENCE_SHA256);
  });
});

describe('the shipped font',()=>{
  it('is in public/fonts and is the file the recipe made',()=>{
    expect(fontFile.startsWith('public/fonts/')).toBe(true);
    expect(existsSync(fontFile),fontFile+' is missing').toBe(true);
    expect(statSync(fontFile).size).toBe(manifest.shipped.bytes);
    expect(sha(fontFile)).toBe(manifest.shipped.sha256);
    expect(manifest.shipped.sha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it('is not passed off as upstream: only the unmodified file may be called Inter',()=>{
    for(const name of readdirSync('public/fonts').filter(n=>/^inter/i.test(n)&&/\.(woff2?|ttf|otf)$/i.test(n)))
      expect(sha(join('public/fonts',name)),name+' carries the upstream name but is not the upstream file').toBe(SOURCE_SHA256);
    if(sha(fontFile)===SOURCE_SHA256)return;
    expect(manifest.shipped.modified).toBe(true);
    const n=names(font());
    expect(n[1]).toBe(manifest.shipped.family);
    for(const id of [1,4,6,16,25])if(n[id]!==undefined)expect(n[id],'name '+id).not.toMatch(/inter/i);
    // The authors' copyright stays; the description says what the file is.
    expect(n[0]).toMatch(/Inter Project Authors/);
    expect(n[10]).toMatch(/Modified copy of Inter Variable 4\.1/);
  });

  it('has the full licence text beside it, unchanged',()=>{
    expect(licenceFile.startsWith('public/fonts/')).toBe(true);
    expect(existsSync(licenceFile),licenceFile+' is missing').toBe(true);
    expect(sha(licenceFile)).toBe(LICENCE_SHA256);
    const text=readFileSync(licenceFile,'utf8');
    expect(text).toContain('Copyright (c) 2016 The Inter Project Authors');
    expect(text).toContain('SIL OPEN FONT LICENSE Version 1.1');
  });

  it('has a notice beside it that names the original, its hash and this file\'s hash',()=>{
    expect(existsSync(noticeFile),noticeFile+' is missing').toBe(true);
    const text=readFileSync(noticeFile,'utf8');
    expect(text).toContain(SOURCE_SHA256);
    expect(text).toContain(sha(fontFile));
    expect(text).toContain('MODIFIED');
    expect(text).toContain('SIL Open Font License, Version 1.1');
  });

  it('has figures of equal width (limit "text"): the tnum feature and ten figures that share one width',()=>{
    const t=font(),figures=tabularFigures(t);
    expect(featureTags(t)).toContain('tnum');
    expect(figures.hasFeature).toBe(true);
    expect(figures.tabular.every(g=>g!==undefined),'tnum does not reach every figure 0 to 9').toBe(true);
    expect(new Set(figures.tabular).size).toBe(10);
    expect(new Set(figures.tabularWidths).size,'tabular figures differ in width: '+figures.tabularWidths).toBe(1);
    // The plain figures are not equal in width, so the feature is what makes them so.
    expect(new Set(figures.plainWidths).size).toBeGreaterThan(1);
  });

  it('has the weight for text on glass, and every weight the interface style sheets declare',()=>{
    const wght=axes(font()).wght;
    expect(wght,'no weight axis').toBeDefined();
    const declared=[config.layout.text.weightOnGlass];
    for(const dir of ['src/ui','src/app']){
      if(!existsSync(dir))continue;
      for(const file of readdirSync(dir).filter(f=>f.endsWith('.css'))){
        const css=readFileSync(join(dir,file),'utf8');
        for(const m of css.matchAll(/font(?:-weight)?:\s*([1-9]\d{2})(?![\d.]*(?:px|r?em|%|v[wh]))\b/g))declared.push(Number(m[1]));
      }
    }
    for(const weight of declared){
      expect(weight,'weight '+weight+' is below the font\'s range').toBeGreaterThanOrEqual(wght.min);
      expect(weight,'weight '+weight+' is above the font\'s range').toBeLessThanOrEqual(wght.max);
    }
  });

  it('has every character found in config/showcase.json and src/copy',()=>{
    const cmap=characterMap(font()),files=['config/showcase.json'];
    const walk=(dir:string)=>{
      if(!existsSync(dir))return;
      for(const name of readdirSync(dir)){
        const path=join(dir,name);
        if(statSync(path).isDirectory())walk(path);else files.push(path);
      }
    };
    walk('src/copy');
    const missing=new Map<string,string>();
    for(const file of files){
      const text=readFileSync(file,'utf8'),found=new Set<number>();
      for(const ch of text)found.add(ch.codePointAt(0)!);
      for(const m of text.matchAll(/\\u([0-9a-fA-F]{4})|\\u\{([0-9a-fA-F]{1,6})\}/g))found.add(parseInt(m[1]??m[2],16));
      for(const cp of found)
        if(cp>=0x20&&cp!==0x7f&&!cmap.has(cp))missing.set('U+'+cp.toString(16).toUpperCase().padStart(4,'0'),file);
    }
    expect([...missing],'not in the shipped font; run python3 pipeline/fonts/subset.py').toEqual([]);
  });

  it('states its capital height in its own tables, the number the text floor may rest on',()=>{
    const m=metrics(font());
    expect(m.unitsPerEm).toBe(manifest.shipped.unitsPerEm);
    expect(m.capHeight).toBe(manifest.shipped.capHeight);
    expect(m.capHeight!/m.unitsPerEm).toBeCloseTo(manifest.shipped.capRatio,6);
  });
});
