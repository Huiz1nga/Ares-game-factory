// Test-only, offline page. Use the current shipping player, controls and the
// discovery scene with its original artwork. Reconstruct with inputs alone.
import {playerSource} from '../../../studio/forge/embed.mjs'
import {replay,read,apply} from './replay.mjs'
import {readFile} from 'node:fs/promises'

const moduleURL=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64')
export async function fixture(d){
  replay(d)
  const readText=file=>readFile(file,'utf8')
  const host=await playerSource(read('../../../studio/forge/runtime.mjs'),d.config,readText)
  const css=read('../../../studio/forge/player.css')
  const engine=read('../../../production/forge/workshop/index.mjs')
  const finish=read('../../../studio/forge/finish.mjs')
  // Same step code as Node replay, on already checked input only.
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline' data:; connect-src 'none'; base-uri 'none'">
<title>果汁作坊 · 内部交接验证</title>
<style>${css}
body{margin:0 auto;width:min(96%,830px);color:#e8f5f3;background:#0c1820;font:16px system-ui}h1{font-size:21px}small{color:#a6d9b5}p{line-height:1.5}
</style>
<main><p><small>第 089 条 · 内部模拟 · 独立离线检验页</small></p>
<h1>已经榨好两杯，下一步去哪？</h1>
<div id="stage"></div>
<p>从榨汁工位出发。按一次 ← 或 →，再按一次空格确认。刷新页面可从同一个交接点换边试。</p>
<small>“重来”回到开店时。要回交接点请刷新。</small><output hidden></output></main>
<script type="module">
import {mountPlayer,createGestures} from "${moduleURL(host)}"
import {createScene} from "${moduleURL(engine)}"
import {decorate} from "${moduleURL(finish)}"
const d=${JSON.stringify(d)},stage=document.querySelector('#stage')
const scene=decorate(createScene,false)(d.config)
const assert=ok=>{if(!ok)throw Error('无效输入')}
${apply.toString()}
apply(scene,[...d.source,...d.keys])
mountPlayer(stage,()=>scene,d.config,createGestures,{onStart(){}},null,s=>{
  document.querySelector('output').textContent=JSON.stringify(s)
})
const button=stage.querySelector('[data-start]')
button.textContent='接手游戏'
button.focus({preventScroll:true})
</script></html>`
}
if(import.meta.main){
  const {load,path}=await import('./replay.mjs')
  const {writeFile}=await import('node:fs/promises')
  await writeFile(path('diagnostic.html'),await fixture(load()),{flag:'wx'})
  console.log('内部手试用 diagnostic.html 已生成')
}
