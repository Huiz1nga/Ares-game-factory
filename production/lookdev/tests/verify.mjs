// 快速核查已记录的证据与离线看图页。重新渲染使用 compare.mjs。
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {browser} from './chromium.mjs'

const load=file=>readFile(new URL(file,import.meta.url))
const digest=async file=>createHash('sha256').update(await load(file)).digest('hex')
const data=JSON.parse(await load('../evidence/result.json'))
for(const [key,file] of Object.entries({original:'../../scenery.mjs',candidate:'../scenery.mjs',renderer:'../../renderer.mjs'})){
  assert.equal(await digest(file),data.versions[key],file+' 与记录不同')
}
const original=String(await load('../../scenery.mjs')).replaceAll('\r\n','\n').trimEnd()
const candidate=String(await load('../scenery.mjs')).replaceAll('\r\n','\n')
const guard='  if(p===palettes.ink) return inkLandscape(c,w,h,kind)\n'
assert.ok(candidate.includes(guard))
assert.equal(candidate.split('// 墨景「晴江」')[0].replace(guard,'').trimEnd(),original,'除 ink 入口及新增辅助函数外，保留原文件')
for(const [mode,run] of Object.entries(data.runs)){
  assert.equal(Object.keys(run.samples).length,6)
  for(const [id,s] of Object.entries(run.samples)) {
    assert.equal(await digest('../evidence/'+id+'-'+mode+'.png'),s.frame)
    assert.equal(s.interaction.score,1)
  }
}
console.log('PASS · 3 module hashes · ink-only branch · 12 recorded PNG hashes')
await browser('gallery',async({read,wait,send,size})=>{
  const click=val=>read('document.querySelector("button[value='+val+']").click()')
  for(const [width,height,touch] of [[1360,900,false],[390,844,true]]) {
    await size(width,height,touch)
    for(const view of ['desktop','mobile']) {
      await click(view)
      for(const engine of ['route','garden','grid']) {
        await click(engine)
        await wait('[...document.images].every(img=>img.complete&&img.naturalWidth>0)')
        const sources=await read('[...document.images].map(img=>img.getAttribute("src"))')
        assert.deepEqual(sources,['original','candidate'].map(mode=>'evidence/'+engine+'-'+view+'-'+mode+'.png'))
        for(const layout of ['pair','split']) {
          await click(layout)
          const result=await read('('+layoutCheck+')()')
          assert.equal(result.fits,true,view+' '+engine+' '+layout+' '+width)
          assert.equal(result.overlap,layout==='split')
        }
      }
    }
  }
  await read('document.querySelector("input").value=27;document.querySelector("input").dispatchEvent(new Event("input"))')
  assert.equal(await read('getComputedStyle(document.querySelector("#views")).getPropertyValue("--cut")'),'27%')
  console.log('PASS · offline gallery · 24 layouts · split control')
})
function layoutCheck() {
  const [a,b]=[...document.images].map(img=>img.getBoundingClientRect())
  return {
    fits:document.documentElement.scrollWidth<=innerWidth && a.width>0 && a.width===b.width && a.height===b.height,
    overlap:a.left===b.left && a.top===b.top
  }
}
