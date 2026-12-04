import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {expect,it} from 'vitest';
const html=readFileSync('index.html','utf8'),boot=html.match(/<body>\s*<script>([\s\S]*?)<\/script>/)![1];
const css=html.split('<body>')[1].match(/<style>([\s\S]*?)<\/style>/)![1];
it('cannot dim or animate any tissue canvas from the M9 document',()=>{
  expect(css).not.toMatch(/canvas|priorbeat-heart|surface-detail/);
  expect(css).not.toMatch(/animation:[^;}]*forwards/);
  expect(css).toMatch(/#pb-first-line[^}]*pointer-events:none/);
});
it('retirement is never an autonomous animationend; genuine inputs still propagate and retire once',()=>{
  for(const name of ['wheel','keydown','pointerdown','scroll','touchstart','hashchange','popstate']){
    const doc=new EventTarget(),win=new EventTarget();let removed=0;
    const line={remove(){removed++}},beat={matches:(s:string)=>s==='#pb-first-line .beat'};
    Object.assign(doc,{documentElement:{setAttribute(){}},getElementById:()=>line});
    runInNewContext(boot,{location:new URL('https://local.invalid/'),document:doc,window:win,URLSearchParams,AbortController,Event});
    doc.dispatchEvent(new Event('animationend'));doc.dispatchEvent(new Event('animationcancel'));expect(removed).toBe(0);
    const target=win;
    const fire=(anim:string)=>{
      const e=new Event(name,{cancelable:true});Object.defineProperties(e,{animationName:{value:anim},target:{value:beat}});
      expect(target.dispatchEvent(e)).toBe(true);expect(e.defaultPrevented).toBe(false);
    };
    fire('pb-beat');fire('pb-beat');expect(removed,name).toBe(1);
  }
});
it('keeps the light source choice independent of whether the decoration has retired',()=>{
  const src=readFileSync('src/bootstrap.ts','utf8');
  const condition=src.match(/const opening=([^;]+);/)![1];
  expect(condition).not.toMatch(/\bline\b|first-line/);expect(condition).toContain("location.pathname==='/'");
  expect(html).toMatch(/prefers-reduced-motion:reduce[^}]*--part:0ms/);
  const first=readFileSync('src/core/first-heart.ts','utf8');
  expect(first).not.toMatch(/getAnimations|requestAnimationFrame|setTimeout/);
});
