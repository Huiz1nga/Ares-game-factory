// 只读公共播放器，在内存中加一项控制说明。生成页仅包含场景、手势、播放器与样例配置。
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createGestures,controlScheme,firstStep} from './adapter.mjs'
const url=name=>new URL(name,import.meta.url)
const read=name=>readFileSync(url(name),'utf8').replace(/\r\n/g,'\n')
const title={sweep:'双桥相会',switch:'渡口交灯',pulse:'合拍点灯'}
const player=read('../../../studio/forge/runtime.mjs'),css=read('../../../studio/forge/player.css')
const scene=read('./index.mjs')
const marker='export function controlScheme({engine,pattern}){'
assert.ok(player.includes(marker),'请核对公共播放器控制协议')
export const sample=pattern=>({engine:'relay',pattern,world:({sweep:'ink',switch:'alpine',pulse:'dusk'})[pattern],
  feel:'flow',difficulty:'normal',seed:41,target:5})
export function sampleFor(pattern){
  const c=sample(pattern)
  assert.ok(controlScheme(c))
  const runtime=player.replace(marker,marker+'\n  if(engine==="relay")return '+JSON.stringify(controlScheme(c)))
  const src=scene+'\n'+createGestures.toString().replace(/\r\n/g,'\n')+'\n'+runtime
  assert.doesNotMatch(src,/makeDriver|nextMove|<\/script|\bimport\s/i)
  return `<!doctype html>
<html lang="zh-Hans">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'unsafe-inline';style-src 'unsafe-inline';connect-src 'none';base-uri 'none'">
<title>双桨灯会 · ${title[pattern]}</title>
<style>
body{margin:0;background:radial-gradient(ellipse at top,#163a47,#071624 72%);color:#fffae8;min-height:100vh;font:16px/1.56 'Microsoft YaHei UI',sans-serif}
canvas{-webkit-tap-highlight-color:transparent}
main{width:min(96vw,960px);margin:0 auto;padding:clamp(12px,2vh,30px) 0;box-sizing:border-box}
h1{margin:0;font-size:clamp(21px,3vw,31px);letter-spacing:.06em;display:flex;align-items:center;gap:12px}
small{font-size:.68em;color:#ffcc60;letter-spacing:.1em}
em{font-weight:normal;margin-left:auto;color:#91efd7;font-style:normal;letter-spacing:0;font-size:14px}
p{margin:4px 1px 14px;color:#c9dbe1;font-size:clamp(14px,1.6vw,17px);text-wrap:pretty}
${css}
</style>
<main><h1><small>双桨灯会</small>${title[pattern]}<em>点亮 ${c.target} 盏</em></h1>
<p>${firstStep(c)}</p><div id="screen"></div></main>
<script type="module">
${src}
mountPlayer(document.getElementById('screen'),createScene,${JSON.stringify(c)},createGestures)
</script>
</html>
`
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  for(const name of Object.keys(title)){
    const body=sampleFor(name),file='samples/'+name+'.html'
    if(process.argv.includes('--write'))writeFileSync(url(file),body,{flag:'wx'})
    const hash=data=>createHash('sha256').update(data).digest('hex')
    assert.equal(hash(read(file)),hash(body),'已保存的样例与当前源不一致，请先核对播放器与源文件版本')
    console.log(file,Buffer.byteLength(body),hash(body))
  }
}
