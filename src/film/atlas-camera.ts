import type {SceneCore} from '../core/SceneCore';
import {filmState} from './timeline';

/** Subset of the real SceneCore API. Importing the timeline never imports three.js,
 * the atlas buffers or a renderer. Passing the wrong fixture fails closed. */
type AtlasHost={
  camera:Pick<SceneCore['camera'],'fov'|'aspect'|'updateProjectionMatrix'>;
  info():{fixture:Record<string,unknown>};
  setView(view:Parameters<SceneCore['setView']>[0]):void;
};

/** Prepare only the camera of an already-created film-clock atlas. Never
 * draw a frame, substitute rest tissue for a missing overlay, manipulate the DOM,
 * operate the solver or mark footage as available. Those belong to other owners. */
export function prepareAtlasPose(host:AtlasHost,frame:number){
  const state=filmState(frame),cam=state.camera;
  if(cam.fieldWidthMm===null)return {applied:false,reason:'macro-field-unapproved',state} as const;
  const fixture=host.info().fixture;
  if(fixture.id!==state.heart.fixture)throw Error('Live-film blocking requires the current atlas fixture');
  if(fixture.filmClock!=='integrated-shutter-v1')throw Error('Film pose requires the integrated shutter atlas factory');
  if(!Number.isFinite(host.camera.aspect)||Math.abs(host.camera.aspect-cam.aspect)>1e-6)throw Error('Film pose must use the planned landscape aspect');
  host.camera.fov=cam.fovDeg;
  host.camera.updateProjectionMatrix();
  host.setView({center:[...cam.targetMm],fieldWidthMm:cam.fieldWidthMm,azimuth:cam.azimuth,elevation:cam.elevation});
  return {applied:true,reason:'camera-and-integrated-shutter-only',state} as const;
}
