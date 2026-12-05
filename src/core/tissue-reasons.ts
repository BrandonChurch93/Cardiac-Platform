/** WHY NO LAYER IS DRAWN: a closed list of codes (lead, 2:29 AM MT, 5 December 2026: "approved as a closed code list: null when a
 * layer draws"). The page's readout says one of them, or null. The first seven are the glue's (`cannot` in tissue-layers.ts); the last four are the
 * runtime's, which knows what is asked and what the last picture carried (visitor-runtime.ts). This file imports nothing.
 * - 'loading': the map or the places are not in yet. The only one that passes by itself.
 * - 'no-wall': the engine holds no wall for the case the heart carries.
 * - 'map-failed': the map's download failed.
 * - 'no-mesh': the heart has no mesh of the kind the registration takes.
 * - 'no-registration': the registration does not answer for this mesh (a body it is not pinned to), or its places do not fit it.
 * - 'worker-failed': the worker could not start, or failed.
 * - 'no-term': the term is not in the muscle's program.
 * - 'no-heart': no heart has been made.
 * - 'no-case': the heart carries no case.
 * - 'not-asked': the state on the screen asks no layer, or every layer it asks is switched off.
 * - 'not-drawn-yet': a layer is asked and can be drawn; the picture that carries it has not been drawn. */
export const LAYER_REASONS=['loading','no-wall','map-failed','no-mesh','no-registration','worker-failed','no-term','no-heart','no-case','not-asked','not-drawn-yet'] as const;
export type LayerReason=typeof LAYER_REASONS[number];
/** The reasons that pass without anything new being asked: while one of them stands, a held page is not ready. */
export const PASSING:readonly LayerReason[]=['loading','not-drawn-yet'];
