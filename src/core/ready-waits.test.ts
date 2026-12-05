import {describe,expect,it} from 'vitest';
import {WAITS,WAITS_CARDS,WAITS_PICTURE,waitsFor} from './ready-waits';
import {LAYER_REASONS} from './tissue-reasons';

describe('what the heart\'s element waits for: the words of data-heart-waits',()=>{
  it('nothing waited for is the empty value: the attribute is then not written',()=>{
    expect(waitsFor(null,null,null)).toBe('');
  });
  it('one word alone, and the words in their order with one space between',()=>{
    expect(waitsFor(WAITS_PICTURE,null,null)).toBe('picture');
    expect(waitsFor(null,WAITS_CARDS,null)).toBe('cards');
    expect(waitsFor(null,null,'loading')).toBe('loading');
    expect(waitsFor(null,WAITS_CARDS,'loading')).toBe('cards loading');
    expect(waitsFor(WAITS_PICTURE,WAITS_CARDS,'worker-failed')).toBe('picture cards worker-failed');
  });
  it('the list is closed, and no word of it is a code of the layers\' list: a reader can tell them apart',()=>{
    expect([...WAITS]).toEqual(['picture','cards']);
    for(const word of WAITS)expect(LAYER_REASONS as readonly string[]).not.toContain(word);
  });
});
