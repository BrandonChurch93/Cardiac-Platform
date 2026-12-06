// First fold, in the unturned scrollport's own layout coordinates. The
// browser judge independently checks the painted boxes after projection.
export function fitFindingsFold(slab:HTMLElement,put:(el:HTMLElement,name:string,px:number)=>void){
  const port=slab.querySelector<HTMLElement>(':scope>section[aria-label="Wave findings"]');
  const footer=port?.querySelector<HTMLElement>(':scope>footer'),rows=port?.querySelectorAll<HTMLElement>(':scope>dl>div');
  if(!port||!footer||!rows?.length||!port.clientHeight)return;
  const set=(name:string,px:number)=>put(port,name,px);
  set('--row-trim',0);set('--before-signature',0);set('--after-signature',0);set('--before-copy',0);
  const end=(el:HTMLElement)=>el.offsetTop+el.offsetHeight;
  const pad=parseFloat(getComputedStyle(rows[0]).paddingTop);
  // Keep the baseline-to-baseline rhythm. If bringing the signature up
  // would squeeze the data to less than this inset, move it wholly below.
  const loss=end(footer)-port.clientHeight;
  if(loss>0){
    const trim=(loss+1.5)/(2*rows.length);
    if(pad-trim>=1.15)set('--row-trim',trim);
    else{
      set('--before-signature',Math.max(0,port.clientHeight-footer.offsetTop+2));
      // The final scroll position is integral even when the port ends at
      // a fractional layout unit. Leave the last target completely clear.
      set('--after-signature',2);
    }
  }
  const copy=port.querySelector<HTMLElement>(':scope>details>summary');
  if(copy){
    const details=copy.parentElement!;
    // The summary is the first row in details. Do not leave a slice of
    // that target at the bottom when the signature just fits above it.
    const top=details.offsetTop,bottom=top+copy.offsetHeight;
    if(top<port.clientHeight&&bottom>port.clientHeight)set('--before-copy',port.clientHeight-top+2);
  }
}
