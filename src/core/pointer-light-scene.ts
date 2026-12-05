import {Matrix3,Matrix4,PointLight,Vector3,type BufferGeometry,type Mesh,type Object3D,type PerspectiveCamera,type Scene} from 'three';
import {blendedNormal} from './pointer-ring';
import {hitTissue,tissueGrid,type Point,type TissueGrid} from './tissue-hit';

/** The pointer's light in the scene: the one lamp, and the point of the heart under the pointer.
 *
 * kit/04-LOOK.md line 44: "The pointer carries a small light that touches
 * tissue and the nearest glass edge." kit/02-SUBJECT.md, "The pointer":
 * "Over tissue the ring lies on the surface and lights it softly."
 *
 * Only the visitor runtime makes one of these. The lamp is added to the
 * scene the first time it is lit and is hidden from the renderer whenever its
 * level is 0, so a scene with no pointer over the tissue is drawn by the same
 * programs, with the same lamps, as a scene that never had one. The heart's
 * own materials and lamps are not touched. */

/** The kit gives no numbers for the lamp, only "small" and "softly". These are this module's own.
 * `liftMm`: how far the lamp stands off the surface, toward the eye. `reachMm`: where its light ends.
 * `level`: the light it lays on the point right under it, on the scale where the heart's key lamp is 2.4. `color`: the key lamp's. */
export const TISSUE_LIGHT={color:0xfff8f2,liftMm:14,reachMm:70,level:1.1} as const;

type Deform=(p:Vector3,seconds:number,out:Vector3)=>Vector3;

/** Every drawn triangle of the heart, nine numbers each, in the organ's own rest space. */
export function organTriangles(organ:Object3D,meshes:readonly Mesh<BufferGeometry>[]):Float32Array{
  organ.updateWorldMatrix(true,true);
  const toOrgan=new Matrix4().copy(organ.matrixWorld).invert(),local=new Matrix4(),v=new Vector3();
  let corners=0;
  for(const mesh of meshes){const g=mesh.geometry;corners+=g.index?g.index.count:g.attributes.position?.count??0;}
  const out=new Float32Array(Math.floor(corners/3)*9);let at=0;
  for(const mesh of meshes){
    const position=mesh.geometry.attributes.position,index=mesh.geometry.index;
    if(!position)continue;
    local.multiplyMatrices(toOrgan,mesh.matrixWorld);
    const count=Math.floor((index?index.count:position.count)/3)*3;
    for(let k=0;k<count;k++){
      v.fromBufferAttribute(position,index?index.getX(k):k).applyMatrix4(local);
      out[at++]=v.x;out[at++]=v.y;out[at++]=v.z;
    }
  }
  return out;
}

/** The surface's smoothed normal at a point of triangle `triangle` (counted as `organTriangles` counts them), in the organ's own
 * rest space: the mesh's own normals at the triangle's three corners, blended at the point (pointer-ring.ts, `blendedNormal`; lead,
 * 10:32 AM MT, 5 December 2026: "the mesh's own normals blended at the point met will do; the beat's change not followed"). A mesh
 * with no normals of its own, or a blend with no length, gives the triangle's own flat normal. Null when there is no such triangle. */
export function organNormalAt(organ:Object3D,meshes:readonly Mesh<BufferGeometry>[],triangles:Float32Array,triangle:number,point:Point):Point|null{
  if(!(triangle>=0)||triangle*9+8>=triangles.length)return null;
  const corners=triangles.subarray(triangle*9,triangle*9+9);
  let before=0;
  for(const mesh of meshes){
    const position=mesh.geometry.attributes.position,index=mesh.geometry.index;
    if(!position)continue;
    const here=Math.floor((index?index.count:position.count)/3);
    if(triangle>=before+here){before+=here;continue;}
    const normal=mesh.geometry.attributes.normal;
    if(!normal)break;
    organ.updateWorldMatrix(true,true);
    const local=new Matrix4().copy(organ.matrixWorld).invert().multiply(mesh.matrixWorld),turn=new Matrix3().getNormalMatrix(local),v=new Vector3(),own=new Float32Array(9);
    for(let k=0;k<3;k++){
      const corner=(triangle-before)*3+k;
      v.fromBufferAttribute(normal,index?index.getX(corner):corner).applyMatrix3(turn).normalize();
      own[k*3]=v.x;own[k*3+1]=v.y;own[k*3+2]=v.z;
    }
    const blended=blendedNormal(corners,own,point);
    if(blended)return blended;
    break;
  }
  const e1=new Vector3(corners[3]!-corners[0]!,corners[4]!-corners[1]!,corners[5]!-corners[2]!),flat=e1.cross(new Vector3(corners[6]!-corners[0]!,corners[7]!-corners[1]!,corners[8]!-corners[2]!));
  return flat.lengthSq()>0?[...flat.normalize().toArray()] as unknown as Point:null;
}

