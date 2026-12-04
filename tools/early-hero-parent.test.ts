import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {firstDocument} from '../src/site/first-document';
it('marks exactly the ordinary native hero slot as an imperative hydration island',()=>{
  const html=firstDocument(),anchor=html.match(/<div class="([^"]*)" data-first-heart-slot="([^"]+)"><\/div>/g)??[];
  expect(anchor).toHaveLength(1);
  expect(html.indexOf(anchor[0]!)).toBeLessThan(html.indexOf('<figcaption>'));
  expect(html).toContain('href="/app/cases/"');expect(html).not.toContain('<canvas');
});
it('starts the genuine light import outside the React mount callback while keeping ordinary routes on their prior entry',()=>{
  const boot=readFileSync('src/bootstrap.ts','utf8');
  const i=boot.indexOf('startEarlyHero('),j=boot.indexOf("import('./app/entry')",i);
  expect(i).toBeGreaterThan(0);expect(j).toBeGreaterThan(i);expect(boot.slice(i,j)).toContain("import('./core/first-heart')");
});
