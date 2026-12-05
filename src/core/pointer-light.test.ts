import {describe,expect,it} from 'vitest';
import config from '../../config/showcase.json';
import {GLASS_ROLES,carriesLight,cubicBezier,dwell,fadeLevel,fadeTo,isGlass,nearestGlass,noDwell,noFade,type PanelMark} from './pointer-light';
import {pointerLightRun,settingsFrom,type GlassLight,type LivePanel} from './pointer-light-run';

const panel=(role:string,box:[number,number,number,number],opened=0,id:string|null=null):PanelMark=>({id,role,opened,box});

describe('which glass edge the pointer lights',()=>{
  it('counts as glass the four panel roles, and nothing else that is marked',()=>{
    expect(GLASS_ROLES).toEqual(['main','supporting','sheet','popover']);
    for(const role of ['chrome','chip','card','notice',''])expect(isGlass(panel(role,[0,0,10,10]))).toBe(false);
    expect(isGlass(panel('main',[0,0,0,10]))).toBe(false);expect(isGlass(panel('main',[0,0,NaN,10]))).toBe(false);
  });
  it('over glass lights the nearest of the panel\'s four edges, at the point nearest the pointer',()=>{
    const panels=[panel('main',[100,100,400,500])];
    expect(nearestGlass([110,300],panels,0)).toMatchObject({index:0,inside:true,edge:'left',at:[100,300],distance:10,strength:1});
    expect(nearestGlass([390,300],panels,0)).toMatchObject({edge:'right',at:[400,300]});
    expect(nearestGlass([250,104],panels,0)).toMatchObject({edge:'top',at:[250,100]});
    expect(nearestGlass([250,497],panels,0)).toMatchObject({edge:'bottom',at:[250,500]});
  });
  it('off glass lights nothing when there is no reach, which is how the scene runs it',()=>{
    const panels=[panel('main',[100,100,400,500])];
    expect(nearestGlass([99,300],panels,0)).toBeNull();expect(nearestGlass([50,50],panels,0)).toBeNull();
    expect(nearestGlass([NaN,50],panels,0)).toBeNull();expect(nearestGlass([110,300],[],0)).toBeNull();
  });
  it('with a reach, off glass lights the nearest panel within it, fainter with distance',()=>{
    const panels=[panel('main',[100,100,400,500]),panel('supporting',[500,100,700,500])];
    expect(nearestGlass([420,300],panels,40)).toMatchObject({index:0,inside:false,edge:'right',at:[400,300],strength:.5});
    expect(nearestGlass([470,300],panels,40)).toMatchObject({index:1,edge:'left',at:[500,300]});
    expect(nearestGlass([450,300],panels,40)).toBeNull();
  });
  it('where panels overlap, lights the one opened last; a chip or the top line under the pointer is not glass',()=>{
    const panels=[panel('main',[0,0,400,400],1),panel('popover',[300,300,600,600],3),panel('supporting',[250,250,500,500],2),panel('chrome',[0,0,1000,50])];
    expect(nearestGlass([350,350],panels,0)).toMatchObject({index:1,edge:'left'});
    expect(nearestGlass([500,20],panels,0)).toBeNull();
  });
});

