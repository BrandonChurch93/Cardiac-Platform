// Reads back what a visit wrote, checks each file against the digest taken
// when it was written, and judges from those bytes only.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {judgeTuple} from './judge.mjs';

const sha = b => createHash('sha256').update(b).digest('hex');
export function judgeFromDisk({dir, record, tuple, config, configText, basis}) {
  const read = suffix => {
    const f = record.files.find(x => x.name.endsWith(suffix)); if (!f) return null;
    const bytes = readFileSync(join(dir, f.name));
    if (sha(bytes) !== f.sha256) throw Error('file changed after it was written: ' + f.name);
    return bytes;
  };
  const c = read('.census.json'), p = read('.probe.json'), png = read('.png');
  const picture = png && png.length >= 33 && png.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) && png.toString('ascii', 12, 16) === 'IHDR'
    ? {width: png.readUInt32BE(16), height: png.readUInt32BE(20)} : null;
  return judgeTuple({tuple, config, configText, visit: record, census: c && JSON.parse(c), probe: p && JSON.parse(p), picture, basis});
}

