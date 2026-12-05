/** THE CARDS' WORDS: what a page with case cards still owes them (lead, 4:32 AM MT, 5 December 2026: "The store takes each
 * watching card's word that its img has loaded or failed, and the scene waits for as many words as cards are watching; a card
 * that leaves takes its claim with it." "An img that fails counts as its card's word, and the failure is said where an
 * instrument can read it").
 *
 * The rail watches the store once for all its cards (src/app/CaseRail.tsx), so cards cannot be counted by the store's watchers.
 * Each card's img makes its own claim when it is put in (`cardImgShown`, React's ref: the function it returns takes the claim
 * away when the img leaves) and gives its word when it has loaded or failed (`cardImgAnswered`, the img's load and error). Both
 * ride on the published picture (caseAtlasPreview.ts), the one object every card is handed, so the page imports nothing more.
 * An img is kept only to tell one card's from another's; nothing is read from it, and nothing here is written on the page: the
 * scene reads `cardsOwed` and `cardsFailed` and says them on the heart's element (visitor-runtime.ts).
 *
 * The store of the picture says here, once, how to know that a card is owed the picture itself (`cardsPictureOwedBy`); where no
 * store has said so, no picture is owed. This file imports nothing. */
export type CardImgShown=(img:object|null)=>(()=>void)|void;
export type CardImgAnswered=(event:{type:string,currentTarget:object})=>void;
/** An img's word: none yet, loaded, or failed. The img's own event says which: "error" is the failure. */
const NO_WORD=null,LOADED='loaded',FAILED='failed',FAILURE_EVENT='error';
const claims=new Map<object,typeof NO_WORD|typeof LOADED|typeof FAILED>();
// The counts of the claims that stand, kept as they change, so that the scene's reads cost nothing.
let unanswered=0,failed=0,pictureOwed=()=>false;
export const cardImgShown:CardImgShown=img=>{
  if(!img)return;
  if(!claims.has(img)){claims.set(img,NO_WORD);unanswered++;}
  return()=>{
    const word=claims.get(img);if(word===undefined)return;
    claims.delete(img);if(word===NO_WORD)unanswered--;else if(word===FAILED)failed--;
  };
};
export const cardImgAnswered:CardImgAnswered=event=>{
  const img=event.currentTarget;if(claims.get(img)!==NO_WORD)return;
  unanswered--;if(event.type===FAILURE_EVENT){claims.set(img,FAILED);failed++;}else claims.set(img,LOADED);
};
export const cardsPictureOwedBy=(read:()=>boolean)=>{pictureOwed=read;};
/** A card on the page is owed something: the picture, or the word of an img that is put in and has neither loaded nor failed. */
export const cardsOwed=()=>pictureOwed()||unanswered>0;
/** How many imgs that stand on the page have failed. */
export const cardsFailed=()=>failed;
