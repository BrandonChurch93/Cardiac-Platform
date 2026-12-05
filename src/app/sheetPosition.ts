// The sheet below the medium breakpoint has two positions. At rest its top is at
// layout.phone.sheetRestTopShare of the screen's height, with the bottom line in
// view above it. Raised, its top is on the layout.phone.heartTopShare line and
// never above it, so the heart keeps its share. The sheet's bottom is always the
// screen's bottom. Everything here is a sum from those two shares and the screen's
// height; "offset" is how far the sheet's top stands below the raised line, in px.
// Where the window has a bottom safe inset (a phone's home bar) the sheet rests one
// inset higher: what it shows above the safe line is what it shows with no inset.
export type SheetAt='rest'|'raised';
export type SheetBox={raisedTop:number,restTop:number,travel:number};
export const other=(at:SheetAt):SheetAt=>at==='rest'?'raised':'rest';

export function sheetBox(screen:number,heartTopShare:number,restTopShare:number,safeInset=0):SheetBox{
  if(!(restTopShare>=heartTopShare))throw Error('the sheet rests below the heart line');
  const raisedTop=screen*heartTopShare,restTop=Math.max(raisedTop,screen*restTopShare-safeInset);
  return {raisedTop,restTop,travel:restTop-raisedTop};
}
export const offsetAt=(at:SheetAt,box:SheetBox)=>at==='rest'?box.travel:0;
export const heightAt=(offset:number,screen:number,box:SheetBox)=>screen-box.raisedTop-offset;

// A drag follows the hand one to one, and stops at either position.
export const dragged=(startOffset:number,handMovedDown:number,box:SheetBox)=>
  Math.min(box.travel,Math.max(0,startOffset+handMovedDown));

// Let go, the sheet keeps its speed (px per ms, down is positive) and the speed
// halves every halfLifeMs: it would coast a further speed*halfLife/ln 2. It
// settles on the position nearer to where that coast ends.
export const coast=(speed:number,halfLifeMs:number)=>speed*halfLifeMs/Math.LN2;
export function released(offset:number,speed:number,halfLifeMs:number,box:SheetBox):SheetAt{
  return offset+coast(speed,halfLifeMs)>box.travel/2?'rest':'raised';
}
// A finger that moved less than slop from where it came down has pressed the
// handle, not dragged it.
export const pressed=(handMoved:number,slop:number)=>Math.abs(handMoved)<slop;

// The keyboard. Enter and Space press the handle like any button and switch
// position. The arrows and Home, End name a position outright. Escape lowers.
export function keyed(key:string,at:SheetAt):SheetAt|null{
  switch(key){
    case 'ArrowUp':case 'Home':case 'PageUp':return 'raised';
    case 'ArrowDown':case 'End':case 'PageDown':case 'Escape':return 'rest';
    default:return null;
  }
}

// The sheet's last row (the handoff's working copy on a phone) opened or closed.
// Opened with the sheet at rest, it raises the sheet, so what it holds can be seen;
// `lifted` remembers that the opening did it. Closed, it returns the sheet to rest
// only then: a sheet the visitor had raised stays raised. `to` is where the sheet
// goes, or null where it stays.
export function stripToggled(open:boolean,at:SheetAt,lifted:boolean):{to:SheetAt|null,lifted:boolean}{
  if(open)return at==='rest'?{to:'raised',lifted:true}:{to:null,lifted:false};
  return {to:lifted&&at==='raised'?'rest':null,lifted:false};
}

// While that row is open the sheet's heading stays whole in view. `sheetHeight` is the
// raised sheet's height, `bodyTop` how far its scrolling box starts below its top (the
// handle), `keep` how much of that box the heading needs: the row may take the rest.
export const stripRoom=(sheetHeight:number,bodyTop:number,keep:number)=>Math.max(0,sheetHeight-bodyTop-keep);
// A control in the open row is whole or it is not shown. `controls` are their tops and
// bottoms measured from the top of the row's content; `room` is the height the row may
// take. Where the row's foot would cut controls in two, the row ends at the top of the
// highest of them; half a px either way is a control's edge on the foot, not a cut.
export function wholeRows(room:number,controls:readonly {top:number,bottom:number}[]):number{
  const cut=controls.filter(c=>c.top<room-0.5&&c.bottom>room+0.5);
  return cut.length?Math.min(...cut.map(c=>c.top)):room;
}

