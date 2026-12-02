import config from '../../config/showcase.json';

export type ProbeTier = 'low' | 'balanced' | 'high' | 'ultra';
export type ProbeDriver = {
  draw(frame: number): void;
  info(): {width: number; height: number; visitorTier: string; samples?: unknown; fixture?: unknown};
  dispose(): void;
};
export type CreateProbeDriver = (canvas: HTMLCanvasElement, tier: ProbeTier) => ProbeDriver | Promise<ProbeDriver>;
export type TierResult = {
  tier: ProbeTier; frames: number; width: number; height: number; firstFrameMs: number;
  elapsedMs: number; fps: number; p95Ms: number; samples?: number; meshTriangles?: number;
};
const orderedIds: ProbeTier[] = ['low', 'balanced', 'high', 'ultra'];
export function probeTiers() {
  if (config.perf.tiers.map(t => t.id).join() !== orderedIds.join()) {
    throw Error('Rendering levels changed. Update the probe code format.');
  }
  return config.perf.tiers.map((t, i) => ({...t, id: orderedIds[i]}));
}
export function bufferSize(w: number, h: number, dpr: number, max: number) {
  const ratio = Math.min(dpr, max);
  if (![w, h, ratio].every(v => Number.isFinite(v) && v > 0)) throw Error('Preview size unavailable.');
  return {width: Math.max(1, Math.floor(w * ratio)), height: Math.max(1, Math.floor(h * ratio))};
}

function animationTick(signal: AbortSignal): Promise<number> {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const stop = () => { cancelAnimationFrame(id); reject(signal.reason); };
    const id = requestAnimationFrame(() => {
      signal.removeEventListener('abort', stop);
      if (document.hidden) return reject(Error('The tab was hidden. Run the check again.'));
      // Use monotonic wall time at callback entry, not virtual film time or a GPU query.
      resolve(performance.now());
    });
    signal.addEventListener('abort', stop, {once: true});
  });
}

export async function measureTier(canvas: HTMLCanvasElement, tier: ProbeTier, create: CreateProbeDriver,
    signal: AbortSignal, onFrames: (n: number) => void): Promise<TierResult> {
  const width = canvas.width, height = canvas.height, frames = config.perf.probeFrames;
  if (!Number.isInteger(frames) || frames < 1) throw Error('Invalid measurement frame count.');
  const begin = performance.now();
  const driver = await create(canvas, tier);
  let gl: WebGL2RenderingContext | null = null;
  try {
    signal.throwIfAborted();
    gl = canvas.getContext('webgl2');
    const state = driver.info();
    const mesh = state.fixture && typeof state.fixture === 'object' && 'triangles' in state.fixture
      ? state.fixture.triangles : undefined;
    const count = (n: unknown) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 ? n : undefined;
    if (!gl || state.visitorTier !== tier || gl.drawingBufferWidth !== width || gl.drawingBufferHeight !== height ||
        state.width !== width || state.height !== height) throw Error('The renderer did not apply this level or buffer size.');
    const pixel = new Uint8Array(4);
    const drawComplete = (frame: number) => {
      driver.draw(frame);
      // Rendering finishes on the default framebuffer. A blocking one-pixel read makes
      // prior drawing observable even with browsers that defer work behind gl.finish().
      gl!.readPixels(width >> 1, height >> 1, 1, 1, gl!.RGBA, gl!.UNSIGNED_BYTE, pixel);
      if (gl!.isContextLost() || gl!.getError() !== gl!.NO_ERROR) throw Error('The graphics context could not complete a frame.');
    };
    drawComplete(0);
    const firstFrameMs = performance.now() - begin;
    let tick = await animationTick(signal);
    const start = tick, intervals: number[] = [];
    for (let frame = 1; frame <= frames; frame++) {
      signal.throwIfAborted();
      drawComplete(frame);
      // The trailing RAF includes the last submission, readback and wait for refresh.
      const next = await animationTick(signal);
      intervals.push(next - tick);
      tick = next;
      if (frame % 10 === 0 || frame === frames) onFrames(frame);
    }
    const elapsedMs = tick - start;
    if (!(elapsedMs > 0)) throw Error('Frame time unavailable.');
    intervals.sort((a,b) => a-b);
    return {tier, frames, width, height, firstFrameMs, elapsedMs, fps: frames * 1000 / elapsedMs,
      p95Ms: intervals[Math.ceil(frames * .95) - 1], samples: count(state.samples), meshTriangles: count(mesh)};
  } finally {
    // Keep no live GPU resources between tiers or repeated runs.
    try { driver.dispose(); }
    finally { gl?.getExtension('WEBGL_lose_context')?.loseContext(); }
  }
}