export function pointerLightScene(scene:Scene){
  // `grid`: undefined until the triangles are sorted; null when the sort found none.
  let lamp:PointLight|null=null,grid:TissueGrid|null|undefined,gridKey='';
  // The surface's smoothed normal at the point the last ray met, in the organ's rest space; null when it met none.
  let normal:Point|null=null;
  /** What tells one set of drawn meshes from another. */
  const sortKey=(meshes:readonly Mesh<BufferGeometry>[])=>meshes.map(m=>m.uuid+':'+(m.geometry.index?.count??m.geometry.attributes.position?.count??0)).join(' ');
  const origin=new Vector3(),through=new Vector3(),toOrgan=new Matrix4(),spot=new Vector3(),eye=new Vector3();
  /** Sorts the drawn triangles for these meshes, if they are not sorted for them already. True when it sorted. The scene asks for
   * it away from the hand (lead, 8:54 AM MT, 5 December 2026: "once between callbacks after the ready mark and after each change
   * of the drawn meshes"); a ray that comes before then sorts for itself (`hit`). */
  const sort=(organ:Object3D,meshes:readonly Mesh<BufferGeometry>[]):boolean=>{
    const key=sortKey(meshes);
    if(grid!==undefined&&key===gridKey)return false;
    gridKey=key;grid=tissueGrid(organTriangles(organ,meshes));
    return true;
  };
  return {
    /** True when the triangles are sorted for these drawn meshes. */
    sorted:(meshes:readonly Mesh<BufferGeometry>[])=>grid!==undefined&&sortKey(meshes)===gridKey,
    sort,
    /** The point of the heart at rest under the view point (x and y from -1 to 1, y up), or null. The triangles are sorted first
     * if they are not sorted for these meshes (`sort`). */
    hit(organ:Object3D,meshes:readonly Mesh<BufferGeometry>[],camera:PerspectiveCamera,x:number,y:number):Point|null{
      sort(organ,meshes);normal=null;
      if(!grid)return null;
      camera.updateMatrixWorld();organ.updateWorldMatrix(true,false);
      toOrgan.copy(organ.matrixWorld).invert();
      origin.setFromMatrixPosition(camera.matrixWorld);through.set(x,y,.5).unproject(camera);
      origin.applyMatrix4(toOrgan);through.applyMatrix4(toOrgan).sub(origin);
      const met=hitTissue(grid,[origin.x,origin.y,origin.z],[through.x,through.y,through.z]);
      if(!met)return null;
      normal=organNormalAt(organ,meshes,grid.triangles,met.triangle,met.point);
      return met.point;
    },
    /** The surface's smoothed normal at the point the last `hit` met, in the organ's rest space; null when it met none. For the ring. */
    normal:()=>normal,
    /** Light the tissue at `rest` (a point of the heart at rest), moved as the beat moves it at `seconds`. Level 0 or no point: no light. */
    show(level:number,rest:Point|null,organ:Object3D,deform:Deform,seconds:number,camera:PerspectiveCamera){
      if(!(level>0)||!rest){if(lamp)lamp.visible=false;return;}
      if(!lamp){lamp=new PointLight(TISSUE_LIGHT.color,0,TISSUE_LIGHT.reachMm,2);lamp.name='Pointer light';scene.add(lamp);}
      spot.set(rest[0],rest[1],rest[2]);deform(spot,seconds,spot);organ.localToWorld(spot);
      eye.setFromMatrixPosition(camera.matrixWorld).sub(spot);
      const far=eye.length();
      lamp.position.copy(spot);if(far>0)lamp.position.addScaledVector(eye,Math.min(TISSUE_LIGHT.liftMm,far)/far);
      // A point lamp's light falls with the square of the distance: this is the strength that lays `level` on the point under it.
      lamp.intensity=Math.min(1,level)*TISSUE_LIGHT.level*TISSUE_LIGHT.liftMm*TISSUE_LIGHT.liftMm;lamp.visible=true;
    },
    /** For tests and the smoke: the lamp as it stands. */
    lamp:()=>lamp,
    dispose(){if(lamp){scene.remove(lamp);lamp.dispose();lamp=null;}grid=undefined;gridKey='';normal=null;}
  };
}
