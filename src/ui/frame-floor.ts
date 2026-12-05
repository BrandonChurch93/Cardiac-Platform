// From 1024 px wide the top line's words take their smallest size from the largest
// 16:9 frame that fits the window, not from the window's height: a tall, narrow
// window would otherwise grow them past the right margin (the lead's ruling,
// 7:14 PM MT, 4 December). In a 16:9 window the two floors are the same number.
// Below 1024 px, and for every other text, the floor in text-floor.ts stands.
// The frame's shape is a constant here until it moves to config with the other keys.
import {capRatio} from './text-floor';
export const frameShape={width:16,height:9} as const;
export const frameFloorVar='--text-min-frame';
// The frame's height as a share of the window's width, in vw.
const frameHeightVw=100*frameShape.height/frameShape.width;
export const frameFloor=(minCapShare:number)=>'calc(min(100vh,'+frameHeightVw+'vw)*'+minCapShare+'/'+capRatio+')';
// The same floor in CSS pixels, for a window of the given size.
export const frameFloorPx=(minCapShare:number,width:number,height:number)=>Math.min(height,width*frameShape.height/frameShape.width)*minCapShare/capRatio;
