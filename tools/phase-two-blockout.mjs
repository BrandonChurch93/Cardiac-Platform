import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {lstatSync,readFileSync,realpathSync} from 'node:fs';
import {isAbsolute,join} from 'node:path';
import {kit,systemPath} from './phase-two-witness.mjs';

// Local names in an explicitly supplied private directory. Never fetch, publish,
// copy into the checkout, or put any of these payloads in the public repository.
export const films=[
  ['canonical-175.jsonl','Canonical 175 rows',93825,'dc0f81aa11ac708ec08670d7b8f34a6a71607984870503c3fd0e53963b852969'],
  ['take-map.json','take-map.json',1105822,'59f2c407bcef0a0fddc60fb80bfd7f13a4bab7630d2320d97e0207acb21d352a'],
  ['private-blockout-2700-review.mkv','private-blockout-2700-review.mkv',9820401,'552c0ab4afa60c3b416843841126af58f66bce3f79cb88cbac99115cfb900b96']
];
const sha=b=>createHash('sha256').update(b).digest('hex');
export class Unavailable extends Error {}
export function checkFilmIdentities(progress){
  for(const [,label,size,h] of films){
    // Pin the association, not just three unrelated strings somewhere in the ledger.
    const record=label==='Canonical 175 rows'?label+': ':String.fromCharCode(96)+label+String.fromCharCode(96)+(label.endsWith('.mkv')?', ':' ');
    assert(progress.includes(record+size.toLocaleString('en-US')+' B, SHA-256 '+String.fromCharCode(96)+h+String.fromCharCode(96)),
      'Committed ledger identity missing or changed: '+label);
  }
}
export function checkFilmProbe(probe,map){
  assert.equal(probe.streams.length,1,'Expected exactly one stream; audio/auxiliary streams are not allowed');
  const s=probe.streams[0];
  assert.deepEqual([s.codec_type,s.codec_name,s.width,s.height,s.r_frame_rate,s.avg_frame_rate,s.time_base,s.nb_read_packets],
    ['video','h264',960,540,'30/1','30/1','1/1000','2700']);
  assert.deepEqual([probe.format.start_time,probe.format.duration],['0.000000','90.000000']);
  assert.equal(probe.packets.length,2700);assert.equal(map.frames.length,2700);
  for(let i=0;i<2700;i++){
    const p=probe.packets[i],r=map.frames[i];assert.equal(r.frame,i,'Map position '+i);
    assert.equal(p.stream_index,0);assert.equal(p.dts,p.pts);assert(Number.isSafeInteger(p.pts)&&
      Math.abs(p.pts*3-i*100)<=2&&(!i||p.pts>probe.packets[i-1].pts),'Wrong slot at '+i);
    assert.match(r.h264PacketSHA256,/^[a-f0-9]{64}$/);assert.equal(p.data_hash,'SHA256:'+r.h264PacketSHA256,'Packet mismatch at '+i);
  }
}
export function readFilmPayloads(root,identities){
  const roster=identities.map(([n,,size])=>n+' ('+size+' B)').join(', ');
  if(!root)throw new Unavailable('explicit CARDIAC_PHASE2_BLOCKOUT_DIR not given; required private bytes: '+roster);
  assert(isAbsolute(root),'Use an absolute private directory');
  let base;try{base=realpathSync(root);}catch(e){if(e.code==='ENOENT')throw new Unavailable('directory absent; required: '+roster);throw e;}
  const missing=[],buffers=identities.map(([name,,size,digest])=>{
    const f=join(base,name);let stat;try{stat=lstatSync(f);}catch(e){if(e.code==='ENOENT'){missing.push(name+' ('+size+' B)');return;}throw e;}
    assert(stat.isFile()&&stat.size===size,'Wrong file type/size: '+name);
    const b=readFileSync(f);assert.equal(b.length,size);assert.equal(sha(b),digest,'SHA-256 mismatch: '+name);return b;
  });
  if(missing.length)throw new Unavailable('missing private bytes: '+missing.join(', '));
  return buffers;
}
export function checkPrivateFilm(progress,root){
  checkFilmIdentities(progress);
  const buffers=readFilmPayloads(root,films);
  // Feed exactly the bytes already hashed. No filename lookup after validation,
  // no display, no renderer, no encoder, no inferred captures, no FFmpeg output file.
  const {programs,env}=kit();
  if(!programs.ffprobe)throw new Unavailable('ffprobe not found in '+systemPath.join(', ')+'; private payload hashes verified, packets not read');
  const info=JSON.parse(execFileSync(programs.ffprobe,['-v','error','-protocol_whitelist','pipe','-f','matroska','-threads','1',
    '-count_packets','-show_packets','-show_data_hash','sha256','-show_entries',
    'packet=stream_index,pts,dts,data_hash:stream=codec_type,codec_name,width,height,r_frame_rate,avg_frame_rate,time_base,nb_read_packets:format=start_time,duration',
    '-of','json','-i','pipe:0'],{input:buffers[2],maxBuffer:4<<20,timeout:120000,env}));
  checkFilmProbe(info,JSON.parse(buffers[1]));return 'all three private payload hashes verified; 2700 ordered and timed video packet hashes, 960×540, 30 fps, 90.000 s, one video, no audio; no regenerated pictures';
}
