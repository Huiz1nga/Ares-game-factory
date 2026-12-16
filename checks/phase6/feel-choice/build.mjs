import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {cfg,create,engines,games,tiers,corePath} from './scenes.mjs'
import {paired} from '../../../studio/forge/compare.mjs'
import {measureFeel} from './index.mjs'

const file=x=>new URL(x,import.meta.url)
const source=engines.map(e=>{
  const s=readFileSync(corePath(e),'utf8')
  assert.equal(s.match(/^export /gm)?.length,1)
  assert.ok(!/^import |<\/script|\beval\s*\(|\bfetch\s*\(/im.test(s))
  return e+':(()=>{\n'+s.replace(/^export /m,'')+'\nreturn createScene})()'
}).join(',\n')
const bits=['left','right','up','down','action']
const rows=engines.map(e=>{
  const c=cfg(e)
  const menu=measureFeel(c,create)
  // At standard pace the real paired clock consumes exactly one control frame per tick.
  // Check all readings against an independent replay of those same five-button masks.
  let masks,guide
  const tapes=tiers.map((f,i)=>{
    const ca={...c,feel:f},cb={...c,feel:tiers[(i+1)%3]}
    const t=paired(create,ca,cb,2)
    const tape=Array.from({length:t.demo.frames},(_,k)=>bits.reduce((n,b,i)=>n+(t.demo.keys(k)[b]?1<<i:0),0))
    if(masks)assert.deepEqual(masks,tape)
    masks=tape;guide=t.demo.guide
    const text=[t.sides[0].metric],viewer=create(ca)
    let k=0
    while(t.step()){
      const input=Object.fromEntries(bits.map((b,i)=>[b,Boolean(masks[k]&(1<<i))]))
      k++
      viewer.step(1/60,input)
      assert.equal(t.demo.metric(viewer.snapshot()),t.sides[0].metric)
      if(t.sides[0].metric!==text.at(-1)?.[1])text.push([k,t.sides[0].metric])
    }
    assert.deepEqual(viewer.snapshot(),t.sides[0].s)
    return [[0,text[0]],...text.slice(1)]
  })
  return {label:games[e].label,c,menu,masks,tapes,guide}
})
const html=readFileSync(file('view.html'),'utf8').replace('/*SCENES*/',()=>'const factories={'+source+'};\nconst rows='+JSON.stringify(rows)+';')
if(process.argv.includes('--write'))writeFileSync(file('index.html'),html)
else assert.ok(readFileSync(file('index.html'),'utf8')===html,'演示依赖已变动，未覆盖旧文件。')
console.log('原速回放逐帧读数与终局快照相同',rows.length*tiers.length,'段')

