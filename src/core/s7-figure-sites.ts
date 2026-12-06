import {caseSites,type AnchorSite} from './anchor-sites';

/** Story composition only. No identifier here is a site of a case. In particular,
 * the five figures describe the fictional story, NOT what was measured at a mark. */
export const s7FigureSites:readonly AnchorSite[]=[
  {id:'s7-slices',restMm:[-31.767759323120117,18.236793518066406,40.22182846069336],normal:[0.22396516206730072,-0.5863174640811718,0.7785059007442343]},
  {id:'s7-points',restMm:[-24.50921630859375,-12.023340225219727,36.806785583496094],normal:[-0.7025948808760701,0.06474828762361959,0.7086381958492992]},
  {id:'s7-loops',restMm:[-19.101776123046875,-34.27289581298828,33.55177688598633],normal:[0.0024049757356412664,-0.48227793595779184,0.8760149591074361]},
  {id:'s7-lines',restMm:[19.503368377685547,6.787741661071777,34.672935485839844],normal:[0.49884931737880855,0.4329654107222276,0.7507931217511449]},
  {id:'s7-after',restMm:[19.03067398071289,-37.50578308105469,45.44392013549805],normal:[0.5628022560558422,-0.5395890482969207,0.6261767159009328]},
];

/** No remembered route: every drawn event and explicit read uses the current ask. */
export const sitesForFigureRoute=(asked:{screen?:string;section?:string;caseId?:string},cases:unknown)=>
  asked.section==='S-7'&&!asked.screen?s7FigureSites:caseSites(cases,asked.caseId);
