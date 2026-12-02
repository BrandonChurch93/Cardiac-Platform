import {Color} from 'three';
import cfg from '../../config/showcase.json';
import type {SceneCore} from '../core/SceneCore';
import {beatSignals} from '../world/heart/beat';

// Portfolio master, not the film timeline. No scene construction, draw, clock or I/O.
const {frames,fps,beats,web,crops}=cfg.card;
const bpm=cfg.heart.beat.restBpm,aspect=web.width/web.height;
if(frames*bpm!==60*fps*beats)throw Error('Card duration does not span whole resting beats');
if(fps!==cfg.film.fps)throw Error('Card fps differs from SceneCore draw clock');
const cropWindows=crops.map(label=>{
  if(!/^\d+:\d+$/.test(label))throw Error('Invalid card crop '+label);
  const [w,h]=label.split(':').map(Number),ratio=w/h;
  if(!(ratio>0&&ratio<=aspect))throw Error('Unsupported centered card crop '+label);
  // Continuous NDC: downstream image rounding is not a second camera.
  return Object.freeze({label,xMin:-ratio/aspect,xMax:ratio/aspect,yMin:-1,yMax:1});
});
export const portfolioCard=Object.freeze({frames,fps,beats,bpm,aspect,width:web.width,height:web.height,
  crops:Object.freeze(cropWindows),screenshotFrame:0,subject:'atlas-heart-alone',background:0x000000,
  text:false,interface:false,audio:false});

/** Unwrapped analytical sample for motion/seam verification. State is not
 * clamped, rounded or reset at the virtual endpoint. Absolute seconds drive
 * the same beat function used by the atlas. */
export function samplePortfolioLoop(frame:number){
  if(!Number.isFinite(frame))throw RangeError('Non-finite card sample');
  const seconds=frame/fps,angle=2*Math.PI*frame/frames;
  // Authored small closed arc, not a spin; the front remains recognizable.
  // FOV and distance never push in. At the seam yaw crosses front at speed.
  const view={fieldWidthMm:cfg.heart.lengthMm*2.9,center:[0,0,0] as [number,number,number],
    azimuth:(7*Math.PI/180)*Math.sin(angle),elevation:0};
  return {seconds,view,fovDeg:cfg.camera.fovDeg.max,beat:beatSignals(seconds,cfg.heart.beat)};
}
export function portfolioLoopState(frame:number){
  if(!Number.isSafeInteger(frame)||frame<0||frame>=frames)throw RangeError('Not a card delivery frame');
  return {frame,...samplePortfolioLoop(frame),card:portfolioCard};
}

type Host=Pick<SceneCore,'setView'|'setBeat'> & {
  info():{fixture:Record<string,unknown>};
  camera:Pick<SceneCore['camera'],'aspect'|'fov'|'updateProjectionMatrix'>;
  scene:Pick<SceneCore['scene'],'background'|'children'>;
};
/** Prepare only a dedicated master-aspect atlas scene; never touch a route or
 * page. No UI, overlays, room, audio, time advance or renderer is supplied. */
export function preparePortfolioLoopPose(host:Host,frame:number){
  const s=portfolioLoopState(frame);
  if(host.info().fixture.id!=='phase-1-atlas-heart'||host.scene.children.length!==1||
      host.scene.children[0].name!=='Atlas heart study')throw Error('Card requires isolated atlas; no scene overlays');
  if(Math.abs(host.camera.aspect-aspect)>1e-9)throw Error('Crop the master, do not refit the camera');
  host.scene.background=new Color(portfolioCard.background);
  host.camera.fov=s.fovDeg;host.camera.updateProjectionMatrix();host.setView(s.view);host.setBeat(bpm);
  return s; // Consumer would call draw(frame) separately. No pixel-seam claim.
}
