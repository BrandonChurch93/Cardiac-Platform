// The wall the sites stand on, in every body the product can load, held to the registration's pin.
//
// A site is a place on one mesh: the outside wall the registration is pinned to. The product loads
// that wall from more than one packed body. If the wall in any body changes, a site drifts on the
// screen while the pinned file still passes. This test fails first.
//
// No browser. The bodies are made the way the build makes them (tools/first-heart-assets.mjs) and
// unpacked by the product's own code (src/world/heart/unpack.ts).
//
// Fails when
//   - the heart file is not the pinned file,
//   - the embedded body does not unpack to the pinned file,
//   - the light body does not hold the wall, or holds it with other bytes than the pin's,
//   - the full body holds a wall of its own, or a mesh that is not the pinned file's,
//   - one byte of any body is altered (shown below on each body, three ways).
import {beforeAll,describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {unpackGeometry} from '../../src/world/heart/unpack';
import {bodyParts} from '../first-heart-assets.mjs';
import pin from '../../src/engine/registration/pin.json';
import {accessorSpan,judgeBody,meshesOf,sha256,wallOf} from './wall-bodies.mjs';

const dir=new URL('../../src/world/heart/',import.meta.url);
const source=name=>readFileSync(new URL(name+'.field',dir));
const bytes=b=>new Uint8Array(b.buffer,b.byteOffset,b.byteLength);
// What each body must hold. `wall`: the registered wall is in it. `whole`: it is the whole pinned file.
const kinds={embedded:{wall:true,whole:true},light:{wall:true,whole:false},full:{wall:false,whole:false}};
let file,reference,packed;

beforeAll(()=>{
  file=bytes(readFileSync(new URL('cardiac-atlas.glb',dir)));
  reference=meshesOf(file);
  packed={embedded:bytes(source('geometry')),light:bytes(bodyParts(true,source)[0]),full:bytes(bodyParts(false,source)[0])};
},120000);

// WALL_BODIES_PRINT=1 prints what each altered byte gives.
const show=(kind,what,r)=>{if(process.env.WALL_BODIES_PRINT==='1')console.log(kind+', '+what+': '+r.faults.join('; '));return r;};
const judged=(kind,body)=>{
  let glb;
  try{glb=unpackGeometry(Uint8Array.from(body));}catch(e){return {faults:['the body does not unpack: '+e.message]};}
  try{return judgeBody(glb,pin,reference,kinds[kind]);}catch(e){return {faults:['the body cannot be read: '+e.message]};}
};

describe('the wall in every body, against the pin',()=>{
  it('the heart file is the pinned file, and its wall is the pinned wall',()=>{
    expect(sha256(file)).toBe(pin.glbSha256);
    const wall=wallOf(reference,pin);
    expect(wall).toBeTruthy();
    expect(wall.hashes.POSITION).toBe(pin.positionsSha256);
    expect(wall.hashes.indices).toBe(pin.indicesSha256);
    expect(reference.filter(m=>m.name===pin.mesh)).toHaveLength(1);
  });

  it('the embedded body unpacks to the pinned file, byte for byte',()=>{
    const glb=unpackGeometry(Uint8Array.from(packed.embedded));
    expect(sha256(glb)).toBe(pin.glbSha256);
    const r=judged('embedded',packed.embedded);
    expect(r.faults).toEqual([]);
    expect(r.meshes).toBe(reference.length);
    expect(r.wall).toBe('the pinned wall');
  });

  it('the light body holds the pinned wall and nothing else',()=>{
    const r=judged('light',packed.light);
    expect(r.faults).toEqual([]);
    expect(r.meshes).toBe(1);
    expect(r.wall).toBe('the pinned wall');
  });

  it('the full body holds no wall of its own; every mesh in it is the pinned file\'s',()=>{
    const r=judged('full',packed.full);
    expect(r.faults).toEqual([]);
    expect(r.meshes).toBe(reference.length-1);
    expect(r.wall).toBe('no wall');
  });

  it('the light and the full body together hold every mesh of the pinned file once',()=>{
    const names=k=>meshesOf(unpackGeometry(Uint8Array.from(packed[k]))).map(m=>m.layer+'|'+m.name);
    expect([...names('light'),...names('full')].sort()).toEqual(reference.map(m=>m.layer+'|'+m.name).sort());
  });
});

describe('one altered byte of each body fails',()=>{
  // The mesh whose bytes are altered: the wall where the body holds it, else the body's first mesh.
  const target=glb=>{const all=meshesOf(glb);return wallOf(all,pin)??all[0];};
  for(const kind of Object.keys(kinds)){
    it(kind+': one byte of the packed body (how one accessor is packed)',()=>{
      const glb=unpackGeometry(Uint8Array.from(packed[kind])),m=target(glb),body=Uint8Array.from(packed[kind]);
      const at=8+m.accessors.POSITION;
      body[at]=body[at]===1?2:1;
      const r=show(kind,'packed byte '+at+' (how the points are packed)',judged(kind,body));
      expect(r.faults.length).toBeGreaterThan(0);
    });
    it(kind+': one byte of the packed body\'s compressed stream',()=>{
      const body=Uint8Array.from(packed[kind]);
      const at=body.length>>1;body[at]^=1;
      expect(show(kind,'packed byte '+at+' (compressed stream)',judged(kind,body)).faults.length).toBeGreaterThan(0);
    });
    for(const part of ['POSITION','indices'])it(kind+': one byte of the unpacked '+(part==='indices'?'triangles':'points'),()=>{
      const glb=unpackGeometry(Uint8Array.from(packed[kind])),m=target(glb);
      const [start,length]=accessorSpan(glb,m.accessors[part]);
      glb[start+(length>>1)]^=1;
      const r=show(kind,'unpacked byte '+(start+(length>>1)),judgeBody(glb,pin,reference,kinds[kind]));
      expect(r.faults.length).toBe(1);
      expect(r.faults[0]).toContain(m.name);
      expect(r.faults[0]).toContain(part==='indices'?'triangles':'points');
    });
  }
  it('a body that should hold the wall and does not, fails',()=>{
    const glb=unpackGeometry(Uint8Array.from(packed.full));
    expect(judgeBody(glb,pin,reference,kinds.light).faults.join(' ')).toContain('holds no wall');
  });
  it('a body that should hold no wall and does, fails',()=>{
    const glb=unpackGeometry(Uint8Array.from(packed.light));
    expect(judgeBody(glb,pin,reference,kinds.full).faults.join(' ')).toContain('holds a wall of its own');
  });
  it('a body that should be the whole pinned file and is not, fails',()=>{
    const glb=unpackGeometry(Uint8Array.from(packed.light));
    expect(judgeBody(glb,pin,reference,kinds.embedded).faults.join(' ')).toContain('not the pinned file');
  });
});
