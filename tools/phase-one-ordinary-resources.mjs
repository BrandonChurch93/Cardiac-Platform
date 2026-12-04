// Selected by phase-one-check after current mounted inputs and dist are checked.
// The original directory is private and can supply bytes, never identities.
import {resolve} from 'node:path';
import {replayOrdinaryBudgets} from './resource-measurement/ordinary-budgets.mjs';

const registration={
  subject:'2c72b0e951bc6e79c3c9274ac654e6d35f2b19cd',
  dist:'6422a5a96269577727b887d99700b0de2517abbec6fe163adbed378c419a6d4b',
  // Enroll only digests matched to originals at collection. A partial set
  // reports INCOMPLETE; data in the input directory never fills this list.
  files:{
    'ordinary.raw.json':'7c75e952f18bd87a85e94b3a28d6631ff539aee08330411eaae84e225bd68c5e',
    'floor.raw.json':'3defd7598a924cb1ab5cebbd7cb88bb5f4eafaf136c20c27db3bd63e3ada3101',
    'gallery.raw.json':'eb90f41b4a88f59b57f490ba4cddb7b1145b6f4f9d9504ab8fe62913b697ed37',
    'gallery.raw.json.gallery.png':'5b6920a87c9048f3c2293028e2cd3e7b4b60649ff880ee03d0b49a09a5908061',
    'gallery.raw.json.gallery-dom.png':'42e6a201d69f5aadf2adfb045fa6f2f82d33bc933cd8348a7468d16a1601e046'
  }
};
const raw=resolve(process.env.CARDIAC_SELECTED_RESOURCE_ROOT??'out/work/ordinary-selected-resource-originals');
const result=replayOrdinaryBudgets({repo:process.cwd(),served:resolve('dist'),raw,registration});
console.log(JSON.stringify(result));
