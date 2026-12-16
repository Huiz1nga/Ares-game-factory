// 在真实浏览器中用离散按键操作已导出的工作台，再从新下载的输入文件独立制片。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync,mkdtempSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {isolated,dir} from './browser.mjs'
import {expand} from './select.mjs'
import {read,url,digest} from './core.mjs'
import {build} from './batch.mjs'
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const original=JSON.parse(read(url('./example/inputs.json')))
const {items}=JSON.parse(read(url('./example/manifest.json')))
// 选有独立点按且松键间隔充足的一条。具体时序由 Chrome 运行，不覆盖实际记录的步数。
const n=original.findIndex(t=>t.runs.every(([m,num])=>!m||(!(m&(m-1))&&num<9)))
assert.ok(n>=0)
const item=items[n],keys=original[n].runs
const source=await isolated(async({open,request,evaluate})=>{
  const downloads=mkdtempSync(join(dir,'roundtrip-'))
  await request('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:downloads},null)
  const address=url('example/index.html')
  address.hash=item.id
  await open(address)
  async function until(fn){
    for(let j=0;j<160;j++){
      if(await evaluate(fn))return
      await sleep(40)
    }
    throw Error('界面等待超时')
  }
  await until(()=>document.querySelector('video')?.readyState>=2)
  const click=id=>evaluate(sel=>document.querySelector(sel).click(),id)
  await click('#new')
  await until(()=>!!document.querySelector('[data-state=ready]'))
  await click('[data-start]')
  for(const [m,t] of keys){
    if(!m){await sleep(Math.max(130,Math.round(t*1000/60)));continue}
    const k=Math.log2(m),name=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'][k]
    const dispatch=type=>request('Input.dispatchKeyEvent',{type,code:name,key:k===4?' ':name,windowsVirtualKeyCode:[37,39,38,40,32][k]})
    await dispatch('keyDown');await sleep(48);await dispatch('keyUp')
  }
  await click('#save')
  const filename=join(downloads,'take-'+item.id+'.json')
  for(let j=0;j<100&&!existsSync(filename);j++)await sleep(50)
  const take=JSON.parse(readFileSync(filename))
  assert.deepEqual(take.recipe,item.recipe)
  assert.deepEqual(take.runs.filter(([m])=>m).map(([m])=>m),keys.filter(([m])=>m).map(([m])=>m))
  return take
})
const folder=await build(source)
const [out]=JSON.parse(readFileSync(join(folder,'manifest.json'))).items
assert.deepEqual(out.config,item.config)
assert.ok(out.cut.endScore>out.cut.startScore)
const clock=await isolated(async({open,evaluate})=>{
  await open(pathToFileURL(join(folder,'index.html')))
  for(let j=0;j<150;j++){
    if(await evaluate(()=>document.querySelector('video')?.readyState>=2))break
    await sleep(50)
  }
  await evaluate(()=>document.querySelector('#take').click())
  for(let j=0;j<100;j++){
    const state=await evaluate(()=>{
      const q=document.querySelector('#game')
      return q?.querySelector('[data-state=ready]')?[+q.dataset.tick,q.querySelector('[data-score]').textContent]:null
    })
    if(state)return state
    await sleep(50)
  }
  throw Error('新片未载入')
})
assert.deepEqual(clock,[out.cut.handoff,out.cut.startScore+' / '+out.config.target])
const receipt={synthetic:true,keys:expand(source.runs).length,runs:source.runs,recipe:source.recipe,
  source:digest(source),engine:item.config.engine,frames:out.cut.frames,media:out.media.checked,
  from:out.cut.firstTick,through:out.cut.lastTick,entry:clock,endScore:out.cut.endScore,alternate:out.cut.alternate.status}
if(process.argv.includes('--record'))writeFileSync(url('roundtrip.json'),JSON.stringify(receipt,null,2)+'\n')
console.log('PASS 本地导出后再制片',receipt.keys,'步',receipt.frames,'帧 再次接手 T'+clock[0],folder)
