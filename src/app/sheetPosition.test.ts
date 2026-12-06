import {expect,it} from 'vitest';
import {coast,dragged,guideAimed,guideLeft,heightAt,keyed,offsetAt,other,plainFoot,pressed,raisedRoom,released,sheetBox,standing,openRow,restHolds,stripRoom,stripToggled,wholeRows} from './sheetPosition';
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
it('stands the body scrolled by the least that shows the lit row whole, taken up to a line\'s edge',()=>{
  // Boxes measured from the top of the body's content: a heading of three lines, then rows 30 px apart, each one 18 px line.
  const lines=[{top:0,bottom:14},{top:16,bottom:42},{top:46,bottom:62},{top:80,bottom:98},{top:110,bottom:128},{top:140,bottom:158},{top:170,bottom:188}];
  const lit={top:104,bottom:134};
  // The room holds the row where it stands: the body stays at 0.
  expect(standing(lit,lines,134,400)).toBe(0);
  expect(standing(lit,lines,200,400)).toBe(0);
  // Short by 0.4 px: one whole px shows the row, and no line is cut at 1 (the one line here starts at 4).
  expect(standing(lit,[{top:4,bottom:14}],133.6,400)).toBe(1);
  // Short by 24: at 24 the second heading line (16 to 42) would stand cut, so the body goes on to that line's end.
  expect(standing(lit,lines,110,400)).toBe(42);
  // Short by 44: 44 is between two lines, nothing is cut, the least stands.
  expect(standing(lit,lines,90,400)).toBe(44);
  // Short by 50: the third line (46 to 62) would be cut; its end is 62.
  expect(standing(lit,lines,84,400)).toBe(62);
  // Two lines side by side cut at once: the body clears the longer.
  expect(standing(lit,[{top:40,bottom:58},{top:44,bottom:70}],84,400)).toBe(70);
  // Half a px of a line over the edge is that line's edge, not a cut.
  expect(standing(lit,[{top:40,bottom:50.4}],84,400)).toBe(50);
  // A line the least would cut and that ends below the lit row's top (it stands beside the row): the row goes to the body's top, no further.
  expect(standing(lit,[{top:90,bottom:120}],40,400)).toBe(104);
  // The row is never cut for a line's sake: the amount is never more than the row's top.
  for(const room of [31,40,60,84,90,110,133])expect(standing(lit,lines,room,400)).toBeLessThanOrEqual(104);
  for(const room of [31,40,60,84,90,110,133])expect(standing(lit,lines,room,400)).toBeGreaterThanOrEqual(134-room);
  // The body cannot scroll that far: it goes as far as it can.
  expect(standing(lit,lines,90,30)).toBe(30);
  // A room the row does not fit in: no amount shows it whole, and the caller is told so.
  expect(standing(lit,lines,29,400)).toBeNull();
  expect(standing(lit,lines,30,400)).toBe(104);
});
it('reads the room a figure has in the body with the sheet raised, down to the safe line or the body\'s foot',()=>{
  const k=phoneKeys();
  for(const size of [config.layout.sizes.phone,config.layout.sizes.tablet])for(const inset of [0,34]){
    const box=sheetBox(size.height,k.heartTopShare,k.sheetRestTopShare,inset),above=87.63,line=size.height-inset;
    // Plain: the body's foot is the window's bottom, and the body is seen down to the safe line.
    expect(raisedRoom(box.raisedTop,above,size.height,line)).toBeCloseTo(line-box.raisedTop-above,6);
    // Where the body's foot stands above the safe line (a last row under it): the body is seen down to its own foot.
    expect(raisedRoom(box.raisedTop,above,size.height-108,line)).toBeCloseTo(size.height-108-box.raisedTop-above,6);
    // It is asked nothing of where the sheet stands now: the answer is the raised body's, at rest too.
    expect(raisedRoom.length).toBe(4);
  }
  // As measured in the browser at 390x844 with an inset of 34 px: the raised sheet's top at 464.2, the handle and
  // the heading 87.63 px above the body, the body seen from 551.83 to 810.
  expect(raisedRoom(464.2,87.63,844,810)).toBeCloseTo(258.17,2);
  // A sheet with no room under its heading has none; never less.
  expect(raisedRoom(500,100,520,560)).toBe(0);
});
// The lead, 8:34 PM MT, 5 December 2026: THE GUIDE'S BAR TAKES ROOM FROM THE SHEET'S WINDOW AND NEVER FROM
// WHAT THE SHEET HOLDS. The figure's room is summed from the body's foot where it stands with nothing under the sheet.
it('reads the body\'s foot where it stands with nothing under the sheet, so a guide bar changes no figure\'s room',()=>{
  const k=phoneKeys();
  for(const size of [config.layout.sizes.phone,config.layout.sizes.tablet])for(const inset of [0,34]){
    const screen=size.height,box=sheetBox(screen,k.heartTopShare,k.sheetRestTopShare,inset),above=87.63,line=screen-inset;
    // Plain: the sheet stands on the window's foot, and the body's foot is as it is read; a row under the body stays under it.
    expect(plainFoot(screen,screen,screen)).toBe(screen);
    expect(plainFoot(screen-60,screen,screen)).toBe(screen-60);
    // Under the guide: the bar, and the safe inset under it, lift the sheet's foot and the body's with it by as much.
    for(const bar of [74,74+inset,200]){
      expect(plainFoot(screen-bar,screen-bar,screen)).toBe(screen);
      expect(plainFoot(screen-bar-60,screen-bar,screen)).toBe(screen-60);
      expect(raisedRoom(box.raisedTop,above,plainFoot(screen-bar,screen-bar,screen),line)).toBeCloseTo(raisedRoom(box.raisedTop,above,screen,line),6);
    }
    // A sheet whose foot reads under the window's is not given less than was read.
    expect(plainFoot(screen-60,screen+10,screen)).toBe(screen-60);
  }
  // As measured in the browser at 390x844 with an inset of 34 px under the guide: the sheet's and the body's foot at 736.
  expect(raisedRoom(464.2,87.63,plainFoot(736,736,844),810)).toBeCloseTo(258.17,2);
});
