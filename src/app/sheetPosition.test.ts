import {expect,it} from 'vitest';
import {coast,dragged,guideAimed,guideLeft,heightAt,keyed,offsetAt,other,pressed,released,sheetBox,openRow,restHolds,stripRoom,stripToggled,wholeRows} from './sheetPosition';
import {config} from './routes';
import {phoneKeys} from './phoneKeys';

it('rests at the rest share and rises to the heart\'s line, never above it, at both sizes',()=>{
  const k=phoneKeys();
  for(const size of [config.layout.sizes.phone,config.layout.sizes.tablet]){
    const box=sheetBox(size.height,k.heartTopShare,k.sheetRestTopShare);
    expect(box.raisedTop).toBeCloseTo(size.height*config.layout.phone.heartTopShare,6);
    expect(box.restTop).toBeCloseTo(size.height*config.layout.phone.sheetRestTopShare,6);
    expect(offsetAt('raised',box)).toBe(0);expect(offsetAt('rest',box)).toBe(box.travel);
    // The sheet's bottom is the screen's bottom in both positions: only its height changes.
    expect(heightAt(offsetAt('rest',box),size.height,box)).toBeCloseTo(size.height-box.restTop,6);
    expect(heightAt(offsetAt('raised',box),size.height,box)).toBeCloseTo(size.height-box.raisedTop,6);
    // No drag takes it above the heart's line or below its rest.
    for(const by of [-9999,-box.travel,-1,0,1,box.travel,9999])for(const from of [0,box.travel]){
      const at=dragged(from,by,box);expect(at).toBeGreaterThanOrEqual(0);expect(at).toBeLessThanOrEqual(box.travel);
    }
  }
  expect(()=>sheetBox(844,0.6,0.5)).toThrow();
});
it('rests one bottom safe inset higher, rises to the same line, and never rests above it',()=>{
  const k=phoneKeys();
  for(const size of [config.layout.sizes.phone,config.layout.sizes.tablet]){
    const plain=sheetBox(size.height,k.heartTopShare,k.sheetRestTopShare);
    expect(sheetBox(size.height,k.heartTopShare,k.sheetRestTopShare,0)).toEqual(plain);
    for(const inset of [config.layout.minTouchPx/2,config.layout.minTouchPx]){
      const box=sheetBox(size.height,k.heartTopShare,k.sheetRestTopShare,inset);
      expect(box.raisedTop).toBe(plain.raisedTop);
      expect(box.restTop).toBeCloseTo(plain.restTop-inset,6);expect(box.travel).toBeCloseTo(plain.travel-inset,6);
      // What it shows above the safe line at rest is what it shows with no inset.
      expect(size.height-inset-box.restTop).toBeCloseTo(size.height-plain.restTop,6);
    }
    const most=sheetBox(size.height,k.heartTopShare,k.sheetRestTopShare,size.height);
    expect(most.restTop).toBe(most.raisedTop);expect(most.travel).toBe(0);
  }
});
it('follows the hand one to one',()=>{
  const box=sheetBox(1000,0.5,0.75);
  expect(dragged(250,-100,box)).toBe(150);expect(dragged(0,40,box)).toBe(40);
});
it('settles on the position nearer to where its speed would carry it',()=>{
  const box=sheetBox(1000,0.5,0.75),half=config.motion.tokens['F-coast'].halfLifeMs;
  expect(released(100,0,half,box)).toBe('raised');expect(released(150,0,half,box)).toBe('rest');
  // A flick upward from near rest carries it up; a flick down from near the top carries it down.
  expect(coast(-1,half)).toBeCloseTo(-half/Math.LN2,6);
  expect(released(240,-1,half,box)).toBe('raised');expect(released(10,1,half,box)).toBe('rest');
});
it('tells a press from a drag by the slop',()=>{
  expect(pressed(3,11)).toBe(true);expect(pressed(-3,11)).toBe(true);expect(pressed(11,11)).toBe(false);
});
it('names a position for each key, and leaves every other key alone',()=>{
  for(const at of ['rest','raised'] as const){
    for(const k of ['ArrowUp','Home','PageUp'])expect(keyed(k,at)).toBe('raised');
    for(const k of ['ArrowDown','End','PageDown','Escape'])expect(keyed(k,at)).toBe('rest');
    for(const k of ['Enter',' ','Tab','a','ArrowLeft'])expect(keyed(k,at)).toBeNull();
  }
  expect(other('rest')).toBe('raised');expect(other('raised')).toBe('rest');
});
// The lead's ruling of 11:49 PM MT, 4 December 2026: opening the sheet's last row (the
// handoff's working copy on a phone) raises the sheet, and closing it lets the sheet
// return to rest unless the visitor had raised it before.
it('raises the sheet when its last row is opened at rest, and remembers that it did',()=>{
  expect(stripToggled(true,'rest',false)).toEqual({to:'raised',lifted:true});
});
it('returns to rest when that row is closed, only if opening it raised the sheet',()=>{
  expect(stripToggled(false,'raised',true)).toEqual({to:'rest',lifted:false});
  // The visitor had raised the sheet before opening the row: it stays raised, open and closed.
  expect(stripToggled(true,'raised',false)).toEqual({to:null,lifted:false});
  expect(stripToggled(false,'raised',false)).toEqual({to:null,lifted:false});
  // Closed while the sheet is at rest already (the visitor lowered it): nothing moves.
  expect(stripToggled(false,'rest',true)).toEqual({to:null,lifted:false});
  expect(stripToggled(false,'rest',false)).toEqual({to:null,lifted:false});
});

