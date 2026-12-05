import {config} from './routes';
// The numbers the phone and tablet layout stands on, all from config layout.phone
// and layout.minTouchPx. Nothing here holds a value of its own: a key that is
// absent from the file is an error that names the key, never a stand-in number.
export type Sized={phone:number,tablet:number};
export type PhoneKeys={
  // The heart keeps the top heartTopShare of the screen; the raised sheet's top is on that line.
  heartTopShare:number,
  // The sheet's top at rest, as a share of the screen's height.
  sheetRestTopShare:number,
  // The height of the heart's outline aimed at, and the least allowed, as shares of the screen's height.
  heartAimShare:number,
  heartMinShare:Sized,
  minTouchPx:number,
};
type Source={layout:{phone:object,minTouchPx:number}};
const number=(holder:object,key:string,path:string):number=>{
  const v=(holder as Record<string,unknown>)[key];
  if(typeof v!=='number'||!Number.isFinite(v))throw Error('config key '+path+'.'+key+' is missing');
  return v;
};
export function phoneKeys(source:Source=config):PhoneKeys{
  const phone=source.layout.phone,path='layout.phone';
  // Read in the order the keys stand in the file, so the first absent one is the one named.
  const heartTopShare=number(phone,'heartTopShare',path),sheetRestTopShare=number(phone,'sheetRestTopShare',path),
    heartAimShare=number(phone,'heartAimShare',path);
  const least=(phone as Record<string,unknown>).heartMinShare;
  if(typeof least!=='object'||least===null)throw Error('config key '+path+'.heartMinShare is missing');
  return {heartTopShare,sheetRestTopShare,heartAimShare,
    heartMinShare:{phone:number(least,'phone',path+'.heartMinShare'),tablet:number(least,'tablet',path+'.heartMinShare')},
    minTouchPx:number(source.layout,'minTouchPx','layout'),
  };
}
