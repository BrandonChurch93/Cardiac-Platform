// Only the audited surface of the pinned 0.54.0 package used by this fixture.
declare module "troika-three-text" {
  import {Mesh, type ColorRepresentation} from "three";
  export class Text extends Mesh {
    font:string;
    text:string;
    fontWeight:number;
    anchorX:string;
    anchorY:string;
    gpuAccelerateSDF:boolean;
    color:ColorRepresentation;
    fontSize:number;
    readonly textRenderInfo:null|{glyphBounds:Float32Array};
    sync(done:(error?:Error)=>void):void;
  }
  export function configureTextBuilder(config:{
    defaultFontURL:string;unicodeFontsURL:string;useWorker:boolean;sdfGlyphSize:number;
  }):void;
}
