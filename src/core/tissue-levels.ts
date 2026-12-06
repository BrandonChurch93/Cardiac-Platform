import config from '../../config/showcase.json';
import {cubicBezier} from './heart-turn';
import {CHANNELS} from './tissue-fields';

/** How strongly each layer in the tissue shows, now.
 *
 * kit/02-SUBJECT.md line 32: "Each comes and goes in the tissue." Line 33: "The chosen channel brightens; the others dim.
 * Nothing blinks."
 *
 * WHAT IS ASKED comes from three places and nowhere else:
 * - the state the screen asks. A layer shows in the states its list names in config (heart.layers.scar.states,
 *   heart.layers.channels.states); the wave state on FI-4 and S-4 also defaults to the labelled channel when none is picked;
 * - the layer's own switch (the names the controls send, src/core/beat-controls.ts). A layer switched off does not show;
 * - the channel picked in the list ("1", "2", "3", or "" for none). With none picked every channel is at
 *   look.layers.channels.level.unpicked, except on the two Wave views whose label already points to Channel 1.
 *   A picked or labelled channel is at .chosen and the rest at .others.
 *
 * HOW IT GETS THERE. A layer that comes or goes takes row 23's ms.surface on its token (lead, 12:58 AM, for a change of state
 * and for a switch alike). A channel that only brightens or dims takes motion.layers.ms.choose on motion.layers.tokens.choose.
 * Every move starts from what is shown at that moment, so an interrupted move never jumps and nothing blinks. With reduced
 * motion every move is a fade of motion.reduced.fadeMs, even over time. On a held page (`at once`) the ask is what is shown.
 *
 * This module keeps no clock and draws nothing: the caller gives the time and reads the levels. */
type Token={type:string;values?:number[]};
const tokens=config.motion.tokens as unknown as Record<string,Token>;
const row=config.motion.interactions.find(r=>r.n===23) as unknown as {ms:{surface:number};tokens:{change:string}};
const curve=(name:string)=>{const t=tokens[name];return t.type==='cubic-bezier'?cubicBezier(t.values!):(part:number)=>Math.min(1,Math.max(0,part));};
/** The numbers of the layers' coming, going and choosing, each read from config. */
export const LAYER_MOTION={
  comeMs:row.ms.surface,come:curve(row.tokens.change),
  chooseMs:config.motion.layers.ms.choose,choose:curve(config.motion.layers.tokens.choose),
  reducedMs:config.motion.reduced.fadeMs,
};
/** The states in which each layer shows, and how lit a channel is, each read from config. */
export const LAYER_RULES={
  scarStates:config.heart.layers.scar.states as readonly string[],channelStates:config.heart.layers.channels.states as readonly string[],
  level:config.look.layers.channels.level as {unpicked:number;chosen:number;others:number},
};
/** The layers this module answers for, by the names their switches send, in the kit's order (kit/02-SUBJECT.md line 32). */
export const SWITCH={scar:'Scar',channels:'Channels'} as const;

/** The strength of each layer: the scar, and the three channels by their number. 0 is not shown; the scar is whole at 1. */
export type Levels={scar:number;channels:[number,number,number]};
export type Ask={
  /** The Wave label names Channel 1 on FI-4 and S-4; it sets a default, not a visitor pick. */
  screen?:string;section?:string;
  /** The state the screen asks (the heart element's data-heart-state). */
  state:string;
  /** The switches that are off, by the names the controls send. */
  off:readonly string[];
  /** The channel picked in the list: "1", "2", "3", or "" for none. Anything else is none. */
  channel:string;
};
/** What an ask comes to when every move is done. */
export function wanted(ask:Ask,rules:typeof LAYER_RULES=LAYER_RULES):Levels{
  const scar=rules.scarStates.includes(ask.state)&&!ask.off.includes(SWITCH.scar)?1:0;
  const shown=rules.channelStates.includes(ask.state)&&!ask.off.includes(SWITCH.channels);
  const label=ask.state==='wave'&&(ask.section?ask.section==='S-4':ask.screen==='FI-4')?'1':'';
  const channel=ask.channel||label;
  const picked=/^[1-9]\d*$/.test(channel)&&Number(channel)<=CHANNELS?Number(channel):0;
  const channels=[0,0,0].map((_,k)=>!shown?0:picked===0?rules.level.unpicked:picked===k+1?rules.level.chosen:rules.level.others) as [number,number,number];
  return {scar,channels};
}
/** The layers whose strength is above 0, lower case, in the kit's order, one space between; empty when none. */
export const shownNames=(levels:Levels)=>[levels.scar>0?SWITCH.scar:'',levels.channels.some(c=>c>0)?SWITCH.channels:''].filter(Boolean).join(' ').toLowerCase();

type Move={from:number;to:number;startMs:number;ms:number;ease:(part:number)=>number};
export type How='moving'|'reduced'|'at once';
/** The levels over time. `ask` sets where they are going; `at` reads where they are. */
export function makeLevels(motion:typeof LAYER_MOTION=LAYER_MOTION,rules:typeof LAYER_RULES=LAYER_RULES){
  const moves:Move[]=Array.from({length:1+CHANNELS},()=>({from:0,to:0,startMs:0,ms:0,ease:motion.come}));
  const value=(m:Move,nowMs:number)=>m.ms<=0||nowMs>=m.startMs+m.ms?m.to:nowMs<=m.startMs?m.from:m.from+(m.to-m.from)*m.ease((nowMs-m.startMs)/m.ms);
  const linear=(part:number)=>part;
  return {
    /** Sets what is wanted from `nowMs` on. True when anything is now on its way or has changed. */
    ask(ask:Ask,nowMs:number,how:How):boolean{
      const want=wanted(ask,rules),to=[want.scar,...want.channels];let changed=false;
      moves.forEach((m,i)=>{
        if(how==='at once'){if(m.to!==to[i]||value(m,nowMs)!==to[i])changed=true;moves[i]={...m,from:to[i],to:to[i],ms:0,startMs:nowMs};return;}
        if(m.to===to[i])return;
        const from=value(m,nowMs),coming=from===0||to[i]===0;changed=true;
        moves[i]=how==='reduced'?{from,to:to[i],startMs:nowMs,ms:motion.reducedMs,ease:linear}
          :{from,to:to[i],startMs:nowMs,ms:coming?motion.comeMs:motion.chooseMs,ease:coming?motion.come:motion.choose};
      });
      return changed;
    },
    /** The levels at a time. */
    at(nowMs:number):Levels{const v=moves.map(m=>value(m,nowMs));return {scar:v[0],channels:[v[1],v[2],v[3]]};},
    /** True while any level is still on its way at a time. */
    moving(nowMs:number):boolean{return moves.some(m=>m.ms>0&&nowMs<m.startMs+m.ms&&m.from!==m.to);},
  };
}
