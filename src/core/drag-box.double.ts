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

/** How far in front of the turn's upright line the box's wall stands on the eye's side with the eye at `azimuth`, in px of the page at
 * that wall's depth: the radius the tissue itself gives. The box's walls are upright, so the hand's height changes nothing while it is
 * on the box. */
export function boxTissuePx(view:BoxView,azimuth=0){
  const ahead=Math.min(view.halfWidthMm/Math.abs(Math.sin(azimuth)),view.halfDepthMm/Math.abs(Math.cos(azimuth)));
  return ahead*view.canvasHeightPx/(2*Math.tan(view.lensDeg*Math.PI/360)*(view.eyeMm-ahead));
}

/** Half the width of the box's outline as the eye at `azimuth` draws it, px of the page: its four upright edges across the view, each at
 * its own depth. The stand-in, and the least radius the rule gives. */
export function boxOutlineHalfPx(view:BoxView,azimuth=0){
  const across=[-1,1].flatMap(x=>[-1,1].map(z=>{
    const cx=x*view.halfWidthMm,cz=z*view.halfDepthMm,depth=view.eyeMm-(cx*Math.sin(azimuth)+cz*Math.cos(azimuth));
    return (cx*Math.cos(azimuth)-cz*Math.sin(azimuth))*view.canvasHeightPx/(2*Math.tan(view.lensDeg*Math.PI/360)*depth);
  }));
  return (Math.max(...across)-Math.min(...across))/2;
}

/** The radius of a grab on the box with the eye at `azimuth`: the tissue's own, and never less than the stand-in. */
export function boxRadiusPx(view:BoxView,azimuth=0){
  return Math.max(boxTissuePx(view,azimuth),boxOutlineHalfPx(view,azimuth));
}

/** The eye's turn for one px of hand to the right, by the rule, for a grab on the box with the eye at `azimuth`. */
export function boxPerPx(view:BoxView,azimuth=0){
  return eyeTurnPerPx(boxRadiusPx(view,azimuth));
}
