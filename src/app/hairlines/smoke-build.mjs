// The build's real steps, for a smoke that builds the product into its own run folder.
//
// The steps are read from package.json's "build" script, by name, and run in its order. A smoke makes none of them up
// and skips none: a step this file does not know stops the smoke with its name, and so does a step that fails.
// - A `node tools/<file>.mjs` step runs as written. Before the bundle it runs in the repo (it reads the checkout);
//   after the bundle it runs in the run folder, where `dist` is the smoke's own.
// - The `vite build` step is the smoke's own call of vite's build(), the only step that differs: it writes to the run
//   folder's dist, and a FIXTURE or SURVEY COPY smoke adds its labels to config in memory there. The report says so.
// The run folder gets links to the checkout's config, node_modules and src, which the later steps read by those names.
//
// Returns {command, steps: [{step, in, exit}]} for the smoke's report, and prints each step with its exit code.

import {spawnSync} from 'node:child_process';
import {existsSync, readFileSync, symlinkSync} from 'node:fs';
import {join, resolve} from 'node:path';

export async function realBuild(folder, bundle, how = 'vite\'s build() into the run folder\'s dist') {
  const command = JSON.parse(readFileSync(resolve('package.json'), 'utf8')).scripts.build, steps = [];
  const parts = command.split('&&').map(p => p.trim());
  if (parts.filter(p => p === 'vite build').length !== 1) throw Error('The build has no single "vite build" step: ' + command);
  let bundled = false;
  const say = (step, where, exit) => { steps.push({step, in: where, exit}); console.log('build step |', step, '| in', where, '| exit', exit); };
  for (const part of parts) {
    if (part === 'vite build') {
      try { await bundle(); } catch (e) { say('vite build (' + how + ')', 'the run folder', 1); throw e; }
      say('vite build (' + how + ')', 'the run folder', 0);
      bundled = true;
      for (const name of ['config', 'node_modules', 'src']) if (!existsSync(join(folder, name))) symlinkSync(resolve(name), join(folder, name));
      continue;
    }
    const node = /^node (tools\/[\w./-]+\.mjs)((?: [\w=-]+)*)$/.exec(part);
    if (!node) throw Error('The build has a step this smoke does not know: ' + part);
    const ran = spawnSync(process.execPath, [resolve(node[1]), ...node[2].trim().split(' ').filter(Boolean)], {cwd: bundled ? folder : resolve('.'), encoding: 'utf8'});
    say(part, bundled ? 'the run folder' : 'the repo', ran.status);
    if (ran.status !== 0) throw Error('The build\'s step failed: ' + part + '\n' + String(ran.stderr || ran.stdout || ran.error).slice(-600));
  }
  return {command, steps};
}
