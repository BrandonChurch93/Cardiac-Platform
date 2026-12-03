import {createServer} from 'vite';
export function firstSiteDocument(){
  let dev;
  return [{name:'ordinary-site-initial-document',configureServer(server){dev=server},
    transformIndexHtml:{order:'pre',async handler(html,ctx){
      if(ctx.path!=='/'&&ctx.path!=='/index.html')return html;
      // Compiler only: no listen(), browser, HTTP interception or screenshot.
      const ssr=dev??await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},appType:'custom',logLevel:'error'});
      try{
        const {firstDocument}=await ssr.ssrLoadModule('/src/site/first-document.tsx');
        return html.replace('<!--pb-native-story-->','<!--pb-story:start-->'+firstDocument()+'<!--pb-story:end-->');
      }finally{if(!dev)await ssr.close();}
    }}},{name:'first-site-story-css',apply:'build',transformIndexHtml:{order:'post',handler(html,ctx){
      // Vite normally requests this CSS with the lazy app entry; the identical
      // native Story markup needs that stylesheet in the initial document.
      if(!html.includes('<!--pb-story:start-->'))return;
      const cls=html.match(/<!--pb-story:start--><div class="([^"]+)"/)?.[1];
      const styles=Object.values(ctx.bundle??{}).filter(x=>x.type==='asset'&&x.fileName.endsWith('.css')&&String(x.source).includes('.'+cls+'{'));
      if(styles.length!==1)throw Error('Cannot locate exact native Story stylesheet');
      return html.replace('</head>','<link data-first-site-style rel="stylesheet" href="./'+styles[0].fileName+'"></head>');
    }}}];
}
