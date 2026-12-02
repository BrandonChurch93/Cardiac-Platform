import {execFileSync} from 'node:child_process';
import {decodeProbeCode} from '../src/probe/code.js';
const flags=process.argv.slice(2),given=flags.find(x=>x.startsWith('--code='))?.slice(7)??flags.find(x=>/^P1-/.test(x));
if(given){
  console.log(JSON.stringify({fps:decodeProbeCode(given),note:'Values belong only to the supplying device, workload and browser run.'},null,2));
}else if(flags.includes('--measure')){
  execFileSync(process.execPath,['src/scenes/visitor-budget/run.mjs',...flags.filter(x=>x!=='--measure')],{stdio:'inherit'});
}else{
  execFileSync('npm',['run','build'],{stdio:'inherit'});
  console.log('The local static /probe/ entry is in dist. No server, publishing action or external request has been made by this command. Pass --code=P1-… to decode a result.');
}
