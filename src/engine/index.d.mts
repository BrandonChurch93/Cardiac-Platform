export type WallPoint = [uMm:number,vMm:number];
export type PlanPaths = WallPoint[][];
export type InputPaths = ReadonlyArray<ReadonlyArray<ReadonlyArray<number>>>;
export type Options = {siteId?:number|null;mapSiteId?:number|null};
export type Progress = {done:number;total:number;siteId:number};
export type Site = {id:number;u:number;v:number;layer:number};
export type Loop = {id:number;channel:string;name:string;entry:number;
  durationTicks:number;ms:number;cells:number[];ticks:number[]};
export type Result = {
  version:1;caseId:string;space:string;tickMs:number;dimensions:[number,number,number];layerSpacingMm:number;
  disclaimer:string;demoLabel:string;
  channels:{id:number;name:string;x0:number;y0:number;lengthMm:number;widthMm:number}[];
  lines:{lengthMm:number;points:WallPoint[]}[];totalLengthMm:number;pointCount:number;
  loops:Loop[];tested:{site:Site;sourceAlive:boolean;hits:{loopId:number;entryTick:number}[]}[];
  map:null|{siteId:number;ticks:Int32Array}
};
export const caseId:string;
export const space:string;
export function fixturePaths(name:'baseline'|'v1'|'v2'):PlanPaths;
export function pacingSites():Site[];
export function engine(id:string,paths?:InputPaths,options?:Options,onProgress?:(p:Progress)=>void):Result;
export function inspectWall(id:string,paths?:InputPaths):{space:string;dimensions:[number,number,number];
  layerSpacingMm:number;tissue:Uint8Array;channel:Uint8Array;cut:Uint8Array;speedsMmPerMs:number[]};
