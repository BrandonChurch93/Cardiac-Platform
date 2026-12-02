// From the repo root, after npm ci: node out/proof-witness/texture-probe.mjs
// No server, downloaded assets, screenshots, or network access required.
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const expected = Buffer.alloc(64);
for (let i = 0; i < 16; i++) {
  expected.set(i % 4 < 2 ? [255, 0, 0, 255] : [0, 255, 0, 255], i * 4);
}
const png = await sharp(expected, { raw: { width: 4, height: 4, channels: 4 } }).png().toBuffer();
const browser = await chromium.launch({
  executablePath: '/opt/pplx-chromium/chrome', headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader', '--no-first-run', '--disable-background-networking'],
});
try {
  const page = await browser.newPage();
  await page.context().setOffline(true);
  const result = await page.evaluate(async ({ pngBase64, expected }) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 4;
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
    if (!gl) throw Error('WebGL2 unavailable');
    const debug = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL);
    if (!renderer || !/swiftshader/i.test(renderer)) throw Error('Unexpected renderer: ' + renderer);
    const ext = gl.getExtension('WEBGL_compressed_texture_s3tc');
    if (!ext) throw Error('BC1 extension unavailable');
    function check(stage) {
      const e = gl.getError();
      if (e !== gl.NO_ERROR) throw Error(stage + ': WebGL error ' + e);
    }
    function shader(type, source) {
      const s = gl.createShader(type);
      gl.shaderSource(s, source); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      return s;
    }
    const program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, `#version 300 es
      void main() {
        vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
        gl_Position = vec4(p*2.-1.,0.,1.);
      }`));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float; uniform sampler2D tex; out vec4 pixel;
      void main() { pixel=texelFetch(tex,ivec2(gl_FragCoord.xy),0); }`));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program); gl.uniform1i(gl.getUniformLocation(program, 'tex'), 0);
    gl.bindVertexArray(gl.createVertexArray()); gl.viewport(0, 0, 4, 4); gl.disable(gl.DITHER);
    const runs = [];
    for (const forceFallback of [false, true]) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      let upload;
      if (ext && !forceFallback) {
        // RGB565 endpoints red and green; 2-bit selectors [0,0,1,1] per row.
        gl.compressedTexImage2D(gl.TEXTURE_2D, 0, ext.COMPRESSED_RGB_S3TC_DXT1_EXT, 4, 4, 0,
          Uint8Array.of(0x00, 0xf8, 0xe0, 0x07, 0x50, 0x50, 0x50, 0x50));
        upload = 'compressedTexImage2D / linear BC1 RGB (COMPRESSED_RGB_S3TC_DXT1_EXT)';
      } else {
        const img = new Image(); img.src = 'data:image/png;base64,' + pngBase64; await img.decode();
        if (img.naturalWidth !== 4 || img.naturalHeight !== 4) throw Error('Unexpected PNG size');
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
        upload = 'PNG / browser Image.decode / texImage2D / RGBA8';
      }
      check('upload'); gl.clearColor(1, 0, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3); check('draw');
      const out = new Uint8Array(64); gl.readPixels(0, 0, 4, 4, gl.RGBA, gl.UNSIGNED_BYTE, out);
      check('readPixels');
      if (!out.every((v, i) => v === expected[i])) throw Error('Incorrect readback: ' + Array.from(out));
      runs.push({ forceFallback, upload, firstRow: Array.from(out.slice(0,16)), rgba: Array.from(out) });
      gl.deleteTexture(t);
    }
    return { renderer, glVersion: gl.getParameter(gl.VERSION), runs };
  }, { pngBase64: png.toString('base64'), expected: Array.from(expected) });
  console.log(JSON.stringify({
    passed: true, at: new Date().toISOString(), chromium: browser.version(),
    probeSha256: hash(readFileSync(new URL(import.meta.url))), width: 4, height: 4,
    pngSha256: hash(png), expectedRawSha256: hash(expected), renderer: result.renderer,
    glVersion: result.glVersion, results: result.runs.map(({ rgba, ...rest }) => ({
      ...rest, matchedPixels: rgba.length / 4, actualRawSha256: hash(Buffer.from(rgba)),
    })),
    scope: 'Raw linear BC1 and decoded PNG sample exactly under SwiftShader; does not test a KTX2 container, Basis transcoder, or production materials.',
  }, null, 2));
} finally {
  await browser.close();
}
