import config from '../../config/showcase.json';

export {config};
export type Screen = typeof config.screens[number];
export type Case = typeof config.cases.list[number];
export type Section = typeof config.site.sections[number];
export type Route = {kind:'site', section:Section} | {kind:'screen', screen:Screen, patient?:Case} | {kind:'unknown'};
export const screens = config.screens;
export const patients = config.cases.list;
export const sections = config.site.sections;
export const demo = patients.find(p=>p.id === config.cases.demoCase)!;
export const byCode = (code:string) => screens.find(s=>s.code===code)!;
export const word = (id:string) => config.cases.wording.find(w=>w.id===id)!.text;
export const sectionPath = (code:string) => config.routes.site+'#'+code.toLowerCase();
export function screenPath(code:string, patient?:Case) {
  const s = byCode(code);
  if (!s) throw Error('Unknown screen '+code);
  if (!s.case || !patient) return config.routes.app+s.address;
  if (!patient.screens.includes(code)) throw Error(code+' is not offered for this case');
  return config.routes.app+s.pattern.replace('{case}',patient.slug);
}
export const addresses = new Map<string,Route>();
for (const screen of screens) {
  if (!screen.case) addresses.set(screenPath(screen.code), {kind:'screen',screen});
  else for (const patient of patients.filter(p=>p.screens.includes(screen.code))) {
    addresses.set(screenPath(screen.code,patient),{kind:'screen',screen,patient});
  }
}
export function resolveRoute(path:string,hash=''):Route {
  const normalized = path.replace(/\/+$/,'')+'/';
  if (normalized===config.routes.site) return {kind:'site',section:sections.find(s=>s.code===hash.slice(1).toUpperCase())??sections[0]};
  if (normalized===config.routes.app) return {kind:'screen',screen:byCode('IN-2')};
  return addresses.get(normalized)??{kind:'unknown'};
}
export const guide = config.guidedCase.steps.flatMap(step=>step.screens.map(code=>({step,code,ms:1000*step.seconds/step.screens.length})));
