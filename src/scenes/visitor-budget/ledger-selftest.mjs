import assert from 'node:assert/strict';
import {installVisitorLedger} from './telemetry.mjs';
// No GPU or browser is opened. Exercise the exact injected call accounting on a synthetic
// API trace independently of the physical Chromium witness; never use these numbers as results.
const enums={TEXTURE_2D:3553,TEXTURE_3D:32879,TEXTURE_2D_ARRAY:35866,TEXTURE_CUBE_MAP:34067,TEXTURE_CUBE_MAP_POSITIVE_X:34069,TEXTURE_CUBE_MAP_NEGATIVE_Z:34074,
  TEXTURE0:33984,FRAMEBUFFER:36160,READ_FRAMEBUFFER:36008,DRAW_FRAMEBUFFER:36009,RENDERBUFFER:36161,
  RGBA8:32856,R8:33321,RGBA16F:34842,RGBA:6408,UNSIGNED_BYTE:5121,DEPTH_COMPONENT24:33190,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6};
class GL{constructor(canvas){this.canvas=canvas;Object.assign(this,enums);}getExtension(){return null;}getParameter(){return 0;}}
const fn=['bindFramebuffer','framebufferTexture2D','framebufferTextureLayer','framebufferRenderbuffer','activeTexture','bindTexture','bindRenderbuffer','deleteTexture','deleteRenderbuffer',
  'texStorage2D','texStorage3D','texImage2D','texImage3D','generateMipmap','copyTexImage2D','compressedTexImage2D','compressedTexImage3D','renderbufferStorage','renderbufferStorageMultisample',
  'drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','readPixels'];
for(const name of fn)GL.prototype[name]=function(){};
GL.prototype.texStorage2D=GL.prototype.texStorage3D=function(_target,levels){this.lastNativeLevels=Math.trunc(levels);};
GL.prototype.getTexParameter=function(){return this.lastNativeLevels;};
class Canvas{constructor(){this.width=32;this.height=16;this.gl=new GL(this);}getContext(){return this.gl;}getAttribute(){return 'Live heart at low level';}}
globalThis.window={};globalThis.HTMLCanvasElement=Canvas;globalThis.WebGL2RenderingContext=GL;
installVisitorLedger();const gl=new Canvas().getContext('webgl2'),snap=()=>globalThis.window.__visitorLedgers()[0];
const v={},arr={},cube={},tex={},rb={},fbo={};
// 3D mips halve all dimensions: 8x4x4 + 4x2x2 + 2x1x1 + 1x1x1 = 147 bytes.
gl.bindTexture(gl.TEXTURE_3D,v);gl.texStorage3D(gl.TEXTURE_3D,4,gl.R8,8,4,4);
assert.equal(snap().peakBytes,147);gl.generateMipmap(gl.TEXTURE_3D);assert.equal(snap().peakBytes,147);
// Array layer count is constant: (8x4 + 4x2 + 2x1 + 1x1) * 4 = 172 bytes.
gl.bindTexture(gl.TEXTURE_2D_ARRAY,arr);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,4,gl.R8,8,4,4);
assert.equal(snap().peakBytes,319);
// All six cube faces are allocated at each level: (16+4+1) * 4 * 6 = 504.
gl.bindTexture(gl.TEXTURE_CUBE_MAP,cube);gl.texStorage2D(gl.TEXTURE_CUBE_MAP,3,gl.RGBA8,4,4);assert.equal(snap().peakBytes,823);
// Mutable repeated upload at the same face+level replaces bytes, it does not stack.
gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,4,4,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,4,4,0,gl.RGBA,gl.UNSIGNED_BYTE,null);assert.equal(snap().peakBytes,887);
gl.generateMipmap(gl.TEXTURE_2D);assert.equal(snap().peakBytes,907);
gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,4,gl.DEPTH_COMPONENT24,4,3);
assert.equal(snap().peakBytes,1051);gl.deleteTexture(cube);gl.deleteRenderbuffer(rb);
gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,0,gl.TEXTURE_2D,tex,0);
gl.drawElements(gl.TRIANGLES,12,0,0);gl.drawArraysInstanced(gl.TRIANGLES,0,6,3);
gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.drawArrays(gl.TRIANGLES,0,6);gl.readPixels(0,0,1,1,0,0);
const s=snap();assert.equal(s.frames,1);assert.deepEqual(s.cold,{f1:{calls:2,triangles:10},default:{calls:1,triangles:2}});
assert.equal(s.peakBytes,1051);assert.equal(s.resources.filter(x=>x.deleted).length,2);assert.deepEqual(s.issues,[]);
const npot={};gl.bindTexture(gl.TEXTURE_2D,npot);
gl.texStorage2D(gl.TEXTURE_2D,Math.log2(1536)+1,gl.RGBA8,1536,768);
const np=snap().resources.find(x=>x.width===1536);assert.equal(np.images,11);assert.equal(np.bytes,6291448);
assert.equal(np.nativeImmutableLevels,11);
gl.compressedTexImage3D();assert.equal(snap().issues.length,1);
console.log('PASS: actual ledger implementation, 3D, arrays, cube faces, mutable mips, depth x samples, deletion high-water, FBOs, weighted draws, unsupported-format refusal.');
