/** THE CARDS' WORDS: what a page with case cards still owes them (lead, 4:32 AM MT, 5 December 2026: "The store takes each
 * watching card's word that its img has loaded or failed, and the scene waits for as many words as cards are watching; a card
 * that leaves takes its claim with it." "An img that fails counts as its card's word, and the failure is said where an
 * instrument can read it").
 *
 * The rail watches the store once for all its cards (src/app/CaseRail.tsx), so cards cannot be counted by the store's watchers.
 * Each card's img makes its own claim when it is put in (`cardImgShown`, React's ref: the function it returns takes the claim
 * away when the img leaves) and gives its word when it has loaded or failed (`cardImgAnswered`, the img's load and error). Both
 * ride on the published picture (caseAtlasPreview.ts), the one object every card is handed, so the page imports nothing more.
 * An img is kept to tell one card's from another's. It is read once, at its claim: an img that is complete by then has answered
 * already, loaded if it has a natural width and failed if it has none, and the event that may follow changes nothing. Nothing
 * here is written on the page: the scene reads `cardsOwed` and `cardsFailed` and says them on the heart's element
 * (visitor-runtime.ts).
 *
 * FOUR THINGS HELD (lead, 4:50 AM MT, 5 December 2026), each by a test of its letter in case-atlas-words.test.ts:
 * a. `cardImgShown` and `cardImgAnswered` are this file's two constants, the same for as long as the page lives, so a later
 *    render of the rail gives React the same ref and it neither withdraws the claim nor makes it again.
 * b. An img already complete at its claim has answered at once.
 * c. When the store hands out a picture (`cardsPictureHandedOut`), every standing claim is unanswered again until its img
 *    answers for that picture.
 * d. Between the handing out and the claims' arriving, the cards are owed: where a picture has been handed out, a card watches
 *    and no img has claimed since, claims are still to come (`toCome`). This leans on the page's own rule that a rail which
 *    watches has at least one card and every card with a picture puts an img in (src/app/CaseRail.tsx lines 22, 23, 44 and
 *    15), and on React putting all the imgs of one commit in in one run of code, so that the first claim is not seen alone.
 *    KNOWN LIMIT: a watcher that is told of the picture and never puts an img in holds the mark off for as long as it watches.
 *
 * THE CLAIM TELLS (lead, 5:53 AM MT, 5 December 2026: a card that comes after the mark with nothing asked anew, the picture
 * already made: "the mark then comes down with no press and goes up when the imgs are complete: ruled so, that is the truth of
 * the mark."): a claim that is owed its img's word tells whoever listens (`whenCardClaims`), in the claim's own call, after the
 * claim counts. The scene listens, so its mark is down before the page's commit that put the img in has ended. A claim that
 * owes nothing (an img complete already, an img that has claimed before) tells nobody; a word, a leaving and the handing out of
 * a picture tell nobody: the scene learns of those at its next animation callback, as before.
 *
 * The store of the picture says here, once, how to know that a card watches and that the picture is still waited for
 * (`cardsStore`); where no store has said so, no picture is owed and no claim is to come. This file imports nothing. */
export type CardImgShown=(img:object|null)=>(()=>void)|void;
export type CardImgAnswered=(event:{type:string,currentTarget:object})=>void;
/** An img's word: none yet, loaded, or failed. The img's own event says which: "error" is the failure. */
const NO_WORD=null,LOADED='loaded',FAILED='failed',FAILURE_EVENT='error';
const claims=new Map<object,typeof NO_WORD|typeof LOADED|typeof FAILED>();
// The counts of the claims that stand, kept as they change, so that the scene's reads cost nothing.
let unanswered=0,failed=0,toCome=false,store:{watched():boolean,waiting():boolean}|null=null;
// Whoever is told of a claim that is owed its img's word.
const told=new Set<()=>void>();
/** The word an img has given by being complete already (the browser's own `complete` and `naturalWidth`), or none. */
const wordAtClaim=(img:object)=>{
  const {complete,naturalWidth}=img as {complete?:unknown,naturalWidth?:unknown};
  return complete!==true?NO_WORD:typeof naturalWidth==='number'&&naturalWidth>0?LOADED:FAILED;
};
export const cardImgShown:CardImgShown=img=>{
  if(!img)return;
  toCome=false;
  if(!claims.has(img)){
    const word=wordAtClaim(img);claims.set(img,word);
    if(word===NO_WORD){unanswered++;for(const tell of [...told])tell();}else if(word===FAILED)failed++;
  }
  return()=>{
    const word=claims.get(img);if(word===undefined)return;
    claims.delete(img);if(word===NO_WORD)unanswered--;else if(word===FAILED)failed--;
  };
};
export const cardImgAnswered:CardImgAnswered=event=>{
  const img=event.currentTarget;if(claims.get(img)!==NO_WORD)return;
  unanswered--;if(event.type===FAILURE_EVENT){claims.set(img,FAILED);failed++;}else claims.set(img,LOADED);
};
/** `tell` is called in the call of every claim that is owed its img's word, until the function this returns is called.
 * A `tell` that threw would leave the claim standing with no cleanup handed back to React, until its img answered. The scene's
 * (visitor-runtime.ts, at `whenCardClaims`) cannot throw: it reads the scene's own state, every name of it declared before the
 * listener is added, through functions that only read closed lists, and it writes data attributes on the scene's own element;
 * it is taken off in the scene's cleanup, which is one call: no claim comes in the middle of it. */
export const whenCardClaims=(tell:()=>void)=>{told.add(tell);return()=>{told.delete(tell);};};
export const cardsStore=(says:{watched():boolean,waiting():boolean})=>{store=says;};
/** The store hands out a picture: the claims that stand are unanswered for it; with none standing, claims are still to come. */
export const cardsPictureHandedOut=()=>{
  for(const img of claims.keys())claims.set(img,NO_WORD);
  unanswered=claims.size;failed=0;toCome=claims.size===0;
};
/** A card on the page is owed something: the word of an img that is put in and has neither loaded nor failed; or, while a card
 * watches, the picture, or the claims of the imgs that the page has yet to put in for the picture it was handed. */
export const cardsOwed=()=>unanswered>0||(store!==null&&store.watched()&&(store.waiting()||toCome));
/** How many imgs that stand on the page have failed. */
export const cardsFailed=()=>failed;
