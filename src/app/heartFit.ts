// The heart's outline fills its slot below the medium breakpoint. The slot is the
// part of the screen between the head and the layout.phone.heartTopShare line. The
// canvas the scene draws on runs past the slot, under the head and under the
// sheet, so that the outline, and not the canvas, fills it.
// Nothing is read from the scene at run time. The camera is fixed, so the outline
// of the heart is a fixed share of the canvas's height, a little below its
// middle; and what the camera draws grows with the canvas's height. The style
// sheet sizes the canvas from the two figures below. They were measured, not
// chosen: src/app/verify-phone-sheets.mjs reads the scene's readout at every
// smoke screen at both sizes and fails if either has drifted by more than
// heartMeasure.drift. The heart does not change size when the visitor turns it.
export const heartMeasure={
  // The outline's height over the canvas's height.
  outlineOverCanvas:0.68,
  // How far the outline's middle lies below the canvas's middle, over the canvas's height.
  middleBelowCanvasMiddle:0.014,
  // How far either may be off before the smoke fails.
  drift:0.01,
};
// The custom properties the style sheet does its sums from.
export const heartFillVar='--heart-fill',heartMiddleVar='--heart-middle',heartAimVar='--heart-aim';

// The same sum the style sheet does, for the tests and the smoke: the canvas box
// that puts an outline of the slot's height on the slot's middle. Lengths in px
// from the top of the stage.
export function canvasFor(slot:{top:number,height:number},m:{outlineOverCanvas:number,middleBelowCanvasMiddle:number}=heartMeasure){
  const height=slot.height/m.outlineOverCanvas;
  return {top:slot.top+slot.height/2-height/2-height*m.middleBelowCanvasMiddle,height};
}
// The same box on whole pixels, as the style sheet rounds it where round() is
// known: the top edge and the bottom edge each go to the nearest pixel (a half
// goes down the screen, as in the style sheet), so neither is more than half a
// pixel from the sum above, and the height is whole.
export function wholeCanvasFor(slot:{top:number,height:number},m:{outlineOverCanvas:number,middleBelowCanvasMiddle:number}=heartMeasure){
  const {top,height}=canvasFor(slot,m),start=Math.round(top)+0,end=Math.round(top+height)+0;
  return {top:start,height:end-start};
}
// The slot: the stage less its insets, and no higher than the aim. The outline is
// aimed at layout.phone.heartAimShare of the screen's height and takes less where
// the head, or a chip in the stage's corner, leaves less.
export function slotFor(stage:number,screen:number,aimShare:number,inset:{top:number,bottom:number}){
  const height=Math.max(0,Math.min(stage-inset.top-inset.bottom,screen*aimShare));
  return {top:inset.top+(stage-inset.top-inset.bottom-height)/2,height};
}
