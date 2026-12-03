import type {PerspectiveCamera, WebGLRenderer} from 'three';

type Painter = {
  enabled:boolean;
  sample(renderer:WebGLRenderer, camera:PerspectiveCamera):void;
  dispose():void;
};

/** The site can name an application screen as an opening; it is not itself
 * the workspace. Thumbnails also use the live fixture, but are never a room. */
export const isFloorRoute = (screen:string|undefined, section:string|undefined, wideTall:boolean) =>
  wideTall && screen === 'FI-4' && section === '';

export function visitorFloorPass(create:()=>Painter, eligible:()=>boolean) {
  let painter:Painter|undefined;
  return {
    beforeSample(r:WebGLRenderer,camera:PerspectiveCamera,format:string) {
      if(format!=='visitor' || !eligible()) {
        if(painter) painter.enabled=false;
        return;
      }
      painter??=create();
      painter.enabled=true;
      painter.sample(r,camera);
    },
    dispose() { painter?.dispose(); painter=undefined; }
  };
}
