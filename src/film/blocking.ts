/** Authored editorial intent, not evidence that these transitions exist in the product.
 * Coordinates are in the atlas rest space. Width is in heart-lengths, not an
 * accepted close-up field measurement. Null width is intentional for F-01. */
type Pose = [azimuthDeg:number,elevationDeg:number,targetX:number,targetY:number,targetZ:number,widthHearts:number|null];
export type Cue = {at:number|'last'|'stop'; target:string; action:string; substate?:string};
type Setup = {fov:number; from:Pose; to:Pose; cues:Cue[]; missing:string[]};
const c=(at:Cue['at'],target:string,action:string,substate?:string):Cue=>({at,target,action,substate});

export const blocking:Record<string,Setup>={
 'F-01':{fov:15,from:[-8,4,0,9,10,null],to:[-3,5,4,4,11,null],
   cues:[c(0,'S-1','Fat groove'),c(3,'S-1','Vessel branch'),c(6,'S-1','Wet edge')],
   missing:['approved-macro-field','final-tissue-detail']},
 'F-02':{fov:25,from:[-7,1,7,0,0,2.4],to:[0,1,0,0,0,2.8],
   cues:[c(0,'S-1','Loading line beats'),c(4,'S-1','Line becomes the site heart')],
   missing:['loading-line-morph']},
 'F-03':{fov:26,from:[0,1,0,0,0,2.8],to:[14,3,-2,2,0,2.3],
   cues:[c(0,'S-2','Scroll into scan'),c(3,'S-3','Scroll through the section'),c(5,'S-4','See the fault'),
     c(7,'S-5','See flow'),c(9,'S-6','Try the fix'),c(11,'S-7','Read the case'),c(13,'S-8','Reach handoff')],
   missing:['sampled-sticky-scroll','view-specific-tissue']},
 'F-04':{fov:28,from:[14,3,-2,2,0,2.3],to:[0,0,0,0,0,3.8],
   cues:[c(0,'S-8','Open the platform'),c(5,'IN-2','Follow the case heart into the directory')],
   missing:['site-to-card-flight','glass-card-depth']},
 'F-05':{fov:26,from:[-12,5,-12,0,0,3.8],to:[0,0,0,0,0,2.6],
   cues:[c(0,'IN-2','Select the Wren card'),c(3,'IN-2','Carry the heart to the stage'),c('last','FI-1','Land on the stage')],
   missing:['card-to-atlas-flight','stage-contact']},
 'F-06':{fov:27,from:[-8,6,0,0,0,3.2],to:[2,1,0,0,0,2.6],
   cues:[c(0,'TW-3','Fan the scans in depth'),c(6,'TW-3','Assemble the twin'),c(10,'TW-4','Lock the chosen slice')],
   missing:['serial-slice-volume','scan-to-mesh-assembly']},
 'F-07':{fov:25,from:[-16,2,0,2,0,2.7],to:[4,0,0,0,0,2.45],
   cues:[c(0,'FI-2','Turn toward the scar'),c(4,'FI-3','Reveal three channels'),c(10,'FI-4','Read tissue wave and speeds')],
   missing:['scar-and-channel-material','engine-to-atlas-wave','anchored-callouts']},
 'F-08':{fov:24,from:[4,0,0,0,0,2.45],to:[20,5,4,1,0,2.35],
   cues:[c(0,'FI-9','Bring in the glass plane'),c(6,'FI-9','Cut across the wall'),
     c(10,'FI-9','Peel the outer layer','peel'),c(14,'FI-9','Release, coast and reroute labels','peel')],
   missing:['live-cut-face','layer-peel','throw-and-label-reflow']},
 'F-09':{fov:24,from:[10,4,2,0,0,2.55],to:[5,0,0,0,0,2.4],
   cues:[c(0,'PL-1','Select the pacing site'),c(4,'PL-1','Start the fault'),c(8,'PL-1','Follow loop back to its entry')],
   missing:['engine-to-atlas-wave','paced-trace-painter']},
 'F-10':{fov:24,from:[5,0,0,0,0,2.4],to:[0,0,0,0,0,3.05],
   cues:[c(0,'PL-2','Place two lines'),c(4,'PL-2','Complete the second line'),c(8,'PL-3','Run the twin again'),
     c('stop','PL-3','Wave stops at the treatment line'),c(15,'PL-4','Read before and after')],
   missing:['drawn-line-geometry','engine-to-atlas-wave','before-after-composite']},
 'F-11':{fov:25,from:[2,0,0,2,0,2.7],to:[7,2,0,2,0,2.55],
   cues:[c(0,'PL-5','Read artery and nerve distances')],missing:['registered-nerve-and-artery-callouts']},
 'F-12':{fov:27,from:[6,1,0,0,0,2.7],to:[0,0,0,0,0,3.25],
   cues:[c(0,'HO-2','Unfold the signed plan'),c(5,'HO-3','Fold the plan and send'),c(8,'HO-3','Hold the room receipt')],
   missing:['glass-sheet-fold-and-flight']},
 'F-13':{fov:20,from:[1,1,0,0,0,2.25],to:[0,0,0,0,0,3.25],
   cues:[c(0,'S-1','Pull back from the heart alone')],missing:['clean-black-scene-and-final-tissue']},
};
