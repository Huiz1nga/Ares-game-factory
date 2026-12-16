import {readFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {withQuestArt} from '../draw.mjs'
import {playerSource} from '../../../embed.mjs'
import {hash} from './browser.mjs'
const read=path=>readFile(typeof path==='string'?new URL(path,import.meta.url):path,'utf8')
const encode=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const layer=await read('../draw.mjs')
const serialized='export '+Function.prototype.toString.call(withQuestArt)
const ui=(await read('../index.mjs')).replaceAll("'./draw.mjs'",JSON.stringify(encode(layer)))
const runtime=await read('../../../runtime.mjs')
const src={
  game:await read('../../../../../production/forge/quest/index.mjs'),
  goals:await read('../../../../../production/goals/index.mjs'),
  art:layer,serialized,ui,
  old:await read('../../../scene-selection/index.mjs'),
  finish:await read('../../../finish.mjs'),
  runtime,player:await playerSource(runtime,{engine:'quest',pattern:'sweep',world:'ink'},read)
}
const urls=Object.fromEntries(Object.entries(src).map(([k,v])=>[k,encode(v)]))
export const meta={
  bytes:Object.fromEntries(Object.entries({...src,ui:await read('../index.mjs')}).map(([k,s])=>[k,[Buffer.byteLength(s),gzipSync(s).length]])),
  sha256:Object.fromEntries(Object.entries(src).map(([k,s])=>[k,hash(s)]))
}
export async function setup(invoke){
  await invoke(async(urls,css)=>{
    const modules={}
    for(const [k,url] of Object.entries(urls))modules[k]=await import(url)
    const {game,goals,art,serialized,ui,old,finish,runtime,player}=modules
    const viewport=document.createElement('meta')
    viewport.name='viewport';viewport.content='width=device-width,initial-scale=1'
    const style=document.createElement('style')
    style.textContent=css+'\nbody{margin:0;font:15px system-ui;background:#0c141e;color:#f2f7f8}main{max-width:1072px;margin:auto;padding:12px}header{display:flex;align-items:center;justify-content:space-between;font-weight:600;margin:4px 0 12px}small{font-weight:400;color:#bbcad6}'
    document.head.append(viewport,style)
    document.body.innerHTML='<main><header>浮岛寻星<small id="name"></small></header><div id="pick"></div><div id="game"></div></main>'
    Object.assign(window,{ui,art,serialized,old,game,finish,runtime,player,
      create:goals.wrapGoal(game.createScene),decorate:finish.decorate,
      el:q=>document.querySelector(q),sel:q=>document.querySelector('#pick div').shadowRoot.querySelector(q)})
  },urls,await read('../../../player.css'))
}
