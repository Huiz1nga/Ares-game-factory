// The research window found a one-tick false win. Reproduce that exact case
// in a regular, disconnected download using actual key and contact events.
import {readCase,kit,run} from './cases.mjs'
import {harness,frames,pathOf} from './browser.mjs'
import {factory} from '../../phase5c/playback.mjs'
import {reopenPortable} from '../../../studio/highlights/portable/index.mjs'
import assert from 'node:assert/strict'
const h=await harness(process.argv[2]||'.local/p21/holds')
const raw=readCase('research/opensource/cut21/clip.json').body
const c=raw.rules.config,make=await factory(c)
function handover(shift){
  const runs=structuredClone(raw.runs);runs.at(-1)[1]+=shift
  const track=kit.track(make(c))
  const s=run(c,track.scene,runs).s
  assert.equal(s.holding,true)
  const saved=track.pin(make,c)
  assert.equal(saved.count,raw.cut+shift)
  assert.deepEqual(saved.s,s)
  assert.deepEqual(saved.point.runs,runs)
  const idle=kit.open(make,c,saved.point).scene
  idle.step(1/60,kit.frame(0))
  assert.equal(idle.snapshot().status,shift===1?'won':'lost')
  return {point:saved.point,naive:idle.snapshot().status}
}
function info(){
  const root=document.querySelector('.zcplay')
  return [root.dataset.state,root.dataset.align||'-',root.querySelector('[data-score]').textContent]
}
const click='[data-start]'
const s=JSON.stringify
let error
try{
  for(const shift of [0,1]){
    const {point,naive}=handover(shift)
    const form=(key,value)=>'<script type="application/json" id="zc-'+key+'">'+s(value)+'</script>'
    const game=await reopenPortable('<!doctype html>'+form('config',c)+form('baton',point))
    const f='hold-'+(raw.cut+shift)+'.html'
    h.save(f,game.html)
    const page=await h.open(pathOf(h.path(f)),390,844)
    await page.locator(click).waitFor()
    const ready=['ready','action','2 / 3']
    assert.deepEqual(await page.evaluate(info),ready)
    await page.locator(click).focus()
    await page.keyboard.press('ArrowLeft')
    await page.evaluate(()=>document.querySelector('[data-start]').click())
    await page.evaluate(frames,120)
    assert.deepEqual(await page.evaluate(info),ready)
    await h.shot(page,'before-'+shift)
    await page.keyboard.down('Space')
    await page.evaluate(frames,1)
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
    await page.keyboard.up('Space')
    await page.evaluate(frames,60)
    assert.deepEqual(await page.evaluate(info),['paused','action','2 / 3'])
    const start=page.locator(click)
    await start.focus()
    await page.keyboard.down('Space')
    await page.evaluate(frames,2)
    await page.keyboard.up('Space')
    await page.evaluate(frames,1)
    const won=['won','-','3 / 3']
    assert.deepEqual(await page.evaluate(info),won)
    await h.shot(page,'after-'+shift)
    await page.locator('[data-baton=again]').click()
    assert.deepEqual(await page.evaluate(info),ready)
    const session=await page.context().newCDPSession(page)
    const touch=async(type,point)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]})
    const down=async()=>{
      await start.scrollIntoViewIfNeeded()
      const b=await start.boundingBox()
      await touch('touchStart',{x:b.x+b.width/2,y:b.y+b.height/2,id:1})
      assert.equal((await page.evaluate(info))[0],'playing')
    }
    await down()
    await touch('touchCancel')
    await page.evaluate(frames,80)
    assert.deepEqual(await page.evaluate(info),['paused','action','2 / 3'])
    await down()
    await page.evaluate(frames,2)
    await touch('touchEnd')
    await page.evaluate(frames,2)
    assert.deepEqual(await page.evaluate(info),won)
    await page.locator('[data-baton=again]').click()
    await page.locator(click).focus()
    await page.keyboard.down('Space')
    await page.keyboard.up('Space')
    await page.evaluate(frames,1)
    assert.equal((await page.evaluate(info))[0],naive)
    h.report.checks.push({tick:raw.cut+shift,contact:'simulated',naive,passiveTicks:120,pausedTicks:60,cancelledTicks:80,keyboard:won,contactResult:won,releaseNow:naive})
    await page.close()
  }
}catch(e){error=e}
finally{await h.close(error)}
