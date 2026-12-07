import type {PerspectiveCamera, WebGLRenderer} from 'three';

type Painter = {
  enabled:boolean;
  /** Long side of the reflection's target in device px, where the painter has one to set. */
  resolution?:number;
  sample(renderer:WebGLRenderer, camera:PerspectiveCamera):void;
  dispose():void;
};

/** The floor reflects the heart on every application screen, at every size
 * (config/showcase.json, limit `stage`: "above a floor that reflects the heart
 * only"). The site can name an application screen as an opening; it is not
 * itself the workspace, and has no floor. Thumbnails also use the live
 * fixture, but are never a room. The third argument is no longer read: the
 * floor used to be for wide, tall windows only. */
export const isFloorRoute = (screen:string|undefined, section:string|undefined, _wideTall?:boolean) =>
  typeof screen === 'string' && screen !== '' && section === '';

/** Separate from the application room: the wide story has no studio-light lease.
 * The five admitted chapters also require a present, clear painted ellipse on this draw. */
export const isChapterFloorRoute=(section:string|undefined,wide:boolean)=>wide&&/^S-[2-6]$/.test(section??'');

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
