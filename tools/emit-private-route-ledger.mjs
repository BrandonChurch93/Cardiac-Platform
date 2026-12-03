// Format the two independently replayed graphs, not a list of hypothetical URLs.
// node tools/emit-private-route-ledger.mjs DIRECTORY_WITH_GRAPH_AND_CUT
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const dir=process.argv[2]; assert.ok(dir, 'Supply a replay directory.');
const load=name=>JSON.parse(readFileSync(join(dir,name),'utf8'));
const graph=load('graph.json'), cut=load('cut.json');
const rows=Object.entries(graph.byPath);
const gaps=['/app/notifications/','/app/settings/','/app/sign-in/','/app/states/'];
assert.equal(rows.length,48); assert.equal(new Set(rows.map(([,r])=>r[0])).size,38);
assert.deepEqual([...graph.ordinary.missing].sort(),gaps);
assert.deepEqual(graph.withReceipt.missing,[]);
assert.deepEqual([...cut.withReceipt.missing].sort(),gaps);
assert.equal(graph.ordinary.proven.length,44); assert.equal(cut.withReceipt.proven.length,44);
assert.equal(graph.withReceipt.proven.length,48);
const groups={IN:'Entry and directory',TW:'Digital twin',FI:'Findings',PL:'Planning',HO:'Handoff',PO:'Room and follow-up',SY:'System'};
const people=[...new Set(rows.map(([,r])=>r[2]).filter(Boolean))];
const clean=s=>s.replace(/\s*[→↓↑+]\s*$/u,'').trim().replace(/\|/g,'\\|');
const label=step=>{
  if(step.kind==='receive') return 'Confirm both fictional identifiers and submit';
  const person=people.find(p=>step.label.includes(p));
  return person?`${person} (case card)`:clean(step.label);
};
const lines=[
  '# Cardiac Platform — All 38 screens: routes from Cases','',
  'On the private December 3 build, 34 screen types were reachable from Cases before a handoff receipt. After a successful fictional handoff, all 38 were reachable. Several screens serve more than one case: that makes 48 distinct application addresses, not 48 different screens.','',
  '## What counts as a route','',
  'Each row is a path replayed from a fresh Cases view using the application’s actual navigation controls on a non-rendering test host. The router and destination screen had to agree at every step. The test excluded the developer screen index, hidden side navigation, closed controls, guided jumps and typed addresses. This proves which links and actions exist, not whether they are visible, easy to tap or usable with a physical keyboard on a specific device.','',
  'The four receipt-dependent destinations are Notifications, Settings and team, Sign in, and Empty, loading, a failed run. Removing only the “Open notifications” link after a successful receipt made precisely those four disappear. The sign-in screen is optional; the application does not require credentials. The separate `/app/` alias resolves to Cases, but the tested controls did not emit that literal URL. It is not a 49th canonical page.','',
  'The paths shown are shortest in this measured app-only graph. Confirming both identifiers and submitting counts as one grouped action. The local-file step was intercepted in memory; no browser download, hospital transmission or medical result is claimed.','',
  '## The route ledger','',
];
for(const [group,title] of Object.entries(groups)){
  lines.push('### '+title,'','| Screen | Canonical address | From Cases |','|---|---|---|');
  for(const [path,[code,name]] of rows){
    if(!code.startsWith(group+'-'))continue;
    const direct=graph.ordinary.paths[path],route=direct??graph.withReceipt.paths[path];
    assert.ok(Array.isArray(route));
    const instruction=route.length?route.map(label).join(' → '):'Start here';
    lines.push(`| ${code} · ${clean(name)} | \`${path}\` | ${direct?'':'Receipt required: '}${instruction} |`);
  }
  lines.push('');
}
lines.push('## Reproduction boundary','','Source: private `6b086e8180d107d276e672012d7086480b27b923`. The lead independently reproduced the positive graph, single-link removal control and separate site detour; all three machine-readable results matched the originals byte for byte. The marketing site is not counted as an app shortcut in the table. No protected visual or hardware gate changed.','');
process.stdout.write(lines.join('\n'));