// The open row and the heading together (the lead, 1:28 AM MT, 5 December 2026). The heading
// stays whole in view wherever the room under it holds the row's summary and one whole control.
// Where it does not, the heading gives way: the row takes all the raised sheet has under its
// handle, so the summary and one whole control show. `height` is what the row may take, ended
// above a control its foot would cut. A row with no control but its summary gains nothing from
// the heading's going, so the heading stays.
export type RowControl={top:number,bottom:number,summary?:boolean};
export function openRow(sheetHeight:number,bodyTop:number,keep:number,controls:readonly RowControl[]):{heading:boolean,height:number}{
  const kept=wholeRows(stripRoom(sheetHeight,bodyTop,keep),controls),whole=(c:RowControl)=>c.bottom<=kept+0.5;
  if(!controls.some(c=>!c.summary)||controls.some(c=>c.summary&&whole(c))&&controls.some(c=>!c.summary&&whole(c)))return {heading:true,height:kept};
  return {heading:false,height:wholeRows(stripRoom(sheetHeight,bodyTop,0),controls)};
}

// At rest nothing is cut (the lead, 1:28 AM MT, item 3). The resting sheet shows its handle,
// its heading whole and its closed last row whole. `restHeight` is the resting sheet's height,
// `bodyTop` and `keep` as above, `rowHeight` the closed row's whole height. Where that does
// not fit, the row is not shown at rest; half a px is an edge on an edge, not a cut.
export const restHolds=(restHeight:number,bodyTop:number,keep:number,rowHeight:number)=>stripRoom(restHeight,bodyTop,keep)>=rowHeight-0.5;

// The guided case (the lead, 1:28 AM MT, item 4). A step is one pointed target. The sheet
// rises before the aim for a target that does not fit whole in the resting sheet's body
// (`restRoom` is that body's height as it stands at rest); half a px is an edge on an edge.
// It does not lower between targets of the same screen. `byGuide` remembers that the guide
// raised it; a sheet the visitor raised is the visitor's and the guide takes no credit.
export function guideAimed(at:SheetAt,targetHeight:number,restRoom:number,byGuide:boolean):{to:SheetAt|null,byGuide:boolean}{
  if(at==='raised')return {to:null,byGuide};
  return targetHeight>restRoom+0.5?{to:'raised',byGuide:true}:{to:null,byGuide:false};
}
// The resting sheet's rule for a lit row (the lead, 11:45 AM MT, 5 December 2026). Where the body
// cannot show its lit row whole from 0, it stands scrolled by the least whole px that shows the row
// whole, taken on to the end of any line of text that amount would cut at the body's top edge, so
// that no line stands cut under the handle. Never further than the row's own top, and never
// further than the body can scroll. `lit` and `lines` are tops and bottoms measured from the top
// of the body's content, `room` is the height of the body that is seen, `most` how far the body can
// scroll. Half a px either way is a line's edge on the body's edge, not a cut. null: the room is
// lower than the row, so no amount shows it whole.
export type Line={top:number,bottom:number};
export function standing(lit:Line,lines:readonly Line[],room:number,most:number):number|null{
  if(lit.bottom-lit.top>room)return null;
  const least=Math.ceil(lit.bottom-room),reach=Math.floor(most),last=Math.min(Math.floor(lit.top),reach);
  if(least<=0)return 0;
  if(least>last)return Math.max(0,Math.min(least,reach));
  for(let at=least;;){
    const cut=lines.filter(l=>l.top<at-0.5&&l.bottom>at+0.5);
    if(!cut.length)return at;
    at=Math.ceil(Math.max(...cut.map(l=>l.bottom))-0.5);
    if(at>last)return last;
  }
}
// The guide left the screen or ended: the sheet lowers only if the guide raised it and the
// visitor has not moved it since (a move by the visitor clears `byGuide`).
export const guideLeft=(at:SheetAt,byGuide:boolean):SheetAt|null=>byGuide&&at==='raised'?'rest':null;