describe('dwell and fades',()=>{
  it('dims the others only once the pointer has rested in one panel for the dwell time, and stops when it leaves',()=>{
    let d=dwell(noDwell<string>(),'a',1000,120);expect(d.dim).toBe(false);
    d=dwell(d,'a',1119,120);expect(d.dim).toBe(false);
    d=dwell(d,'a',1120,120);expect(d.dim).toBe(true);
    d=dwell(d,'b',1130,120);expect(d).toEqual({holder:'b',since:1130,dim:false});
    d=dwell(d,'b',1250,120);expect(d.dim).toBe(true);
    d=dwell(d,null,1260,120);expect(d).toEqual({holder:null,since:1260,dim:false});
  });
  it('comes in one time and goes in another, from wherever the level is',()=>{
    let f=fadeTo(noFade(),1,1000,120,200);
    expect(fadeLevel(f,1000)).toBe(0);expect(fadeLevel(f,1060)).toBeCloseTo(.5,12);expect(fadeLevel(f,1120)).toBe(1);
    f=fadeTo(f,0,1060,120,200);
    expect(f).toEqual({from:.5,to:0,start:1060,ms:200});expect(fadeLevel(f,1160)).toBeCloseTo(.25,12);expect(fadeLevel(f,1260)).toBe(0);
    expect(fadeTo(f,0,1100,120,200)).toBe(f);
  });
  it('has the timing curve of CSS: E-out starts fast and ends slow, and ends exactly',()=>{
    const ease=cubicBezier(.05,.7,.1,1);
    expect(ease(0)).toBe(0);expect(ease(1)).toBe(1);expect(ease(.25)).toBeGreaterThan(.7);expect(ease(.5)).toBeGreaterThan(ease(.25));
    const line=cubicBezier(0,0,1,1);for(const t of [.1,.5,.9])expect(line(t)).toBeCloseTo(t,6);
  });
  it('is carried by a mouse and a pen, not by a finger',()=>{
    expect(carriesLight('mouse')).toBe(true);expect(carriesLight('pen')).toBe(true);expect(carriesLight('touch')).toBe(false);expect(carriesLight('')).toBe(false);
  });
});

