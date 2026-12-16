// 校对最终下载页里的场景。只导入与本次由本地公开工作台重新生成、字节完全一致的源码。
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {makePortable} from '../portable/index.mjs'
import {choices} from './component.mjs'
import {expand,play,schedule} from '../reel-maker/select.mjs'
const u=path=>new URL(path,import.meta.url)
const sha=x=>createHash('sha256').update(x).digest('hex')
const hash=x=>sha(JSON.stringify(x))
const timeline=JSON.parse(readFileSync(u('../season10/timeline.json')))
const receipts=JSON.parse(readFileSync(u('proof.json'))).receipts
const archived=readFileSync(u('offline.js'),'utf8').split('\n')
assert.deepEqual(JSON.parse(archived.find(l=>l.startsWith('const guideData=')).split('guideData=')[1]),choices)
const packs=JSON.parse(archived.find(l=>l.startsWith('const archives=')).split('archives=')[1])
const results=[]
for(const row of choices){
  const template=gunzipSync(Buffer.from(packs[row.id],'base64')).toString()
  for(const v of row.variants){
    const official=await makePortable(v.recipe)
    const html=template.replace('__ZC_EMBED_CONFIG__',JSON.stringify(v.config))
    assert.equal(sha(html),sha(official.html))
    assert.equal(sha(html),v.sha256)
    const source=official.html.match(/import \{createScene\} from "(data:text\/javascript;base64,[^"]+)"/)[1]
    const {createScene}=await import(source)
    const input=expand(timeline[row.id].runs)
    const frames=play(()=>createScene(v.config),input)
    const plan=receipts.find(r=>r.key===v.key)
    const trace=hash(frames.map(hash))
    assert.equal(trace,plan.variantTrace,v.key+' 分享文件的局面有变化')
    const times=schedule(v.config,frames,input.slice(0,frames.length-1))
    assert.ok(times.every((t,i)=>t===i*2))
    results.push({key:v.key,sha256:v.sha256,bytes:Buffer.byteLength(html),trace,ticks:frames.length-1,sameClock:true})
  }
}
if(process.argv.includes('--record'))writeFileSync(u('pack.json'),JSON.stringify(results,null,2)+'\n')
else assert.deepEqual(results,JSON.parse(readFileSync(u('pack.json'))))
console.log('成品文件重新载入，按键时序和场景状态一致',results.length)
