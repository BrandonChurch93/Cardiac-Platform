// STILL ONLY WHERE THE PAGE DREW (ACTS.md, rulings 53 and 57; the lead, December 6, 2026). Pages of the reading "sharp"
// (fixtures/sharp.html) for the count of the scene's drawn events between the held visit's two reads. An item that reads the
// same in both reads counts as still only where the page drew at least one picture between them; where none was counted the
// clause is unproven before any difference is read, never passed and never failed.
//   figure-undrawn  a figure that changes with each picture, on a held page that draws none between the reads: it reads the same
//                   twice there and another word in the free visit's read. Unproven. Before this rule it read failed.
//   still-undrawn   nothing changes at all, and the held page draws no picture between the reads. Unproven. Before this rule
//                   it read satisfied.
//   drawn-stands    THEIR TWIN: pictures are drawn between the reads and the figure stands. Satisfied, and the reason says
//                   that pictures were counted. The failing twins with pictures drawn are the pages blurs, rewords, adds,
//                   shifts and fades of fixtures/sharp.mjs, which draw at every address and stay failed.
// This file is read by fixtures/sharp.mjs and reads nothing of it.
const clause = 'retain-text-sharpness-under-load', none = 'no picture was counted between the held visit\'s two reads';
const fx = (name, result, words) => ({name: 'sharp-' + name + '-wide', size: 'wide', path: '/sharp.html?case=readout-' + name, expect: {[clause]: result}, says: {[clause]: words}});
export const sharpDrawnFixtures = [
  fx('figure-undrawn', 'unproven', none), fx('still-undrawn', 'unproven', none),
  fx('drawn-stands', 'satisfied', 'counted between the held visit\'s two reads, so what reads the same in both stood while the page drew')
];