// The open last row and the sheet's heading (the lead, 1:06 AM MT, 5 December 2026): the row
// takes what the raised sheet has left below the heading, and where its foot would cut a
// control in two it ends above that control. The figures here are made up for the sums.
it('gives the open row what the raised sheet has left under its own top and its heading',()=>{
  expect(stripRoom(300,45,40)).toBe(215);
  // Never less than nothing.
  expect(stripRoom(60,45,40)).toBe(0);
});
it('ends the open row above the first control its foot would cut, and leaves it alone where none is cut',()=>{
  const controls=[{top:2,bottom:46},{top:110,bottom:154},{top:180,bottom:224},{top:280,bottom:324}];
  // The foot at 215 would cut the control from 180 to 224: the row ends at 180.
  expect(wholeRows(215,controls)).toBe(180);
  // The foot at 260 stands between two controls: nothing is cut.
  expect(wholeRows(260,controls)).toBe(260);
  // A control that ends exactly on the foot is whole.
  expect(wholeRows(224,controls)).toBe(224);
  // Two controls side by side are both cut: the row ends above the higher of the two tops.
  expect(wholeRows(200,[{top:182,bottom:226},{top:180,bottom:224}])).toBe(180);
});

// The lead's ruling of 1:28 AM MT, 5 December 2026: the heading stays whole in view wherever
// the room under it holds the row's summary and one whole control; where it does not, the
// heading gives way and the summary and one whole control show. Made-up figures again.
it('keeps the heading where the room under it holds the summary and one whole control',()=>{
  const controls=[{top:2,bottom:46,summary:true},{top:110,bottom:154},{top:180,bottom:224}];
  // 300 high, 45 of handle, 40 of heading: 215 left, cut back to 180; the control to 154 is whole.
  expect(openRow(300,45,40,controls)).toEqual({heading:true,height:180});
  // The control ends exactly on the foot: whole, the heading stays.
  expect(openRow(239,45,40,controls)).toEqual({heading:true,height:154});
});
it('lets the heading give way where the room under it would show the summary alone',()=>{
  const controls=[{top:2,bottom:46,summary:true},{top:110,bottom:154},{top:180,bottom:224}];
  // 214 high: 129 under the heading, cut back to 110, the summary alone. Without the heading 169: one control whole.
  expect(openRow(214,45,40,controls)).toEqual({heading:false,height:169});
  // Without the heading the foot would cut the next control: the row ends above it.
  expect(openRow(245,45,60,controls)).toEqual({heading:false,height:180});
});
it('keeps the heading where the row holds no control but its summary, and gives way to no purpose nowhere',()=>{
  expect(openRow(214,45,40,[{top:2,bottom:46,summary:true}])).toEqual({heading:true,height:129});
  // Too short even without the heading: the heading gives way all the same, and the caller can tell (no control whole).
  const got=openRow(150,45,40,[{top:2,bottom:46,summary:true},{top:110,bottom:154}]);
  expect(got).toEqual({heading:false,height:105});
});

// The lead's ruling of 1:28 AM MT, 5 December 2026, item 3: at rest nothing is cut. Where the
// resting sheet cannot hold its closed last row whole under its handle and its heading, the
// row is not shown at rest. Made-up figures, and the two measured ones that began it.
it('shows the closed last row at rest only where the resting sheet holds it whole under the heading',()=>{
  // 140 high at rest, 45 of handle, 40 of heading: 55 left for a row of 46.
  expect(restHolds(140,45,40,46)).toBe(true);
  // 131 high: exactly 46 left. Whole.
  expect(restHolds(131,45,40,46)).toBe(true);
  // 120 high: 35 left. The row is not shown at rest.
  expect(restHolds(120,45,40,46)).toBe(false);
  // MEASURED on HO-3 in the guided case: 390x844 holds it, 375x667 does not.
  expect(restHolds(137.8,45,42.63,46)).toBe(true);
  expect(restHolds(93.41,45,39.42,46)).toBe(false);
});

// The guided case on a phone (the lead, 1:28 AM MT, 5 December 2026, item 4). A step is one
// pointed target. The sheet rises before the aim for a target that does not fit whole in the
// resting sheet's body; it does not lower between targets of the same screen; it lowers when
// the guide leaves that screen or ends, unless the visitor moved it meanwhile.
it('rises before the guide\'s aim for a target the resting sheet\'s body cannot hold whole, and remembers that the guide did it',()=>{
  expect(guideAimed('rest',300,167,false)).toEqual({to:'raised',byGuide:true});
  // Half a px is an edge on an edge, not a cut.
  expect(guideAimed('rest',167.4,167,false)).toEqual({to:null,byGuide:false});
  expect(guideAimed('rest',167.6,167,false)).toEqual({to:'raised',byGuide:true});
});
it('stays at rest for a target that fits whole in the resting sheet\'s body',()=>{
  expect(guideAimed('rest',44,167,false)).toEqual({to:null,byGuide:false});
  expect(guideAimed('rest',167,167,false)).toEqual({to:null,byGuide:false});
});
it('does not lower between targets of the same screen, and keeps who raised it',()=>{
  // Raised by the guide for a tall target; the next target is small: the sheet stays.
  expect(guideAimed('raised',44,167,true)).toEqual({to:null,byGuide:true});
  expect(guideAimed('raised',300,167,true)).toEqual({to:null,byGuide:true});
  // Raised by the visitor: the guide moves nothing and takes no credit.
  expect(guideAimed('raised',44,167,false)).toEqual({to:null,byGuide:false});
  expect(guideAimed('raised',300,167,false)).toEqual({to:null,byGuide:false});
});
it('lowers when the guide leaves or ends only if the guide raised it and the visitor has not moved it since',()=>{
  expect(guideLeft('raised',true)).toBe('rest');
  expect(guideLeft('raised',false)).toBeNull();
  expect(guideLeft('rest',true)).toBeNull();
  expect(guideLeft('rest',false)).toBeNull();
});
