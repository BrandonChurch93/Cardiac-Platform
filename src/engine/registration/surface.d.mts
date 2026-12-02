export type UV=readonly [number,number];
export type XYZ=readonly [number,number,number];
export type Failure={ok:false;reason:'outside-chart'|'ray-miss'|'outside-patch'|'ambiguous-sheet'|
  'back-face'|'grazing-face'|'invalid-rest'|'invalid-hit'|'not-on-surface'|'different-face'|'degenerate-face'};
export type Anchor=Readonly<{ok:true;faceIndex:number;indices:XYZ;bary:XYZ;rest:XYZ;uv:UV;equivalentFaces:readonly number[]}>;
export type Hit=Anchor|Failure;
export type StrokeMeasure={complete:boolean;chartMm:number;coveredChartMm:number;coveredSurfaceMm:number;
  surfaceMm:number|null;deltaMm:number|null;maxLocalStretch:number;faces:number;reasons:string[]};
export const registrationPin:Readonly<{mesh:string;space:string;glbSha256:string;positionsSha256:string;indicesSha256:string}>;
export function registerExterior(geometry:{positions:Float32Array;indices:Uint32Array}):Promise<{
  toSurface:(uv:readonly number[])=>Hit;
  fromRest:(point:readonly number[])=>Hit;
  fromFace:(faceIndex:number,bary:readonly number[])=>Hit;
  fromDeformedFace:(faceIndex:number,point:readonly number[],vertices:readonly [XYZ,XYZ,XYZ],rayDirection:readonly number[])=>Hit;
  attached:(anchor:Anchor,deformOrVertices:((rest:XYZ,index:number)=>readonly number[])|readonly [XYZ,XYZ,XYZ])=>XYZ;
  measureStroke:(path:ReadonlyArray<readonly number[]>)=>StrokeMeasure;
  frame:{origin:XYZ;u:XYZ;v:XYZ;norm:XYZ};mesh:string;glbSha256:string;boundsUV:readonly [number,number,number,number]
}>;
