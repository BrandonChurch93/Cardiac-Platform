import {eyeTurnPerPx} from './heart-drag';

/** For the tests of the running scene whose heart is a box at the scene's centre, seen level by an eye that turns about it: what the
 * drag's rule (heart-drag.ts) is given there, worked from the harness's own measures and not from the runtime. */
export interface BoxView {
  /** The eye's distance from the box's centre, mm, and its lens, degrees up and down. */
  eyeMm:number;lensDeg:number;
  /** The canvas's height on the page, CSS px. */
  canvasHeightPx:number;
  /** Half the box's width (across the eye at the front view) and half its depth (toward it), mm. */
  halfWidthMm:number;halfDepthMm:number;
}

/** The radius of a grab on the box with the eye at `azimuth`: how far in front of the turn's upright line the box's wall stands on the
 * eye's side, in px of the page at that wall's depth. The box's walls are upright, so the hand's height changes nothing while it is
 * on the box. */
export function boxRadiusPx(view:BoxView,azimuth=0){
  const ahead=Math.min(view.halfWidthMm/Math.abs(Math.sin(azimuth)),view.halfDepthMm/Math.abs(Math.cos(azimuth)));
  return ahead*view.canvasHeightPx/(2*Math.tan(view.lensDeg*Math.PI/360)*(view.eyeMm-ahead));
}

/** The eye's turn for one px of hand to the right, by the rule, for a grab on the box with the eye at `azimuth`. */
export function boxPerPx(view:BoxView,azimuth=0){
  return eyeTurnPerPx(boxRadiusPx(view,azimuth));
}
