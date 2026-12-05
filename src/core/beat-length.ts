import config from '../../config/showcase.json';

/** The length of one beat of the heart, in ms: 60000 / heart.beat.restBpm, which is 25 frames at 30 a second (833.33 ms at 72 a
 * minute). This is the one number. The heart beats on it, a scrub ends at it, and whatever shows the beat beside the heart wraps on it,
 * so that the two stay together however long they play (lead, 6:07 PM MT, 4 December 2026). It is not a whole number of ms: show it
 * rounded, wrap on it unrounded. Do not write a rounded copy anywhere. */
export const BEAT_LENGTH_MS=60000/config.heart.beat.restBpm;
