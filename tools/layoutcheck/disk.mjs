// Reads back what the visits wrote, checks each file against the digest taken
// when it was written, and judges from those bytes only.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {decode, inkOf, sameLayout} from './ink.mjs';
import {outlineOf} from './outline.mjs';
import {judgeTuple} from './judge.mjs';

const sha = b => createHash('sha256').update(b).digest('hex');
export async function judgeFromDisk({dir, record, tuple, config, configText, basis}) {
  const reader = rec => suffix => {
    const f = rec.files.find(x => x.name.endsWith(suffix)); if (!f) return null;
    const bytes = readFileSync(join(dir, f.name));
    if (sha(bytes) !== f.sha256) throw Error('file changed after it was written: ' + f.name);
    return bytes;
  };
  const read = reader(record), c = read('.census.json'), p = read('.probe.json'), png = read('.png');
  const picture = png && png.length >= 33 && png.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) && png.toString('ascii', 12, 16) === 'IHDR'
    ? {width: png.readUInt32BE(16), height: png.readUInt32BE(20)} : null;
  const census = c && JSON.parse(c);
  let still = null;
  if (record.still) {
    const r = reader(record.still), sc = r('.still.census.json'), a1 = r('.still.a1.png'), a2 = r('.still.a2.png'), b = r('.still.b.png'), c = r('.still.c.png'), a3 = r('.still.a3.png'), said = r('.still.readout.json');
    still = {record: record.still, census: sc && JSON.parse(sc), readout: said ? JSON.parse(said) : null, ink: null, layout: null, outline: null, error: null};
    try {
      const B = b && await decode(b);
      if (still.census && a1 && a2 && a3 && B) still.ink = inkOf({a1: await decode(a1), a2: await decode(a2), a3: await decode(a3), b: B, census: still.census});
      if (B && c && still.census) still.outline = outlineOf({b: B, c: await decode(c), canvases: still.census.elements.filter(e => e.tag === 'canvas' && e.rect && e.rect[2] > 0 && e.rect[3] > 0).map(e => e.rect)});
      if (still.census && census) still.layout = sameLayout(census, still.census);
    } catch (e) { still.error = String(e.message ?? e).slice(0, 200); }
  }
  return judgeTuple({tuple, config, configText, visit: record, census, probe: p && JSON.parse(p), picture, basis, still});
}
