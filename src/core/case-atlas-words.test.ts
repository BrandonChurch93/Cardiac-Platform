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
    const p=await published();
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
    p.word(b,'load');expect(p.store.cardsOwed()).toBe(false);
  });
  /** The lead's four (4:50 AM MT, 5 December 2026), a to d. */
  it('a. the claim and the word keep one identity while the store lives: a later render of the rail neither withdraws a claim nor makes it again',async()=>{
    const p=await published(),first=p.store.readCaseAtlas(),{shown,answered}=first;
    p.unwatch();p.store.watchCaseAtlas(()=>{});p.store.installCaseAtlasSource(picture);await Promise.resolve();
    expect(p.store.readCaseAtlas()).toBe(first);expect(p.store.readCaseAtlas().shown).toBe(shown);expect(p.store.readCaseAtlas().answered).toBe(answered);
    expect(shown).toBe(p.store.cardImgShown);expect(answered).toBe(p.store.cardImgAnswered);
    // Were the page to give the same img to the claim again, it is one claim still, and the word it gave stands.
    const img={};p.claim(img);p.word(img,'error');p.claim(img);
    expect(p.store.cardsOwed()).toBe(false);expect(p.store.cardsFailed()).toBe(1);
  });
  it('b. an img already complete when it claims has answered at once: loaded if it has a natural width, failed if it has none',async()=>{
    const p=await published(),whole={complete:true,naturalWidth:192},broken={complete:true,naturalWidth:0},coming={complete:false,naturalWidth:0};
    p.claim(whole);expect(p.store.cardsOwed()).toBe(false);expect(p.store.cardsFailed()).toBe(0);
    const leave=p.claim(broken);expect(p.store.cardsOwed()).toBe(false);expect(p.store.cardsFailed()).toBe(1);
    // The event that comes after, for an img that had answered at its claim, changes nothing.
    p.word(whole,'error');p.word(broken,'load');expect(p.store.cardsFailed()).toBe(1);
    leave();expect(p.store.cardsFailed()).toBe(0);
    p.claim(coming);expect(p.store.cardsOwed()).toBe(true);p.word(coming,'load');expect(p.store.cardsOwed()).toBe(false);
  });
  it('c. when the store hands out a picture, every standing claim is unanswered again until its img answers for that picture',async()=>{
    vi.resetModules();const words=await import('./case-atlas-words'),store=await import('./caseAtlasPreview');
    const a={},b={};words.cardImgShown(a);words.cardImgShown(b);
    words.cardImgAnswered({type:'load',currentTarget:a});words.cardImgAnswered({type:'error',currentTarget:b});
    expect(words.cardsOwed()).toBe(false);expect(words.cardsFailed()).toBe(1);
    store.watchCaseAtlas(()=>{});store.installCaseAtlasSource(picture);
    await vi.waitFor(()=>expect(store.readCaseAtlas().state).toBe('ready'));
    expect(words.cardsOwed()).toBe(true);expect(words.cardsFailed()).toBe(0);
    words.cardImgAnswered({type:'load',currentTarget:a});expect(words.cardsOwed()).toBe(true);
    words.cardImgAnswered({type:'load',currentTarget:b});expect(words.cardsOwed()).toBe(false);
  });
  it('d. between the handing out of the picture and the claims\' arriving the cards are owed: a watcher was told, and no img has claimed yet',async()=>{
    const p=await published();expect(p.store.cardsOwed()).toBe(true);
    const img={};p.claim(img);expect(p.store.cardsOwed()).toBe(true);
    p.word(img,'load');expect(p.store.cardsOwed()).toBe(false);
  });
  it('d. a watcher that leaves before any img has claimed is owed nothing; a picture handed out with nobody watching owes nothing',async()=>{
    const p=await published();expect(p.store.cardsOwed()).toBe(true);p.unwatch();expect(p.store.cardsOwed()).toBe(false);
    vi.resetModules();const words=await import('./case-atlas-words'),store=await import('./caseAtlasPreview');
    const unwatch=store.watchCaseAtlas(()=>{});store.installCaseAtlasSource(picture);unwatch();
    await vi.waitFor(()=>expect(store.readCaseAtlas().state).toBe('ready'));expect(words.cardsOwed()).toBe(false);
    // A rail that comes then puts its imgs in before it watches (React: refs before the subscription): owed by its imgs alone.
    const img={};words.cardImgShown(img);store.watchCaseAtlas(()=>{});expect(words.cardsOwed()).toBe(true);
    words.cardImgAnswered({type:'load',currentTarget:img});expect(words.cardsOwed()).toBe(false);
  });
  /** THE CLAIM TELLS (lead, 5:53 AM MT, 5 December 2026, the mend of the limit: a card that comes after the mark with nothing
   * asked anew, the picture already made, "the mark then comes down with no press and goes up when the imgs are complete"). */
  it('a claim that is owed its img\'s word tells whoever listens, in the claim\'s own call and after the claim counts',async()=>{
    const p=await published(),told:boolean[]=[];p.store.whenCardClaims(()=>told.push(p.store.cardsOwed()));
    const a={};p.claim(a);expect(told).toEqual([true]);
    p.word(a,'load');expect(told).toEqual([true]);
    p.claim({});p.claim({});expect(told).toEqual([true,true,true]);
  });
  it('a claim that owes nothing tells nobody: an img complete at its claim, an img that has claimed already, and no element',async()=>{
    const p=await published();let told=0;p.store.whenCardClaims(()=>{told++;});
    p.claim({complete:true,naturalWidth:192});p.claim({complete:true,naturalWidth:0});expect(told).toBe(0);
    const a={};p.claim(a);p.claim(a);expect(told).toBe(1);
    p.word(a,'load');p.claim(a);p.store.readCaseAtlas().shown!(null);expect(told).toBe(1);
  });
  it('whoever stops listening is told no more, twice over as well; every other listener still is',async()=>{
    const p=await published();let first=0,second=0;
    const leave=p.store.whenCardClaims(()=>{first++;});p.store.whenCardClaims(()=>{second++;});
    p.claim({});leave();leave();p.claim({});expect([first,second]).toEqual([1,2]);
  });
  it('the handing out of a picture, a word and a leaving tell nobody',async()=>{
    vi.resetModules();const words=await import('./case-atlas-words');let told=0;words.whenCardClaims(()=>{told++;});
    const a={},leave=words.cardImgShown(a) as ()=>void;expect(told).toBe(1);
    words.cardImgAnswered({type:'load',currentTarget:a});words.cardsPictureHandedOut();leave();expect(told).toBe(1);
  });
  it('React\'s ref with no element (null) makes no claim',async()=>{
    const p=await published(),img={};p.claim(img);p.word(img,'load');
    expect(p.store.readCaseAtlas().shown!(null)).toBeUndefined();expect(p.store.cardsOwed()).toBe(false);
  });
  it('with no store of the picture (the words alone), no picture is owed; an img\'s claim is owed all the same',async()=>{
    vi.resetModules();const words=await import('./case-atlas-words');expect(words.cardsOwed()).toBe(false);
    const img={},leave=words.cardImgShown(img) as ()=>void;expect(words.cardsOwed()).toBe(true);
    words.cardImgAnswered({type:'load',currentTarget:img});expect(words.cardsOwed()).toBe(false);leave();
  });
});
