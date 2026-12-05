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
 * that wall's depth: the radius the tissue itself gives a hand that comes down on the turn's line. The box's walls are upright, so the hand's height changes nothing while it is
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

/** One taking of hold on the box as the long drag's rule (heart-drag.ts, `takeHold`) should have it, worked here in the flat, on the
 * floor plan of the harness (the eye is level, so a point's place across the page does not depend on its height), from the harness's
 * own measures and one number of the rule's: the limit. Px are of the page, counted to the right from the turn's line. */
export interface BoxHold {
  /** The radius the rule is given, and whether the tissue's own serves or the stand-in. */
  radiusPx:number;tissue:boolean;
  /** How far round from face-on the hand took hold, degrees, to the eye's right the greater. */
  fromDeg:number;
  /** The eye's turn, radians, for a hand now at `toPx`: the face goes with the hand, so the eye goes the other way round. */
  eye(toPx:number):number;
  /** Whether a hand at `toPx` stands past the limit. */
  straight(toPx:number):boolean;
}

/** A hand takes hold `fromPx` to the right of the turn's line with the eye at `azimuth`. `onBox`: whether the hand is at a height
 * where the box is; above or below it no tissue is met. `standInPx`: the stand-in's radius, where it is not the outline's half. */
export function boxHold(view:BoxView,limitDeg:number,azimuth=0,fromPx=0,onBox=true,standInPx=boxOutlineHalfPx(view,azimuth)):BoxHold{
  const perUnit=view.canvasHeightPx/(2*Math.tan(view.lensDeg*Math.PI/360)),limit=limitDeg*Math.PI/180;
  // Toward the eye, and to the eye's right, on the floor plan (x, z).
  const toward=[Math.sin(azimuth),Math.cos(azimuth)],right=[Math.cos(azimuth),0-Math.sin(azimuth)];
  // The ray from the eye through the hand, met with the box's walls: the nearest crossing that lies inside both pairs of walls.
  const eye=[view.eyeMm*toward[0],view.eyeMm*toward[1]],way=[fromPx/perUnit*right[0]-toward[0],fromPx/perUnit*right[1]-toward[1]],half=[view.halfWidthMm,view.halfDepthMm];
  let near=-Infinity,far=Infinity;
  for(const i of [0,1]){const a=(0-half[i]-eye[i])/way[i],b=(half[i]-eye[i])/way[i];near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));}
  const met=onBox&&near<=far&&near>0?[eye[0]+near*way[0],eye[1]+near*way[1]]:null;
  const ahead=met?met[0]*toward[0]+met[1]*toward[1]:0,round=met?Math.hypot(met[0],met[1]):0,own=met?round*perUnit/(view.eyeMm-ahead):0;
  const tissue=met!==null&&ahead>0&&own>standInPx,radiusPx=tissue?own:standInPx;
  // The circle turned by, mm: the met point's own; else the one that stands `standInPx` wide at its nearest point.
  const mm=tissue?round:standInPx*view.eyeMm/(perUnit+standInPx);
  /** Where a point of that circle stands across the page at `angle` round from face-on, and how fast that goes with the angle. */
  const place=(angle:number)=>mm*Math.sin(angle)*perUnit/(view.eyeMm-mm*Math.cos(angle));
  const pace=(angle:number)=>mm*perUnit*(view.eyeMm*Math.cos(angle)-mm)/(view.eyeMm-mm*Math.cos(angle))**2;
  /** The angle of the point under a hand at `px`: found by halving within the limit, straight on past it. */
  const angle=(px:number)=>{
    if(px>place(limit))return limit+(px-place(limit))/pace(limit);
    if(px<place(0-limit))return (px-place(0-limit))/pace(limit)-limit;
    let low=0-limit,high=limit;
    for(let i=0;i<80;i++){const mid=(low+high)/2;if(place(mid)<px)low=mid;else high=mid;}
    return (low+high)/2;
  };
  const from=angle(fromPx);
  return {radiusPx,tissue,fromDeg:(tissue&&met?Math.atan2(met[0]*right[0]+met[1]*right[1],ahead):from)*180/Math.PI,
    eye:toPx=>from-angle(toPx),straight:toPx=>toPx>place(limit)||toPx<place(0-limit)};
}
