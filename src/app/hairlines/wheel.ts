// A wheel over the label layer, handed on to the heart's canvas.
//
// The layer is the figure's sibling, laid over the heart, so a wheel over a spot never reaches the canvas, where the
// scene listens for it (src/core/visitor-runtime.ts: "The listener is on the canvas alone"). The layer hands the canvas
// a copy of each wheel it gets; what the wheel then does is the scene's alone (src/core/heart-zoom.ts), as it is over
// the canvas: the same zoom, in the same places, with the same keys. Where the scene takes its copy the wheel over the
// spot is taken too, so the page does not scroll under a heart that zoomed; where the scene leaves it, so does the layer.
// Nothing here knows a zoom, a place or a number.

/** What is read of a wheel. A browser's WheelEvent is one. */
export type WheelLike = {
  deltaX: number, deltaY: number, deltaZ: number, deltaMode: number,
  clientX: number, clientY: number, screenX: number, screenY: number,
  ctrlKey: boolean, metaKey: boolean, shiftKey: boolean, altKey: boolean,
  cancelable: boolean, preventDefault(): void,
};
export type WheelFields = Omit<WheelLike, 'preventDefault'> & {bubbles: true, composed: true};

/** The copy's fields: the wheel as it stands, going up the page from the canvas as a wheel there does. */
export function wheelFields(e: WheelLike): WheelFields {
  return {
    deltaX: e.deltaX, deltaY: e.deltaY, deltaZ: e.deltaZ, deltaMode: e.deltaMode,
    clientX: e.clientX, clientY: e.clientY, screenX: e.screenX, screenY: e.screenY,
    ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey, altKey: e.altKey,
    bubbles: true, cancelable: e.cancelable, composed: true,
  };
}

/**
 * Hands the canvas one copy of the wheel. 'taken': the canvas's listener took it, and the wheel itself is taken with
 * it. 'passed': handed on and left alone. 'none': there is no canvas.
 */
export function passWheel<E>(e: WheelLike, canvas: {dispatchEvent(event: E): boolean} | null | undefined, make: (fields: WheelFields) => E): 'taken' | 'passed' | 'none' {
  if (!canvas || typeof canvas.dispatchEvent !== 'function') return 'none';
  if (canvas.dispatchEvent(make(wheelFields(e)))) return 'passed';
  e.preventDefault();
  return 'taken';
}
