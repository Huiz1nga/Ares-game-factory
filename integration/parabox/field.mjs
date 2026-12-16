import {build} from 'esbuild'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {dirname,join} from 'node:path'

const here=dirname(fileURLToPath(import.meta.url))
const root=join(here,'..','..')
const source=join(root,'games','flagships','11-golden-field','field')
const config={route:0,hp:100}

function inlineHtml(shell,css,script){
  const body=shell
    .replace('<link rel="stylesheet" href="./style.css">','<style>'+css+'</style>')
    .replaceAll(' <a href="Tidebreak.html">旧战区</a>','')
    .replaceAll(' <a href="Stacks.html">切片机库</a>','')
    .replace('<button id="export">','<button id="export" hidden disabled>')
    .replace('<script id="config" type="application/json">{"route":0,"hp":100}</script><script type="module" src="./main.mjs"></script>',
      ()=>'<script id="config" type="application/json">'+JSON.stringify(config)+'</script><script>'+script+'</script>')
  if(!body.includes('window.run=')||/(?:<script[^>]+src=|<link[^>]+stylesheet)/i.test(body))throw Error('Golden Field player must be self contained')
  return body
}

function bridge(bundle){
  const escaped=bundle.replace(/<\/script/gi,'<\\/script')
  return `(()=>{
    let launched=false,disposed=false
    function emit(name,fields={}){
      if(!disposed&&window.parent!==window)
        parent.postMessage({type:'ZAOCHANG_'+name,slug:'golden-field',...fields},'*')
    }
    window.run=kind=>{
      if(kind!=='play'||launched)return
      const rules={route:window.gameConfig?.route===1?1:0,hp:[80,100,140].includes(window.gameConfig?.hp)?window.gameConfig.hp:100}
      document.getElementById('config').textContent=JSON.stringify(rules)
      launched=true
      window.__PARABOX_BRIDGE={emit};
      ${escaped}
      const bridge=window.__PARABOX_BRIDGE
      function receive(event){
        if(disposed||event.source!==window.parent)return
        switch(event.data?.type){
          case 'ZAOCHANG_PAUSE':bridge.pause(true);break
          case 'ZAOCHANG_RESUME':bridge.pause(false);break
          case 'ZAOCHANG_RESTART':bridge.restart();break
          case 'ZAOCHANG_DISPOSE':
            window.removeEventListener('message',receive)
            bridge.stop()
            disposed=true
            parent.postMessage({type:'ZAOCHANG_DISPOSED',slug:'golden-field'},'*')
            break
        }
      }
      window.addEventListener('message',receive)
    }
  })()`
}

// Resolve the standalone entry at build time. Abort on source drift instead of
// shipping a control that silently stopped working after a game update.
function adaptedMain(sourceText){
  const replace=(from,to)=>{
    const count=sourceText.split(from).length-1
    if(count!==1)throw Error('Golden Field source anchor changed: '+from.slice(0,42))
    sourceText=sourceText.replace(from,()=>to)
  }
  replace('function show(mode){',`const bridge=window.__PARABOX_BRIDGE
let frame=0,firstFrame=true,stopped=false
function show(mode){
 if(mode==='paused'||(screen==='paused'&&mode==='play'))
   bridge.emit('PAUSED',{paused:mode==='paused'})
 if(mode==='won'||mode==='lost')
   bridge.emit('END',{win:mode==='won',score:state.kills,timeMs:Math.round(state.elapsed*1000),passed:state.kills,route})
`)
  replace("function start(){acc=0;state=mission(route,hp);show('play')}",
    "function start(){if(stopped)return;acc=0;state=mission(route,hp);show('play');bridge.emit('STARTED',{route,hp})}")
  replace('function run(now){',`bridge.pause=value=>{
 if(screen===(value?'play':'paused'))pause()
}
bridge.restart=start
bridge.stop=()=>{
 stopped=true
 cancelAnimationFrame(frame)
 ctl.allUp()
 audio.dispose()
}
function run(now){
 if(stopped)return
`)
  replace("view.draw(state,screen==='paused'?0:dt,reduce)",`view.draw(state,screen==='paused'?0:dt,reduce)
 if(firstFrame){firstFrame=false;bridge.emit('READY',{rules:{route,hp}})}`)
  if(sourceText.split('requestAnimationFrame(run)').length!==3)throw Error('Golden Field frame loop changed')
  return sourceText.replaceAll('requestAnimationFrame(run)','frame=requestAnimationFrame(run)')
}

export async function fieldPack(){
  const [shell,css,main]=await Promise.all([
    readFile(join(source,'index.html'),'utf8'),
    readFile(join(source,'style.css'),'utf8'),
    readFile(join(source,'main.mjs'),'utf8')
  ])
  const result=await build({
    entryPoints:[join(source,'main.mjs')],bundle:true,write:false,minify:true,
    legalComments:'none',charset:'utf8',target:'es2021',format:'iife',
    plugins:[{name:'parabox-field-adapter',setup(api){
      api.onLoad({filter:/field[\\/]main[.]mjs$/},()=>({contents:adaptedMain(main),loader:'js'}))
    }}]
  })
  const gameCode=inlineHtml(shell,css,bridge(result.outputFiles[0].text))
  return {
    asset_map:{scene_theme:'golden-field-pixel-v1',sound_profile:'procedural_webaudio_v1'},
    game_code:gameCode,
    game_config:config,
    persistent_storage_config:{namespace:'zaochang.golden-field',maxBytes:0,fields:[]},
    game_metadata:{game_id:'golden-field',version:'1.5.0',title:'金野突围',aspect_ratio:'16:9',orientation:'landscape',responsive:true,supported_orientations:['landscape','portrait'],multiplayer_mode:'single_player',tags:['像素机甲','动作','格挡反击']},
    task_plan:{mode:'parabox_adapter_v1',sourceRef:'ares#11_golden_field_1_5_0'}
  }
}
