// The hairline sites the product reads from config, held to the survey and to the scene's own reader.
// (Lead, 5:09, 5:23 and 5:29 AM MT, 5 December 2026: cases.wren.sites is the survey's whole block. Lead, 5:46 AM:
// the line of the Channel 1 row goes to the site speed-channel-entrance; channels 2 and 3 name no anchor now.)
//
// Fails when
//   - the scene's reader (src/core/anchor-sites.ts, caseSites) does not give the six sites for the demo case
//     from config/showcase.json,
//   - the block in config differs from the survey's (tools/anchor-sites/sites.json, config["cases.wren.sites"])
//     in any key or figure,
//   - the first channel of cases.wren does not carry "anchor": "speed-channel-entrance", or that name is not one
//     of the six sites.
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

  it('names the entrance site on the first channel of cases.wren, one of the six',()=>{
    const row=cfg.cases.wren.channels[0];
    expect(row.name).toBe('Channel 1');
    expect(row.anchor).toBe('speed-channel-entrance');
    expect(cfg.cases.wren.sites.list.map(s=>s.id)).toContain(row.anchor);
    expect(ids).toContain(row.anchor);
  });
});
