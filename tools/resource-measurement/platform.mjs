import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {isAbsolute,join} from 'node:path';
import {isIP} from 'node:net';

const profiles={
 integrated:{subject:'2c72b0e951bc6e79c3c9274ac654e6d35f2b19cd',dist:'6422a5a96269577727b887d99700b0de2517abbec6fe163adbed378c419a6d4b'},
 historical:{subject:'09663988d4dc6fb70e1e150874b5979ebe5b3692',dist:'f6944e81ea47320ed7a989d463f8fc329eebe201067b51235fcec27ec105712b'}
};
export const profile=process.env.CARDIAC_QA_PROFILE??'integrated';assert(Object.hasOwn(profiles,profile),'unknown QA subject profile');
export const {subject,dist}=profiles[profile];
export function laneLock(){const d=process.env.CARDIAC_QA_LANE_DIR;assert(d&&isAbsolute(d)&&fs.lstatSync(d).isDirectory(),'supervisor must designate the common lane directory');return join(fs.realpathSync(d),'cardiac-ordinary-exclusive.lock');}
export function browserExecutable(){const p=process.env.CARDIAC_QA_BROWSER,sha=process.env.CARDIAC_QA_BROWSER_SHA256;assert(p&&isAbsolute(p)&&/^[a-f0-9]{64}$/.test(sha),'host supplies the reviewed executable and expected digest separately');
 const actual=fs.realpathSync(p);assert(fs.statSync(actual).isFile());assert.equal(createHash('sha256').update(fs.readFileSync(actual)).digest('hex'),sha);return actual;}
export function localHost(host){return host==='localhost'||(isIP(host)===4&&host.split('.')[0]==='127');}
