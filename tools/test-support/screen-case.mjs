import {constants, closeSync, fstatSync, lstatSync, mkdirSync, mkdtempSync, openSync,
  readFileSync, realpathSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, isAbsolute, join, relative, sep} from 'node:path';

// Only consume the two audits and the native payloads named by them. A root
// alias is a normal enrollment, but nothing underneath that root is an alias.
function original(root, name) {
  const file = join(root, name);
  if (realpathSync(file) !== file) throw Error('Redirected screen fixture input: ' + name);
  const before = lstatSync(file, {bigint: true});
  if (!before.isFile()) throw Error('Expected regular screen fixture input: ' + name);
  const fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const now = fstatSync(fd, {bigint: true});
    if (!now.isFile() || now.dev !== before.dev || now.ino !== before.ino)
      throw Error('Changed screen fixture input: ' + name);
    return readFileSync(fd);
  } finally { closeSync(fd); }
}

// Production test cases are awaited sequentially. In both success and failure
// paths, one case is removed before the next case or scratch checkout starts.
export async function withDetachedScreenCase(seed, scratch, inspect, {reportsOnly = false} = {}) {
  const root = realpathSync(seed), parent = realpathSync(scratch);
  const rel = relative(root, parent);
  if (!isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep))
    throw Error('Screen fixture scratch must be outside its source');
  const dir = mkdtempSync(join(parent, 'screen-case-'));
  try {
    function detach(name) {
      const data = original(root, name), target = join(dir, name);
      mkdirSync(dirname(target), {mode: 0o700, recursive: true});
      writeFileSync(target, data, {flag: 'wx', mode: 0o600});
      return data;
    }
    for (const suite of ['standard','fold']) {
      const audit = detach(suite + '/audit.json');
      if (reportsOnly) continue;
      for (const {png} of JSON.parse(audit).rows) {
        // The reader validates the exact expected cell/code. Here a declared
        // name is only a single directory and a PNG leaf, never an escape path.
        if (typeof png !== 'string' || !/^[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+\.png$/.test(png))
          throw Error('Invalid screen fixture payload path');
        detach(suite + '/' + png);
      }
    }
    return await inspect(dir);
  } finally { rmSync(dir, {recursive: true, force: true}); }
}
