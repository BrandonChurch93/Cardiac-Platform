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
/** EVERY CODE IS OF EXACTLY ONE CLASS (lead, 3:06 AM MT, 5 December 2026: "Class every code of the closed list in exactly one of
 * three ... WAITING (loading, not-drawn-yet: owed), ABSENT (the state asks for nothing that can be drawn: owes nothing, the mark
 * comes), FAULT (it should have drawn and cannot ...). On a held page a fault never says ready, and the host carries the code. A
 * capture stops on a fault; it does not take a bare heart.").
 * - 'waiting': it passes by itself; while it stands a held page is not ready.
 *   loading: the map or the places are on their way. not-drawn-yet: a layer can be drawn and its picture is owed.
 * - 'absent': nothing is owed and nothing is wrong; a held page is ready as it stands.
 *   not-asked: the state asks no layer, or its switch is off. no-wall: the engine holds no wall for the case the heart carries,
 *   so there is no scar of that case to draw and the plain heart is the true picture.
 * - 'fault': a layer is asked, it should have been drawn and it cannot be; a held page never says it is ready.
 *   map-failed: the download failed. worker-failed: the worker could not start, or failed. no-mesh and no-registration: the wall
 *   is there and this body cannot take it. no-term: the term should have been carried from the making and is not. no-heart: a
 *   layer is asked and there is no heart. no-case: the state asks a layer and the page gave the heart no case. */
export type ReasonClass='waiting'|'absent'|'fault';
export const REASON_CLASS:Readonly<Record<LayerReason,ReasonClass>>={
  'loading':'waiting','not-drawn-yet':'waiting',
  'not-asked':'absent','no-wall':'absent',
  'map-failed':'fault','worker-failed':'fault','no-mesh':'fault','no-registration':'fault','no-term':'fault','no-heart':'fault','no-case':'fault',
};
