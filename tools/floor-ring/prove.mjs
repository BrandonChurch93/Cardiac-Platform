// Real serial positive, phone exemption and deliberate negative on the same
// built product. The negative is only accepted for its specific failure.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const script=fileURLToPath(new URL('./check.mjs',import.meta.url)),args=process.argv.slice(2);
if(args.some(a=>['--size','--hide-ring'].includes(a)))throw Error('prove runs all its own windows and its own missing-ring counterexample');
const run=extra=>{const r=spawnSync(process.execPath,[script,...args,...extra],{encoding:'utf8'});process.stdout.write(r.stdout??'');process.stderr.write(r.stderr??'');return r;};
const actual=run([]);
if(actual.status!==0||!/^PASS: FI-4 1920×1080.*\(ring fit\)/m.test(actual.stdout)||!/^PASS: FI-4 390×844.*painted ring not found; pool .*\(tip fit\)/m.test(actual.stdout)){
  console.error('The real desktop/phone must pass before testing the counterexample.');process.exitCode=1;
}else{
  const missing=run(['--size','1920x1080','--hide-ring']);
  if(missing.status!==1||!/^FAIL: FI-4 1920×1080.*painted ring not found; pool \([-\d.]+, [-\d.]+\) \(tip fit\)$/m.test(missing.stdout)){
    console.error('Counterexample did not fail specifically for its missing ring and measured tip pool.');process.exitCode=1;
  }else console.log('Counterexample rejected as expected (exit 1). The altered picture did not pass.');
}
