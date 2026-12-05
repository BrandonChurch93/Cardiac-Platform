import {describe,expect,it,vi} from 'vitest';

/** THE CARDS' WORDS (lead, 4:32 AM MT, 5 December 2026: "The store takes each watching card's word that its img has loaded or
 * failed, and the scene waits for as many words as cards are watching; a card that leaves takes its claim with it." "An img that
 * fails counts as its card's word").
 *
 * The store of the picture (caseAtlasPreview.ts) and the words (case-atlas-words.ts) alone, with no scene and no page:
 * `cardsOwed` and `cardsFailed` are what the scene reads. An img here is any
 * object: the store keeps it only to tell one card's img from another's. */
const fresh=async()=>{vi.resetModules();const words=await import('./case-atlas-words');return {...await import('./caseAtlasPreview'),...words};};
const picture=async()=>new Blob(['picture'],{type:'image/png'});
/** A store whose picture is published, with one watcher (the rail). */
const published=async()=>{
  const store=await fresh(),unwatch=store.watchCaseAtlas(()=>{});store.installCaseAtlasSource(picture);
  await vi.waitFor(()=>expect(store.readCaseAtlas().state).toBe('ready'));
  const shown=store.readCaseAtlas();
  return {store,unwatch,claim:(img:object)=>shown.shown!(img) as ()=>void,word:(img:object,type:string)=>shown.answered!({type,currentTarget:img})};
};
describe('the cards\' words: what the store owes a card on the page',()=>{
  it('owes nothing with no card watching, and the picture while a card watches and it is not published',async()=>{
    const store=await fresh();expect(store.cardsOwed()).toBe(false);
    const unwatch=store.watchCaseAtlas(()=>{});expect(store.cardsOwed()).toBe(true);
    unwatch();expect(store.cardsOwed()).toBe(false);
    store.watchCaseAtlas(()=>{});store.unavailableCaseAtlas();expect(store.cardsOwed()).toBe(false);
  });
  it('the picture that is waited for, or that cannot be made, carries no claim to make: no img is put in',async()=>{
    const store=await fresh();expect(store.readCaseAtlas().shown).toBeUndefined();expect(store.readCaseAtlas().answered).toBeUndefined();
    store.unavailableCaseAtlas();expect(store.readCaseAtlas().shown).toBeUndefined();
  });
  it('the published picture owes each img that is put in, until that img says it has loaded or failed',async()=>{
    const p=await published();expect(p.store.cardsOwed()).toBe(false);
    const a={},b={};p.claim(a);p.claim(b);expect(p.store.cardsOwed()).toBe(true);
    p.word(a,'load');expect(p.store.cardsOwed()).toBe(true);
    p.word(b,'error');expect(p.store.cardsOwed()).toBe(false);expect(p.store.cardsFailed()).toBe(1);
  });
  it('a card that leaves takes its claim, its word and its failure with it',async()=>{
    const p=await published(),a={},b={};const leaveA=p.claim(a),leaveB=p.claim(b);
    leaveA();expect(p.store.cardsOwed()).toBe(true);
    p.word(b,'error');expect(p.store.cardsFailed()).toBe(1);
    leaveB();expect(p.store.cardsOwed()).toBe(false);expect(p.store.cardsFailed()).toBe(0);
    // Leaving twice, as a page may when it is taken down twice, takes nothing more away.
    const c={};p.claim(c);leaveA();leaveB();expect(p.store.cardsOwed()).toBe(true);
  });
  it('one img has one word: a second word, or the word of an img that made no claim, changes nothing',async()=>{
    const p=await published(),a={},b={};p.claim(a);p.claim(b);
    p.word(a,'error');p.word(a,'error');p.word(a,'load');p.word({},'load');p.word({},'error');
    expect(p.store.cardsOwed()).toBe(true);expect(p.store.cardsFailed()).toBe(1);
    // The same img put in again (the page builds it twice) is one claim still.
    p.claim(b);p.word(b,'load');expect(p.store.cardsOwed()).toBe(false);
  });
  it('React\'s ref with no element (null) makes no claim',async()=>{
    const p=await published();expect(p.store.readCaseAtlas().shown!(null)).toBeUndefined();expect(p.store.cardsOwed()).toBe(false);
  });
  it('with no store of the picture (the words alone), no picture is owed; an img\'s claim is owed all the same',async()=>{
    vi.resetModules();const words=await import('./case-atlas-words');expect(words.cardsOwed()).toBe(false);
    const img={},leave=words.cardImgShown(img) as ()=>void;expect(words.cardsOwed()).toBe(true);
    words.cardImgAnswered({type:'load',currentTarget:img});expect(words.cardsOwed()).toBe(false);leave();
  });
  it('the claim and the word ride on the one picture the store hands every card: the same functions for the life of the page',async()=>{
    const p=await published(),first=p.store.readCaseAtlas();p.unwatch();p.store.watchCaseAtlas(()=>{});
    expect(p.store.readCaseAtlas()).toBe(first);expect(typeof first.shown).toBe('function');expect(typeof first.answered).toBe('function');
  });
});
