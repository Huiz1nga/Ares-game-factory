// 三份手动接线的单文件样品。沿用公共 HTML 播放器与直点适配器，不经过工作台和保存格式。
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {guestFor} from './index.mjs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const url=name=>new URL(name,import.meta.url)
const read=path=>readFileSync(url(path),'utf8').replace(/\r\n/g,'\n')
const moduleURL=text=>'data:text/javascript;base64,'+Buffer.from(text,'utf8').toString('base64')
const digest=text=>createHash('sha256').update(text).digest('hex')
const guest=moduleURL(read('index.mjs'))
const ui='../../../studio/forge/'
const css=read(ui+'player.css')
const player=moduleURL(read(ui+'runtime.mjs')+'\n'+read(ui+'gestures/index.mjs'))
export function sampleFor(engine){
  assert.ok(['workshop','settle','story'].includes(engine))
  const c={engine,pattern:engine==='workshop'?'pulse':'sweep',world:'ink',difficulty:'normal',seed:73,feel:'flow',target:5,challenge:'guest'}
  const {title,description}=guestFor(c)
  const scene=moduleURL(read('../../forge/'+engine+'/index.mjs'))
  const page=`<!doctype html>
<html lang="zh-Hans">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' data:; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'">
<title>换个规矩 · ${title}</title>
<style>
body{margin:0;background:#0c1922;color:#f6f6e9;font:16px/1.55 'Microsoft Yahei UI',sans-serif}
main{width:min(94vw,960px);margin:2vh auto}
h1{font-size:clamp(19px,2vw,24px);margin:0}
small{font-size:.7em;color:#8bdfc9;margin-right:12px}
p{font-size:clamp(13px,1.5vw,16px);color:#bcd5dd;margin:6px auto 14px}
${css}
</style><main><h1><small>换个规矩</small>${title}</h1>
<p>${description}</p><div id="screen"></div></main>
<script type="module">
import {createScene} from "${scene}"
import {wrapGuest} from "${guest}"
import {mountPlayer,createGestures} from "${player}"
mountPlayer(document.getElementById('screen'),wrapGuest(createScene),${JSON.stringify(c)},createGestures)
</script>
</html>
`
  return page
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const put=process.argv.includes('--write')
  if(put)mkdirSync(url('samples/'),{recursive:true})
  for(const engine of ['workshop','settle','story']){
  const page=sampleFor(engine)
  const path='samples/'+engine+'.html'
  if(put)writeFileSync(url(path),page,{flag:'wx'})
  assert.equal(digest(read(path)),digest(page),path+' 与现有源有差异，请保留此前成品再另作复核')
  console.log(path,Buffer.byteLength(page),digest(page))
  }
}
