import {compact,readRecipe} from './all.mjs'
import {gameSource,playerSource} from './embed.mjs'
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const data=s=>{
  const bytes=new TextEncoder().encode(s)
  let chunk=''
  for(let i=0;i<bytes.length;i+=16384)chunk+=String.fromCharCode(...bytes.subarray(i,i+16384))
  return 'data:text/javascript;base64,'+btoa(chunk)
}
async function load(url){
  const response=await fetch(url)
  if(!response.ok)throw Error('未能读取本机游戏组件，请检查连接。')
  return response.text()
}
export async function assemble(request,read=load){
  const p=readRecipe(request), {config:c}=p
  const [engine,runtime,css]=await Promise.all(['../../production/forge/'+c.engine+'/index.mjs','./runtime.mjs','./player.css'].map(file=>read(new URL(file,import.meta.url))))
  const scene=await gameSource(engine,c,read,data)
  const player=await playerSource(runtime,c,read)
  const title=safe(p.title)
  const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\' data:; connect-src \'none\'; base-uri \'none\'; form-action \'none\'"><title>'+title+'</title><style>body{margin:0;background:#0b151d;color:#eff6ec;font-family:system-ui}main{width:min(1100px,96%);margin:3vh auto}h1{font-size:clamp(18px,3vw,29px)}small{opacity:.65;font-size:14px}'+css+'</style><main><h1>'+title+' <small> / 造场</small></h1><div id="screen"></div></main><script type="module">import {createScene} from "'+data(scene)+'";import {mountPlayer,createGestures,openingPrompt} from "'+data(player)+'";mountPlayer(document.getElementById("screen"),createScene,'+JSON.stringify(c)+',createGestures,null,openingPrompt)</script></html>'
  const hex=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(html)))
  const sha256=Array.from(hex,n=>n.toString(16).padStart(2,'0')).join('')
  return {html,recipe:{...compact(p),title:p.title,applied:c,sha256},slug:'zaochang-'+c.engine+'-'+sha256.slice(0,10)}
}
