// Read a WOFF2 font file with Node alone: no package, no Python.
// Enough of the format to answer the questions the font test asks:
// which characters it has, which weights, which layout features, and
// whether the tabular figures share one width.
import {brotliDecompressSync} from 'node:zlib';

// WOFF2 names its common tables by number (W3C WOFF2, section 5.2).
const KNOWN=['cmap','head','hhea','hmtx','maxp','name','OS/2','post','cvt ','fpgm','glyf','loca','prep','CFF ','VORG','EBDT',
  'EBLC','gasp','hdmx','kern','LTSH','PCLT','VDMX','vhea','vmtx','BASE','GDEF','GPOS','GSUB','EBSC','JSTF','MATH','CBDT','CBLC',
  'COLR','CPAL','SVG ','sbix','acnt','avar','bdat','bloc','bsln','cvar','fdsc','feat','fmtx','fvar','gvar','hsty','just','lcar',
  'mort','morx','opbd','prop','trak','Zapf','Silf','Glat','Gloc','Feat','Sill'];

export function readWoff2(bytes){
  const b=Buffer.from(bytes);
  if(b.toString('latin1',0,4)!=='wOF2')throw new Error('not a WOFF2 file');
  const numTables=b.readUInt16BE(12),compressed=b.readUInt32BE(20);
  let at=48;
  const base128=()=>{let v=0;for(let i=0;i<5;i++){const c=b[at++];v=v*128+(c&127);if(!(c&128))return v;}throw new Error('bad table length');};
  const entries=[];
  for(let i=0;i<numTables;i++){
    const flags=b[at++],index=flags&63,version=flags>>6;
    let tag;
    if(index===63){tag=b.toString('latin1',at,at+4);at+=4;}else tag=KNOWN[index];
    const origLength=base128();
    // glyf and loca are transformed at version 0; every other table at any version but 0.
    const transformed=tag==='glyf'||tag==='loca'?version===0:version!==0;
    const length=transformed?base128():origLength;
    entries.push({tag,version,transformed,origLength,length});
  }
  const data=brotliDecompressSync(b.subarray(at,at+compressed));
  const tables={};let offset=0;
  for(const e of entries){tables[e.tag]={...e,data:data.subarray(offset,offset+e.length)};offset+=e.length;}
  if(offset!==data.length)throw new Error('table lengths do not add up');
  return tables;
}

// Character code -> glyph number, from the widest Unicode cmap in the file.
export function characterMap(tables){
  const d=tables.cmap.data,n=d.readUInt16BE(2);let best=null;
  for(let i=0;i<n;i++){
    const platform=d.readUInt16BE(4+i*8),encoding=d.readUInt16BE(6+i*8),offset=d.readUInt32BE(8+i*8),format=d.readUInt16BE(offset);
    const unicode=platform===0||(platform===3&&(encoding===1||encoding===10));
    if(unicode&&(format===4||format===12)&&(!best||format>best.format))best={format,offset};
  }
  if(!best)throw new Error('no Unicode character map');
  const map=new Map(),o=best.offset;
  if(best.format===12){
    const groups=d.readUInt32BE(o+12);
    for(let g=0;g<groups;g++){
      const start=d.readUInt32BE(o+16+g*12),end=d.readUInt32BE(o+20+g*12),glyph=d.readUInt32BE(o+24+g*12);
      for(let c=start;c<=end;c++)map.set(c,glyph+c-start);
    }
  }else{
    const seg=d.readUInt16BE(o+6)/2,ends=o+14,starts=ends+seg*2+2,deltas=starts+seg*2,ranges=deltas+seg*2;
    for(let s=0;s<seg;s++){
      const end=d.readUInt16BE(ends+s*2),start=d.readUInt16BE(starts+s*2),delta=d.readUInt16BE(deltas+s*2),range=d.readUInt16BE(ranges+s*2);
      for(let c=start;c<=end&&c!==0xffff;c++){
        let glyph;
        if(range===0)glyph=(c+delta)&0xffff;
        else{glyph=d.readUInt16BE(ranges+s*2+range+(c-start)*2);if(glyph)glyph=(glyph+delta)&0xffff;}
        if(glyph)map.set(c,glyph);
      }
    }
  }
  return map;
}

// Advance width of every glyph, in font units, at the font's default weight.
export function advances(tables){
  const count=tables.hhea.data.readUInt16BE(34),glyphs=tables.maxp.data.readUInt16BE(4),d=tables.hmtx.data;
  // A transformed hmtx is one flag byte, then the widths alone; a plain one pairs each width with a bearing.
  const read=tables.hmtx.transformed?i=>d.readUInt16BE(1+i*2):i=>d.readUInt16BE(i*4);
  return Array.from({length:glyphs},(_,g)=>read(Math.min(g,count-1)));
}

