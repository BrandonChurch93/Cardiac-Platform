// Real serial positive, phone exemption and deliberate negative on the same
// built product. The negative is only accepted for its specific failure.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const script=fileURLToPath(new URL('./check.mjs',import.meta.url)),args=process.argv.slice(2);
if(args.some(a=>['--size','--hide-ring','--move-one-pixel'].includes(a)))throw Error('prove runs all its own windows and counterexamples');
const run=extra=>{const r=spawnSync(process.execPath,[script,...args,...extra],{encoding:'utf8'});process.stdout.write(r.stdout??'');process.stderr.write(r.stderr??'');return r;};
const actual=run([]);
if(actual.status===2){process.exitCode=2;}
else if(actual.status!==0||!/^PASS: FI-4 1920×1080.*\(ring fit\)/m.test(actual.stdout)||!/^PASS: FI-4 390×844.*painted ring not found; pool .*\(tip fit\)/m.test(actual.stdout)){
  console.error('The real desktop/phone must pass before testing the counterexample.');process.exitCode=1;
}else{
  const missing=run(['--size','1920x1080','--hide-ring']);
  if(missing.status===2){process.exitCode=2;}
  else if(missing.status!==1||!/^FAIL: FI-4 1920×1080.*painted ring not found; pool \([-\d.]+, [-\d.]+\) \(tip fit\)$/m.test(missing.stdout)){
    console.error('Counterexample did not fail specifically for its missing ring and measured tip pool.');process.exitCode=1;
  }else{
    console.log('Counterexample rejected as expected (exit 1). The altered picture did not pass.');
    const moving=run(['--size','1920x1080','--move-one-pixel']);
    const intended=moving.stdout.match(/^Movement fixture pixel: (\(\d+, \d+\))$/m)?.[1];
    if(moving.status===2&&intended&&!moving.stderr.includes('ring band changed at '+intended+' between border-on captures')){
      console.error('CANNOT CHECK movement counterexample: the changing pixel was not the injected pixel.');process.exitCode=2;
    }else if(moving.status!==2||!intended||/^(PASS|FAIL):/m.test(moving.stdout)||!/^CANNOT CHECK FI-4 floor: 1920x1080 ring band changed at \(\d+, \d+\) between border-on captures$/m.test(moving.stderr)){
      console.error('Movement counterexample did not stop for its changing border-on pixel.');process.exitCode=1;
    }else console.log('Movement counterexample withheld as expected (exit 2). No picture verdict.');
  }
}
