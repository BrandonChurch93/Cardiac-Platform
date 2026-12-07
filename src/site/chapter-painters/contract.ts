import type {Group,Material,Vector3} from 'three';

// Indexed triangles in local millimetres. Snapshot buffers are the caller's:
// no painter gets writable native arrays or a handle to the native material.
export type Triangles = {xyz:Float32Array; index:Uint16Array|Uint32Array};
export type Part = Readonly<{id:string; layer:string; snapshot():Triangles}>;
// CSS coordinates relative to the canvas, for this visitor sample only.
export type ProjectStation=(at:Vector3,box:Pick<DOMRect,'width'|'height'>)=>{x:number;y:number;facing:number}|null;
export type Frame = Readonly<{progress:number; seconds:number; delta:number; beatPhase:number; reduced:boolean; held:boolean; fullDetail:boolean}>;
export type Studio = Readonly<{
  chapter:string; caseId:string; signal:AbortSignal; group:Group; parts:readonly Part[];
  projectStation?:ProjectStation;
  own<T extends {dispose():void}>(resource:T):T;
  visible(id:string,on:boolean):void;
  // Same tissue/attributes; private ordered index. Set how many triangles draw.
  skin(id:string,ordered:Uint16Array|Uint32Array):(triangles:number)=>void;
  // Borrow the live geometry. Only a privately cloned material gets the
  // plane in local rest millimetres. Neither source material nor mesh changes.
  cutSkin(id:string,normal:readonly [number,number,number],backWall?:boolean):(depth:number)=>void;
  // Only for chapter-owned materials on geometry in atlas-local rest space.
  // An artery ID borrows only its live deformation uniforms for an owned
  // overlay without requiring a cut skin. No native program is changed.
  followTissueBeat(material:Material,arteryId?:string):void;
}>;
export type Painter = Readonly<{
  fullDetail:boolean; poster:number; description:string;
  enter(studio:Studio):{update(frame:Frame):void; leave?():void};
}>;
// Default-export Painter from S-N.painter.ts. No renderer, camera, RAF or
// fetching. Host calls update only on ordinary visitor samples. On reduced
// motion the painter gets its fixed poster and zero time; the native beat stays.
