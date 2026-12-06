import {expect,it} from 'vitest';
import {iconName,tipPosition} from './controlTips';

it('repeats only an unnamed-looking control’s own label and keeps it inside the viewport',()=>{
  const control=(words:string,label:string|null)=>({textContent:words,getAttribute:(key:string)=>key==='aria-label'?label:null}) as Element;
  expect(iconName(control('','Pause wave'))).toBe('Pause wave');
  expect(iconName(control('Screen index','Screen index'))).toBeNull();
  expect(iconName(control('',null))).toBeNull();
  expect(tipPosition({left:0,right:44,top:0,bottom:44},100,24,390,844)).toEqual({left:0,top:44});
  expect(tipPosition({left:346,right:390,top:800,bottom:844},100,24,390,844)).toEqual({left:290,top:776});
});
