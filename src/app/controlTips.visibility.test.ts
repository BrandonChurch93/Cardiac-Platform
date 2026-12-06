import {afterEach,expect,it,vi} from 'vitest';
import {tipFigures} from './controlTips';
afterEach(()=>vi.unstubAllGlobals());
const glyph={width:14,height:13},speed={width:40,height:23};
function room(text:boolean,visible?:()=>boolean){
  vi.stubGlobal('NodeFilter',{SHOW_TEXT:4});
  const method=visible?{checkVisibility:visible}:{};
  const nodes=text?[{textContent:'72',parentElement:{closest:()=>null,...method}}]:[];
  return {ownerDocument:{createTreeWalker:()=>({nextNode:()=>nodes.shift()}),createRange:()=>({selectNodeContents(){},getClientRects:()=>[glyph]})},
    querySelectorAll:()=>[{querySelectorAll:()=>[{getBoundingClientRect:()=>speed,...method}]}]} as unknown as HTMLElement;
}
it('reserves numeric text and the speed select when checkVisibility is unavailable',()=>{
  expect(tipFigures(room(true))).toEqual([glyph,speed]);
});
it('reserves the select on its own without checkVisibility',()=>{
  expect(tipFigures(room(false))).toEqual([speed]);
});
it('still excludes figures explicitly reported invisible by the browser',()=>{
  expect(tipFigures(room(true,()=>false))).toEqual([]);
});