describe('the pointer\'s light, run',()=>{
  it('takes every time and amount from rows 3 and 9 of motion.interactions',()=>{
    const s=settingsFrom(config.motion,0);
    expect({...s,ease:undefined}).toEqual({reachPx:0,othersDim:.2,dwellMs:120,dimInMs:320,dimOutMs:240,inMs:120,outMs:200,ease:undefined});
    expect(config.motion.interactions.find(r=>r.n===3)!.name).toBe('Panel turns to pointer');
    expect(config.motion.interactions.find(r=>r.n===9)!.name).toBe('Heart hover');
    expect(config.layout.limits.find(l=>l.id==='light')!.keys).toEqual(['motion.interactions[3].values.othersDim']);
    expect(s.ease(.25)).toBeGreaterThan(.7);
  });
  function stage(){
    const panels:LivePanel<string>[]=[
      {element:'left',...panel('supporting',[0,100,300,700],1)},{element:'right',...panel('main',[900,100,1200,700],2)},
      {element:'top line',...panel('chrome',[0,0,1200,50])},{element:'notice',...panel('notice',[400,60,500,90])}];
    const seen={tissue:[] as [number,readonly number[]|null][],glass:[] as (GlassLight<string>|null)[],dim:[] as [string,number][],reads:0,rays:0};
    let surface:readonly [number,number,number]|null=[1,2,3];
    const run=pointerLightRun<string>({...settingsFrom(config.motion,0),ease:t=>t},{
      panels:()=>{seen.reads++;return panels;},tissue:()=>{seen.rays++;return surface?[surface[0],surface[1],surface[2]]:null;},
      lightTissue:(level,point)=>seen.tissue.push([level,point]),lightGlass:light=>seen.glass.push(light),dimPanel:(element,amount)=>seen.dim.push([element,amount])});
    return {run,seen,miss:()=>{surface=null;}};
  }
  it('does nothing, reads nothing and asks for no picture while there is no pointer',()=>{
    const {run,seen}=stage();
    for(let t=0;t<500;t+=16)expect(run.frame(t)).toBe(false);
    expect(seen).toEqual({tissue:[],glass:[],dim:[],reads:0,rays:0});
  });
  it('says where the pointer is for the ring: on the bare canvas only when told so, never on glass, and nothing once it has left',()=>{
    const {run,miss}=stage();
    expect(run.where()).toEqual({at:null,bare:false,hit:null});
    // Over the heart, on an element of the page: lit as built, not bare.
    run.move(600,400,'mouse',true);run.frame(1000);
    expect(run.where()).toEqual({at:[600,400],bare:false,hit:[1,2,3]});
    // On the canvas itself. The place is the same array until the pointer moves again.
    run.move(601,400,'mouse',true,true);run.frame(1016);
    const there=run.where();expect(there).toEqual({at:[601,400],bare:true,hit:[1,2,3]});
    run.frame(1032);expect(run.where().at).toBe(there.at);
    run.move(601,400,'mouse',true,true);run.frame(1048);expect(run.where().at).not.toBe(there.at);
    // Bare canvas beside the heart.
    miss();run.move(620,400,'pen',true,true);run.frame(1064);expect(run.where()).toEqual({at:[620,400],bare:true,hit:null});
    // Bare is never said of a pointer that is not over the canvas, nor of one inside a glass panel.
    run.move(620,400,'mouse',false,true);run.frame(1080);expect(run.where().bare).toBe(false);
    run.move(100,400,'mouse',true,true);run.frame(1096);expect(run.where().bare).toBe(false);
    // A finger, or the pointer gone: nothing.
    run.move(620,400,'mouse',true,true);run.frame(1112);run.move(620,400,'touch',true,true);run.frame(1128);
    expect(run.where()).toEqual({at:null,bare:false,hit:null});
  });
  it('over tissue: comes in ms.in, follows the surface, goes in ms.out when the pointer leaves, then asks for nothing more',()=>{
    const {run,seen}=stage();
    run.move(600,400,'mouse',true);
    // The callback that finds the point: the light is still at nothing, so there is no new picture to ask for.
    expect(run.frame(1000)).toBe(false);expect(seen.tissue).toEqual([]);
    expect(run.frame(1060)).toBe(true);expect(seen.tissue.at(-1)![0]).toBeCloseTo(.5,12);
    expect(run.frame(1120)).toBe(true);expect(seen.tissue.at(-1)![0]).toBe(1);
    expect(run.frame(1136)).toBe(false);
    expect(run.read()).toMatchObject({active:true,onTissue:true,nearestPanel:null,othersDim:0});
    run.leave();
    expect(run.frame(1200)).toBe(false);expect(run.frame(1300)).toBe(true);expect(seen.tissue.at(-1)![0]).toBeCloseTo(.5,12);
    expect(run.frame(1400)).toBe(true);expect(seen.tissue.at(-1)).toEqual([0,null]);
    expect(run.frame(1416)).toBe(false);expect(seen.glass).toEqual([]);expect(seen.dim).toEqual([]);
  });
  it('a pointer that is on the canvas but misses the heart lights no tissue',()=>{
    const {run,seen,miss}=stage();miss();
    run.move(600,400,'mouse',true);
    expect(run.frame(1000)).toBe(false);expect(run.frame(1200)).toBe(false);expect(seen.tissue).toEqual([]);expect(seen.rays).toBe(1);
  });
  it('looks for the point again when the heart turns under a still pointer, without reading the page',()=>{
    const {run,seen}=stage();
    run.move(600,400,'mouse',true);run.frame(1000);run.frame(1200);
    const reads=seen.reads,rays=seen.rays;
    run.sceneMoved();expect(run.frame(1216)).toBe(true);
    expect(seen.reads).toBe(reads);expect(seen.rays).toBe(rays+1);
  });
  it('over glass: lights that panel\'s nearest edge and no tissue; the others dim after the dwell, in ms.turn, to othersDim',()=>{
    const {run,seen}=stage();
    run.move(10,400,'mouse',false);
    expect(run.frame(1000)).toBe(false);
    expect(seen.glass.at(-1)).toMatchObject({element:'left',edge:'left',x:0,strength:0});expect(seen.glass.at(-1)!.y).toBeCloseTo(.5,12);
    run.frame(1120);expect(seen.glass.at(-1)).toMatchObject({element:'left',strength:1});
    expect(seen.dim).toEqual([]);expect(seen.tissue).toEqual([]);expect(seen.rays).toBe(0);
    // The dwell is over at 1120; the dim comes in 320 ms from the first callback that sees it.
    run.frame(1280);expect(seen.dim.at(-1)![0]).toBe('right');expect(seen.dim.at(-1)![1]).toBeCloseTo(.1,12);
    run.frame(1440);expect(seen.dim.at(-1)).toEqual(['right',.2]);
    expect(run.read()).toMatchObject({nearestPanel:null,nearestPanelBox:[0,100,300,700],othersDim:.2});
    // Never the top line, never a notice.
    expect(new Set(seen.dim.map(([element])=>element))).toEqual(new Set(['right']));
  });
  it('gives the brightness back in ms.back when the pointer leaves the panel, and takes the edge light away in ms.out',()=>{
    const {run,seen}=stage();
    run.move(10,400,'mouse',false);run.frame(1000);run.frame(1120);run.frame(1440);
    run.move(600,400,'mouse',false);run.frame(2000);
    run.frame(2100);expect(seen.glass.at(-1)).toMatchObject({element:'left',strength:.5});
    run.frame(2120);expect(seen.dim.at(-1)![1]).toBeCloseTo(.1,12);
    run.frame(2200);expect(seen.glass.at(-1)).toBeNull();
    run.frame(2240);expect(seen.dim.at(-1)).toEqual(['right',0]);
    expect(run.frame(2260)).toBe(false);
    const calls=seen.glass.length+seen.dim.length;run.frame(2300);expect(seen.glass.length+seen.dim.length).toBe(calls);
  });
  it('from one panel straight to the other: the first comes back in its own time while the second waits out the dwell, with no jump',()=>{
    const {run,seen}=stage();
    run.move(10,400,'mouse',false);run.frame(1000);run.frame(1120);run.frame(1440);
    run.move(1190,400,'mouse',false);run.frame(2000);
    expect(seen.glass.at(-1)).toMatchObject({element:'right',edge:'right'});
    run.frame(2120);
    // 'right' was dimmed by .2 and has had 120 of its 240 ms back; 'left' starts from 0 only now that the dwell is over.
    expect(seen.dim.at(-1)![0]).toBe('right');expect(seen.dim.at(-1)![1]).toBeCloseTo(.1,12);
    run.frame(2280);
    const last=new Map(seen.dim);
    expect(last.get('right')).toBe(0);expect(last.get('left')).toBeCloseTo(.1,12);
    // No amount ever moved by more than its own fade allows between two callbacks.
    for(const name of ['left','right']){const amounts=seen.dim.filter(([element])=>element===name).map(([,amount])=>amount);
      for(let i=1;i<amounts.length;i++)expect(Math.abs(amounts[i]!-amounts[i-1]!)).toBeLessThanOrEqual(.2+1e-12);}
  });
  it('reads the page again at each callback while a panel holds the pointer, and not while none does',()=>{
    const {run,seen}=stage();
    run.move(10,400,'mouse',false);run.frame(1000);
    const held=seen.reads;run.frame(1016);run.frame(1032);expect(seen.reads).toBe(held+2);
    run.move(600,400,'mouse',true);run.frame(1048);
    const free=seen.reads;run.frame(1064);run.frame(1080);expect(seen.reads).toBe(free);
  });
  it('a pointer over the top line, a chip or a notice lights no edge and dims nothing',()=>{
    const {run,seen}=stage();
    run.move(600,20,'mouse',false);run.frame(1000);run.frame(1500);
    run.move(450,75,'mouse',false);run.frame(1600);run.frame(2100);
    expect(seen.glass).toEqual([]);expect(seen.dim).toEqual([]);expect(seen.tissue).toEqual([]);
  });
  it('a finger carries no light, and puts out the light a mouse left',()=>{
    const {run,seen}=stage();
    run.move(600,400,'touch',true);expect(run.frame(1000)).toBe(false);expect(seen.reads).toBe(0);
    run.move(600,400,'mouse',true);run.frame(1100);run.frame(1300);expect(seen.tissue.at(-1)![0]).toBe(1);
    run.move(600,400,'touch',true);run.frame(1400);run.frame(1600);expect(seen.tissue.at(-1)).toEqual([0,null]);
  });
  it('writes nothing twice, and dispose puts everything out at once',()=>{
    const {run,seen}=stage();
    run.move(10,400,'mouse',false);run.frame(1000);run.frame(1120);run.frame(1440);
    const calls=seen.glass.length+seen.dim.length;
    for(let t=1456;t<2000;t+=16)run.frame(t);
    expect(seen.glass.length+seen.dim.length).toBe(calls);
    run.dispose();
    expect(seen.glass.at(-1)).toBeNull();expect(seen.dim.at(-1)).toEqual(['right',0]);
    expect(run.frame(3000)).toBe(false);
  });
});
