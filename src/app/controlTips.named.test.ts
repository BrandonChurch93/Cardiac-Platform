import {expect,it} from 'vitest';
import {iconName} from './controlTips';

const button=(words:string,label:string,guide=false)=>({
  textContent:words,getAttribute:(attr:string)=>attr==='aria-label'?label:null,
  matches:(query:string)=>guide&&label==='Exit guided case'&&query==='aside[aria-label="Guided case"] button[aria-label="Exit guided case"]'
}) as Element;

it('uses each SVG gallery arrow’s own name, not its direction or a replacement caption',()=>{
  for(const name of ['Previous cases','Next cases'])expect(iconName(button('',name))).toBe(name);
});
it('admits a visible multiplication sign only on the guide’s named exit',()=>{
  expect(iconName(button('×','Exit guided case',true))).toBe('Exit guided case');
  expect(iconName(button('×','Exit guided case'))).toBeNull();
  expect(iconName(button('×','Close',true))).toBeNull();
  expect(iconName(button('Exit','Exit guided case',true))).toBeNull();
});
