import {DoubleSide,Matrix3,Mesh,MeshBasicMaterial,RingGeometry,Vector3,type Object3D,type PerspectiveCamera,type Scene} from 'three';
import {POINTER_RING,alongArc,mmPerPx,ringNormal,type RingShown} from './pointer-ring';
import type {Point} from './tissue-hit';

/** THE RING in the scene: one flat ring, this runtime's own object, as the pointer's lamp is (pointer-light-scene.ts). Its decisions
 * are in pointer-ring.ts; here it is only laid where they say.
 *
 * kit/02-SUBJECT.md line 41, "The pointer": "Over tissue the ring lies on the surface and lights it softly."
 * Lead, 8:54 AM MT, 5 December 2026: "off the tissue it faces the eye, round, about the pointer; on the tissue it lies in the
 * surface's plane"; "flat, with the beat, centred on the point met, drawn whole, a hair toward the eye, sized in CSS px".
 *
 * Only the visitor runtime makes one. SceneCore knows nothing of it and the film never has one. The ring is added to the scene the
 * first time it is shown and is hidden from the renderer whenever its level is 0, so a scene with no ring is drawn by the same
 * programs as a scene that never had one. It is drawn whole: after everything else, and never hidden by the tissue it lies on.
 * The heart's own materials and lamps are not touched; the floor's mirror takes only the heart's own meshes, so it shows no ring. */

type Deform=(p:Vector3,seconds:number,out:Vector3)=>Vector3;
export interface RingWhere {
  /** The pointer in the view, x and y from -1 to 1, y up; null when no pointer is over the canvas. */
  view:readonly [number,number]|null;
  /** The point of the heart at rest under the pointer, and the surface's smoothed normal there, both in the organ's rest space;
   * null off the tissue. */
  rest:Point|null;normal:Point|null;
}
export interface RingDrawn {
  /** The ring's centre in the view, x and y from -1 to 1, y up, as the camera sees it now. */
  view:[number,number];
  on:'tissue'|'canvas';
}
const AHEAD=new Vector3(0,0,1);

export function pointerRingScene(scene:Scene){
  let ring:Mesh<RingGeometry,MeshBasicMaterial>|null=null,on:'tissue'|'canvas'|null=null;
  // Where the ring last lay, in the world: kept while it fades after the pointer has gone, and while it turns back to the eye.
  const centre=new Vector3(),surface=new Vector3();let placed=false,surfaced=false,lift=0;
  const eye=new Vector3(),toEye=new Vector3(),forward=new Vector3(),through=new Vector3(),normal=new Vector3(),turned=new Matrix3();
  const hide=()=>{if(ring)ring.visible=false;on=null;placed=false;surfaced=false;};
  return {
    /** Lay the ring for the next picture. `heightPx`: the canvas's height on the page, CSS px. Level 0, or nowhere to lay it: no ring. */
    show(shown:RingShown,where:RingWhere,organ:Object3D,deform:Deform,seconds:number,camera:PerspectiveCamera,heightPx:number){
      if(!(shown.level>0)||!(heightPx>0)){hide();return;}
      camera.updateMatrixWorld();eye.setFromMatrixPosition(camera.matrixWorld);camera.getWorldDirection(forward);
      if(where.rest){
        organ.updateWorldMatrix(true,false);
        centre.set(where.rest[0],where.rest[1],where.rest[2]);deform(centre,seconds,centre);organ.localToWorld(centre);placed=true;lift=POINTER_RING.towardEyeMm;
        if(where.normal){surface.set(where.normal[0],where.normal[1],where.normal[2]).applyMatrix3(turned.getNormalMatrix(organ.matrixWorld));surfaced=surface.lengthSq()>0;}
        else surfaced=false;
      }else if(where.view){
        // Off the tissue: on the pointer's own line of sight, as far off as the heart stands. Any depth gives the same picture.
        organ.updateWorldMatrix(true,false);
        const far=Math.max(through.setFromMatrixPosition(organ.matrixWorld).sub(eye).dot(forward),camera.near);
        through.set(where.view[0],where.view[1],.5).unproject(camera).sub(eye);
        const along=through.dot(forward);
        centre.copy(eye).addScaledVector(through,along>0?far/along:0);placed=along>0;lift=0;
      }
      // No pointer and no place kept: nothing to lay.
      if(!placed){hide();return;}
      // A hair toward the eye, along the line of sight: its middle stays on the point met in the picture.
      toEye.copy(eye).sub(centre);
      const away=toEye.length();
      if(away>0)centre.addScaledVector(toEye,Math.min(lift,away)/away);
      lift=0;
      toEye.copy(eye).sub(centre);
      const depth=-toEye.dot(forward);
      if(!(depth>0)){hide();return;}
      if(!ring){
        const {radiusPx,linePx,pieces,bright}=POINTER_RING;
        ring=new Mesh(new RingGeometry(radiusPx-linePx/2,radiusPx+linePx/2,pieces),
          new MeshBasicMaterial({color:bright,transparent:true,opacity:0,depthTest:false,depthWrite:false,side:DoubleSide,fog:false,toneMapped:false}));
        ring.name='Pointer ring';ring.frustumCulled=false;ring.renderOrder=Number.MAX_SAFE_INTEGER;ring.raycast=()=>{};scene.add(ring);
      }
      // Facing the eye, the ring stands in the picture's own plane: there, and only there, a round is drawn round wherever it is
      // in the picture. Its lie on the surface is held to the least share against the line of sight to it, which is what
      // flattens it for the eye. Between the two it goes along the arc.
      const facing:[number,number,number]=[-forward.x,-forward.y,-forward.z];
      const lie=surfaced&&shown.turn>0?alongArc(facing,ringNormal([surface.x,surface.y,surface.z],[toEye.x,toEye.y,toEye.z],1),shown.turn):facing;
      normal.set(lie[0],lie[1],lie[2]);
      ring.position.copy(centre);
      ring.quaternion.setFromUnitVectors(AHEAD,normal);
      // One unit of the ring's own shape is one CSS px where it lies.
      ring.scale.setScalar(mmPerPx(depth,camera.getEffectiveFOV(),heightPx));
      ring.material.opacity=Math.min(1,shown.level);ring.visible=true;ring.updateMatrixWorld(true);
      on=where.rest?'tissue':'canvas';
    },
    /** The ring as it was last laid, seen by the camera as it stands now (after the picture: as the picture saw it); null when
     * the picture carries none. */
    drawn(camera:PerspectiveCamera):RingDrawn|null{
      if(!ring||!ring.visible||!on)return null;
      camera.updateMatrixWorld();through.copy(ring.position).project(camera);
      return {view:[through.x,through.y],on};
    },
    /** For tests and the smoke: the ring as it stands. */
    ring:()=>ring,
    dispose(){if(ring){scene.remove(ring);ring.geometry.dispose();ring.material.dispose();ring=null;}on=null;placed=false;surfaced=false;}
  };
}
