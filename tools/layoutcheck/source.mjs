// Who in the product reads the scene readout? Nothing may: it is for the judge.
// This reads product source as text. It finds every mention of the readout's name
// and every import of the readout's module, and sorts them into the place that
// installs it (an assignment) and everything else (a reader, which is a fault).
// A text search proves less than a build would: a name put together at run time
// ('prior' + 'beatReadout') is not found. The report must say so.
// A line that takes the readout away does not read it (lead, 4 December 2026, 9:31 PM MT): Reflect.deleteProperty(x, 'priorbeatReadout')
// is a removal. It is listed apart from the installers, so it never makes a file one that may import the readout's module.
import {readdirSync, readFileSync, statSync} from 'node:fs';
import {join, relative} from 'node:path';

export const READOUT_NAME = 'priorbeatReadout', READOUT_MODULE = 'scene-readout';
// The whole call, and nothing looser: Reflect itself (not notReflect, not x.Reflect), a plain name or member path, and the name as one quoted word.
const REMOVAL = /(?<![\w$.])Reflect\.deleteProperty\(\s*[\w$]+(?:\s*\.\s*[\w$]+)*\s*,\s*(['"])([\w$]*)\1\s*\)/g;
const SOURCE = /\.(ts|tsx|js|jsx|mjs|cjs|vue|svelte|astro|html)$/, TEST = /\.(test|spec)\.[a-z]+$/;

export function readoutCallers(root, dirs = ['src', 'public', 'index.html']) {
  const files = [], walk = p => {
    let s; try { s = statSync(p); } catch { return; }
    if (s.isDirectory()) { for (const n of readdirSync(p).sort()) if (n !== 'node_modules') walk(join(p, n)); }
    else if (SOURCE.test(p) && !TEST.test(p)) files.push(p);
  };
  for (const d of dirs) walk(join(root, d));
  const installers = [], readers = [], removers = [], importers = [];
  for (const file of files) {
    const text = readFileSync(file, 'utf8'), name = relative(root, file), own = name.endsWith('/' + READOUT_MODULE + '.ts');
    text.split('\n').forEach((line, n) => {
      const at = {file: name, line: n + 1, text: line.trim().slice(0, 160)};
      if (line.includes(READOUT_NAME)) {
        const whole = line.replace(/\/\/.*$/, '').replace(/^\s*\*.*$/, '');
        if (!whole.includes(READOUT_NAME)) return; // only in a comment
        // Take out each whole removal call. One of the readout's own name is a removal; one of another name (priorbeatReadoutOld) is nothing.
        // Whatever mention is left on the line is judged as before, so a removal beside a call is still a reader.
        let removes = false;
        const code = whole.replace(REMOVAL, (_call, _quote, key) => { if (key === READOUT_NAME) removes = true; return '0'; });
        if (removes) removers.push(at);
        if (!code.includes(READOUT_NAME)) return;
        // An installer writes the name: `x.priorbeatReadout = ...`, `priorbeatReadout: ...` in a type or object, or defineProperty(x, 'priorbeatReadout', ...).
        const writes = new RegExp('\\b' + READOUT_NAME + "\\s*(=(?!=)|\\?\\s*:|:)|defineProperty\\([^,]+,\\s*['\"]" + READOUT_NAME + "['\"]|delete\\s+[^;]*\\b" + READOUT_NAME).test(code);
        const reads = new RegExp('\\b' + READOUT_NAME + '\\s*(\\?\\.)?\\s*\\(|\\b' + READOUT_NAME + '\\s*\\.(call|apply|bind)\\b').test(code);
        (writes && !reads ? installers : readers).push(at);
      }
      if (!own && new RegExp("(from|import)\\s*\\(?\\s*['\"][^'\"]*" + READOUT_MODULE + "(\\.[a-z]+)?['\"]").test(line)) importers.push(at);
    });
  }
  // A file that imports the readout's module may only be one that installs it.
  const installing = new Set(installers.map(x => x.file));
  const strayImports = importers.filter(x => !installing.has(x.file));
  return {filesRead: files.length, present: installers.length > 0 || files.some(f => f.endsWith('/' + READOUT_MODULE + '.ts')), installers, readers, removers, strayImports};
}