// The variation axes: tag -> {min, default, max}.
export function axes(tables){
  if(!tables.fvar)return {};
  const d=tables.fvar.data,start=d.readUInt16BE(4),count=d.readUInt16BE(8),size=d.readUInt16BE(10),fixed=o=>d.readInt32BE(o)/65536,out={};
  for(let i=0;i<count;i++){
    const o=start+i*size;
    out[d.toString('latin1',o,o+4)]={min:fixed(o+4),default:fixed(o+8),max:fixed(o+12)};
  }
  return out;
}

export function metrics(tables){
  const os2=tables['OS/2'].data,version=os2.readUInt16BE(0);
  return {unitsPerEm:tables.head.data.readUInt16BE(18),capHeight:version>=2?os2.readInt16BE(88):null,
    xHeight:version>=2?os2.readInt16BE(86):null,ascent:tables.hhea.data.readInt16BE(4),descent:tables.hhea.data.readInt16BE(6)};
}

// Name records (Windows, Unicode): id -> text.
export function names(tables){
  const d=tables.name.data,count=d.readUInt16BE(2),strings=d.readUInt16BE(4),out={};
  for(let i=0;i<count;i++){
    const o=6+i*12,platform=d.readUInt16BE(o),id=d.readUInt16BE(o+6),length=d.readUInt16BE(o+8),offset=d.readUInt16BE(o+10);
    if(platform!==3)continue;
    const raw=Buffer.from(d.subarray(strings+offset,strings+offset+length));
    out[id]=raw.swap16().toString('utf16le');
  }
  return out;
}

export function featureTags(tables,table='GSUB'){
  if(!tables[table])return [];
  const d=tables[table].data,list=d.readUInt16BE(6),count=d.readUInt16BE(list);
  return [...new Set(Array.from({length:count},(_,i)=>d.toString('latin1',list+2+i*6,list+6+i*6)))];
}

// Glyph -> glyph, for every one-for-one swap a GSUB feature makes (lookup type 1,
// also when wrapped in an extension lookup, type 7).
export function singleSubstitutions(tables,tag){
  const d=tables.GSUB.data,features=d.readUInt16BE(6),lookups=d.readUInt16BE(8),map=new Map();
  const coverage=o=>{
    const format=d.readUInt16BE(o),count=d.readUInt16BE(o+2),glyphs=[];
    if(format===1)for(let i=0;i<count;i++)glyphs.push(d.readUInt16BE(o+4+i*2));
    else for(let i=0;i<count;i++){
      const start=d.readUInt16BE(o+4+i*6),end=d.readUInt16BE(o+6+i*6);
      for(let g=start;g<=end;g++)glyphs.push(g);
    }
    return glyphs;
  };
  const single=o=>{
    const format=d.readUInt16BE(o),covered=coverage(o+d.readUInt16BE(o+2));
    if(format===1){const delta=d.readInt16BE(o+4);for(const g of covered)map.set(g,(g+delta)&0xffff);}
    else covered.forEach((g,i)=>map.set(g,d.readUInt16BE(o+6+i*2)));
  };
  for(let f=0;f<d.readUInt16BE(features);f++){
    const record=features+2+f*6;
    if(d.toString('latin1',record,record+4)!==tag)continue;
    const feature=features+d.readUInt16BE(record+4);
    for(let i=0;i<d.readUInt16BE(feature+2);i++){
      const lookup=lookups+d.readUInt16BE(lookups+2+d.readUInt16BE(feature+4+i*2)*2),type=d.readUInt16BE(lookup);
      for(let s=0;s<d.readUInt16BE(lookup+4);s++){
        const sub=lookup+d.readUInt16BE(lookup+6+s*2);
        if(type===1)single(sub);
        else if(type===7&&d.readUInt16BE(sub+2)===1)single(sub+d.readUInt32BE(sub+4));
      }
    }
  }
  return map;
}

// The figures 0 to 9 as the tnum feature sets them: glyph numbers and their widths.
export function tabularFigures(tables){
  const cmap=characterMap(tables),swap=singleSubstitutions(tables,'tnum'),width=advances(tables);
  const plain=Array.from({length:10},(_,i)=>cmap.get(48+i)),tabular=plain.map(g=>swap.get(g));
  return {hasFeature:featureTags(tables).includes('tnum'),plain,tabular,
    plainWidths:plain.map(g=>width[g]),tabularWidths:tabular.map(g=>g===undefined?null:width[g])};
}
