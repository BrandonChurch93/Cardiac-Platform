import {readFileSync, writeFileSync, renameSync, existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const file = fileURLToPath(new URL('../kit/CLOCK.json', import.meta.url));
const state = JSON.parse(readFileSync(file, 'utf8'));
const cfg = JSON.parse(readFileSync(new URL('../config/showcase.json', import.meta.url), 'utf8'));
const flags = process.argv.slice(2);
const q = state.quality, now = new Date(), stamp = now.toISOString();
const restart = flags.includes('--start');
const opt = name => flags.find(s => s.startsWith(`--${name}=`))?.split('=').slice(1).join('=');
const phase = opt('phase') ?? state.phase ?? '0';
const elapsed = Math.max(0, (now.getTime()-Date.parse(state.lastTickAt ?? stamp))/3600000);
const limit = q.hours + q.added.reduce((n,x)=>n + Number(x.hours ?? x), 0);
const allowance = q.buildTeamDone ? limit : limit/2;
if (!Number.isFinite(limit) || !Number.isFinite(elapsed)) throw new Error('Invalid clock record.');
if (flags.includes('--quality-on') && (!opt('unit') || !flags.includes('--no-standins'))) {
  throw new Error('Start quality only for a named unit whose stand-ins have ended.');
}
// A restart never bills the gap. A tick outside the documented heartbeat window is
// also a gap, not evidence that the quality team worked unattended.
const witnessed = !restart && elapsed*60 <= cfg.work.statusMaxGapMinutes;
state.buildHoursByPhase ??= {};
if (witnessed) state.buildHoursByPhase[state.phase ?? phase] = (state.buildHoursByPhase[state.phase ?? phase] ?? 0)+elapsed;
if (q.running && witnessed) q.usedHours = Math.min(allowance, q.usedHours+elapsed);
if (restart || flags.includes('--pause') || !witnessed || q.usedHours>=allowance) q.running = false;
if (flags.includes('--build-finished')) q.buildTeamDone = true;
if (flags.includes('--quality-on') && q.usedHours < (q.buildTeamDone ? limit : limit/2)) {
  q.running = true;
  q.startedAt ??= stamp;
}
state.phase = phase;
state.lastTickAt = stamp;
if (flags.includes('--status')) state.lastStatusAt = stamp;
if (flags.length || !witnessed) state.log.push({at:stamp, event:flags.join(' ') || 'gap; no time billed', phase, running:q.running});
writeFileSync(`${file}.tmp`,JSON.stringify(state,null,2)+'\n');
renameSync(`${file}.tmp`, file);
const judged = new URL('../kit/quality-summary.json', import.meta.url);
const scores = existsSync(judged) ? JSON.parse(readFileSync(judged,'utf8')) : null;
const missing = !existsSync(new URL('../kit/anchors/',import.meta.url));
console.log(`Quality: ${q.usedHours.toFixed(2)} h used / ${(limit-q.usedHours).toFixed(2)} h left (${q.running?'running':'paused'}). Before build freeze: ${Math.max(0,limit/2-q.usedHours).toFixed(2)} h available${q.buildTeamDone?' (reservation released)':''}.`);
console.log(missing?'Project: not scored: comparison sets missing. Lowest scene: not established.':`Project: ${scores?.project??'not yet scored'}. Lowest scene: ${scores?.lowest??'not established'}.`);
