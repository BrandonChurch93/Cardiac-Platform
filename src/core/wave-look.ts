import {recoveryMs} from '../engine/wall.json';

/** Presentation of the invented model. Its global loop recovery threshold bounds the
 * afterglow; this is not a measured per-cell refractory state or an action-potential trace. */
export const WAVE_LOOK=Object.freeze({
  riseMs:2,coreEndMs:8,shoulderEndMs:recoveryMs,
  coreLight:1.55,shoulderLight:.98,
  // Linear multipliers of Rhythm's own accent. AgX desaturates near-white peaks;
  // emphasize red at the fresh head, then recover the unmodified accent as the light fades.
  headGreen:.26,headBlue:.035,
});

/** Rise/end of the fresh head (ms after that cell's own arrival), then head/tail
 * radiance. Chapter 4 presents the field at story speed; let several frames
 * share the rise and fall, instead of holding a near-flat bright afterimage. */
export const KEY_ENVELOPE=[WAVE_LOOK.riseMs,WAVE_LOOK.coreEndMs,WAVE_LOOK.coreLight,WAVE_LOOK.shoulderLight] as const;
export const STORY_ENVELOPE=[48,112,.78,.22] as const;
