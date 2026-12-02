// P1 is a public measurement format, not a hardware signature.
// Four decimal integers in configured order, each in tenths of a frame/second.
const tierNames = ['low', 'balanced', 'high', 'ultra'];
const checksum = (s) => String([...s].reduce((r, c) => (r * 37 + c.charCodeAt(0)) % 97, 0)).padStart(2, '0');

/** @param {number[]} fps */
export function encodeProbeCode(fps) {
  if (fps.length !== 4 || !fps.every(n => Number.isFinite(n) && n >= 0 && n < 9999.95)) {
    throw new Error('Four valid frame rates are required.');
  }
  const body = 'P1-' + fps.map(n => Math.round(n * 10)).join('.');
  return body + '-' + checksum(body);
}

/** @param {string} input @returns {Record<string, number>} */
export function decodeProbeCode(input) {
  const s = String(input).trim().toUpperCase();
  const m = /^P1-((?:0|[1-9]\d{0,4})(?:\.(?:0|[1-9]\d{0,4})){3})-(\d{2})$/.exec(s);
  if (!m || checksum(s.slice(0, -3)) !== m[2]) throw new Error('Check the code and try again.');
  return Object.fromEntries(m[1].split('.').map((n, i) => [tierNames[i], Number(n) / 10]));
}
