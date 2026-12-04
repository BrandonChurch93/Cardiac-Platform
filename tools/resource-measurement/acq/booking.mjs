import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';import {dirname,join} from 'node:path';import {subject,dist} from '../platform.mjs';
const limits={'ordinary-probe':240000,'ordinary-wide-floor':120000,'ordinary-gallery':60000};
const sha=b=>createHash('sha256').update(b).digest('hex');
export function validateBooking(bytes,expected,scope,now){
 assert(/^[a-f0-9]{64}$/.test(expected)&&sha(bytes)===expected,'booking must match exact bytes separately pinned by supervisor');
 const b=JSON.parse(bytes);assert.equal(b.schema,'cardiac-lead-booking/v1');assert.equal(b.subject,subject);assert.equal(b.dist,dist);assert.equal(b.bookedBy,'lead');assert.equal(b.witness,'not independently witnessed');assert.equal(b.windows.length,3);
 const used=new Set(),ids=new Set(),when=[];for(const w of b.windows){assert(Object.hasOwn(limits,w.scope)&&!used.has(w.scope));used.add(w.scope);assert(/^[a-z0-9][a-z0-9-]{0,63}$/.test(w.id)&&!ids.has(w.id));ids.add(w.id);
  const a=Date.parse(w.from),z=Date.parse(w.until);assert(Number.isSafeInteger(a)&&Number.isSafeInteger(z)&&a<z&&z-a<=limits[w.scope]);assert([w.from,w.until].every(t=>/(?:Z|[+-]\d\d:\d\d)$/.test(t)));when.push([a,z]);}
 when.sort((a,b)=>a[0]-b[0]);assert(when.every(([a],i)=>i===0||when[i-1][1]<=a),'overlapping windows');const w=b.windows.find(x=>x.scope===scope);assert(w&&now>=Date.parse(w.from)&&now<Date.parse(w.until),'scope not active');return w;
}
const exclusive=(f,txt)=>fs.writeFileSync(f,txt,{flag:'wx',mode:0o600});
export function recordStart(lock,w,bookingSha,output,now){const p={schema:'cardiac-lead-acquisition/v1',subject,dist,id:w.id,scope:w.scope,from:w.from,until:w.until,witness:'not independently witnessed',bookingSha256:bookingSha,began:new Date(now).toISOString(),pid:process.pid};
 const body=JSON.stringify(p)+'\n';exclusive(lock,body);try{exclusive(join(dirname(lock),'cardiac-consumed-'+w.id),body);exclusive(output,'');exclusive(output+'.booking-start.json',body);}catch(e){fs.unlinkSync(lock);throw e;}return p;}
export function booked(scope,out,file,lock){assert(out&&file&&process.argv.length===5);const bytes=fs.readFileSync(file),now=Date.now(),w=validateBooking(bytes,process.env.CARDIAC_QA_BOOKING_SHA256,scope,now),p=recordStart(lock,w,sha(bytes),out,now);
 let stopped=false;const deadline=()=>{stopped=true;process.exit(124);};const timer=setTimeout(deadline,Math.max(0,Date.parse(w.until)-Date.now()));timer.unref();process.once('SIGTERM',deadline);process.once('SIGINT',deadline);
 process.once('exit',code=>{clearTimeout(timer);const ended=Date.now(),normalActorExit=!stopped&&code===0&&ended<Date.parse(w.until);
  exclusive(out+'.booking-close.json',JSON.stringify({...p,ended:new Date(ended).toISOString(),code,normalActorExit,externalTeardownVerified:false})+'\n');if(normalActorExit)fs.unlinkSync(lock);});return out;}
