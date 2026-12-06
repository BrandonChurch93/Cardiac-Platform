import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {expect,it} from 'vitest';

it('matches the checked-in six-section JPEG to its recorded SHA-256',()=>{
  const record=readFileSync(new URL('./plates.sha256',import.meta.url),'utf8').trim();
  const bytes=readFileSync(new URL('../../src/site/opening-plates.jpg',import.meta.url));
  expect(record).toBe(createHash('sha256').update(bytes).digest('hex')+'  src/site/opening-plates.jpg');
});
