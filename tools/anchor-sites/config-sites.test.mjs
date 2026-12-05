// The hairline sites the product reads from config, held to the survey and to the scene's own reader.
// (Lead, 5:09, 5:23 and 5:29 AM MT, 5 December 2026: cases.wren.sites is the survey's whole block. The anchor of a
// row is not held here.)
//
// Fails when
//   - the scene's reader (src/core/anchor-sites.ts, caseSites) does not give the six sites for the demo case
//     from config/showcase.json,
//   - the block in config differs from the survey's (tools/anchor-sites/sites.json, config["cases.wren.sites"])
//     in any key or figure.
//
// No figure is typed here: the figures are the survey's, read from sites.json. Only the six ids are named.
import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {caseSites} from '../../src/core/anchor-sites';

const ids=['speed-healthy','speed-channel','speed-channel-entrance','speed-channel-2','speed-channel-3','wall-thinnest'];
// Both read as files, as they stand on disk: the repo's config and the survey's block. Nothing is written.
const file=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const cfg=file('../../config/showcase.json'),survey=file('./sites.json').config['cases.wren.sites'];

describe('the hairline sites in config',()=>{
  it('gives the scene\'s reader six sites for the case c-0417, with the six ids',()=>{
    const sites=caseSites(cfg.cases,'c-0417');
    expect(sites.map(s=>s.id)).toEqual(ids);
    expect(sites).toHaveLength(6);
  });

  it('equals the survey\'s block whole, every key and figure',()=>{
    expect(survey.list.map(s=>s.id),'the survey names the same six').toEqual(ids);
    expect(cfg.cases.wren.sites).toEqual(survey);
  });
});
