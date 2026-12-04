import type {PerspectiveCamera, WebGLRenderer} from 'three';

type Painter = {
  enabled:boolean;
  /** Long side of the reflection's target in device px, where the painter has one to set. */
  resolution?:number;
  sample(renderer:WebGLRenderer, camera:PerspectiveCamera):void;
  dispose():void;
};

/** The site can name an application screen as an opening; it is not itself
 * the workspace. Thumbnails also use the live fixture, but are never a room. */
export const isFloorRoute = (screen:string|undefined, section:string|undefined, wideTall:boolean) =>
  wideTall && screen === 'FI-4' && section === '';

export function visitorFloorPass<P extends Painter>(create:()=>P, eligible:()=>boolean) {
  let painter:P|undefined, resolution:number|undefined;
  return {
    /** The painter once a floor route has drawn; undefined before, and after dispose. Read-only use. */
    get painter() { return painter; },
    /** Lowers the reflection's target for the frame-rate fallback, now or when the painter is made. */
    setResolution(px:number) { resolution=px; if(painter) painter.resolution=px; },
    beforeSample(r:WebGLRenderer,camera:PerspectiveCamera,format:string) {
      if(format!=='visitor' || !eligible()) {
        if(painter) painter.enabled=false;
        return;
      }
      if(!painter) { painter=create(); if(resolution!==undefined) painter.resolution=resolution; }
      painter.enabled=true;
      painter.sample(r,camera);
    },
    dispose() { painter?.dispose(); painter=undefined; }
  };
}
