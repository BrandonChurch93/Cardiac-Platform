// Whether an @media condition holds in a window, for the tests that read the style sheets.
// It decides a condition the way a browser does for what it understands: width and height
// bounds in px (min- and max-), `and`, `or`, `not`, brackets, and the comma between
// conditions. Any other feature, and a media type, counts as met, so a reader lets nothing
// off by a condition it does not understand. Under `not` that would turn into "not met",
// which would let something off, so there it throws instead of guessing.
// The window may be a fraction of a pixel wide or tall, as a zoomed page's is.
type Read={met:boolean,known:boolean};
const bound=/^(min|max)-(width|height):(\d*\.?\d+)px$/;

export function mediaHolds(condition:string,width:number,height:number):boolean{
  const tokens=condition.replace(/\s+/g,'').match(/[(),]|[^(),]+/g)??[];
  let at=0;
  const fail=(why:string):never=>{throw Error('Cannot read the media condition "'+condition+'": '+why)};
  const feature=(text:string):Read=>{
    const m=bound.exec(text);
    if(!m)return {met:true,known:false};
    const have=m[2]==='width'?width:height,n=Number(m[3]);
    return {met:m[1]==='min'?have>=n:have<=n,known:true};
  };
  // One condition, up to a comma, a closing bracket or the end.
  const sequence=():Read=>{
    let result:Read|null=null,join:'and'|'or'='and',negate=false;
    const take=(read:Read)=>{
      if(negate){if(!read.known)fail('"not" stands over a part this reader does not understand');read={met:!read.met,known:true};negate=false}
      result=result===null?read:{met:join==='and'?result.met&&read.met:result.met||read.met,known:result.known&&read.known};
    };
    while(at<tokens.length&&tokens[at]!==','&&tokens[at]!==')'){
      const token=tokens[at++];
      if(token==='('){
        // A feature is one run of text inside one pair of brackets; anything else is a condition in brackets.
        if(tokens[at]!=='('&&tokens[at]!==')'&&tokens[at+1]===')'&&!/^(not|and|or)$/.test(tokens[at])){take(feature(tokens[at]));at+=2}
        else{const inner=sequence();if(tokens[at++]!==')')fail('a bracket is not closed');take(inner)}
      }else if(token==='not')negate=true;
      else if(token==='and'||token==='or')join=token;
      else if(/^not/.test(token))fail('"not" stands over a media type');
      else{
        // A media type, alone ("print") or run into the word after it ("screenand").
        const word=/(and|or)$/.exec(token)?.[1] as 'and'|'or'|undefined;
        take({met:true,known:false});if(word)join=word;
      }
    }
    if(negate)fail('"not" stands over nothing');
    return result??fail('it is empty');
  };
  let met=false;
  for(;;){
    if(sequence().met)met=true;
    if(at>=tokens.length)break;
    if(tokens[at++]!==',')fail('a bracket is closed that was not opened');
  }
  return met;
}
