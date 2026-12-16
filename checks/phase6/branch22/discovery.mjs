// Replay the failed first-use handoff independently. No saved state is injected.
// A teammate's recommendation and the viewer's exact frame must remain distinct.
import {harness,pathOf,local} from '../cut21/browser.mjs'
import {lookup} from '../../../studio/highlights/model.mjs'
import {takeOver} from '../../../studio/highlights/takeover.mjs'
import {starts} from '../../../studio/highlights/portable/choice/start.mjs'
import {factory} from '../../phase5c/playback.mjs'
import {kit,readCase} from './cases.mjs'
import assert from 'node:assert/strict'
const {open,fit,close,capture,report,shot}=await harness(process.argv[3]||'.local/p22/pass-a')
const href=process.argv[2]==='kit'?pathOf(process.argv[4]+'/index.html'):local+'/studio/highlights/'
const key='clip-110',card=lookup.get(key),create=await factory(card.config)
const film=readCase('studio/highlights/season20/timeline.json')
let err
try{
  for(const [pathway,width] of [['selected',390],['suggested',320],['restart',1260]]){
    const p=await open(href+'?clip='+key,width,844,false)
    await p.waitForFunction(()=>document.querySelector('#media')?.readyState>=2)
    if(!await p.locator('#media').evaluate(v=>v.paused))await p.locator('#toggle').click()
    await p.locator('#scrub').evaluate(el=>{el.value='884';el.dispatchEvent(new Event('input',{bubbles:true}))})
    await p.waitForFunction(()=>{const v=document.querySelector('#media');return v.currentTime>3.5&&!v.seeking&&v.paused})
    const seconds=await p.locator('#media').evaluate(v=>v.currentTime)
    const original=takeOver(create,card,film,seconds),s=original.scene.snapshot()
    assert.deepEqual([s.score,s.coins,s.goods],[2,13,0])
    await p.locator('#take').click()
    await p.locator('#pass-cut').waitFor()
    const area=p.locator('#playbox')
    assert.equal(+await p.locator('#stage').getAttribute('data-tick'),original.tick)
    assert.match(await p.locator('#pass-cut').innerText(),/2\/5/)
    assert.match(await p.locator('#from-cut').innerText(),/推荐起点.*1\/5/)
    assert(await p.locator('#carry-play').isHidden())
    await fit(p,'#playbox')
    await shot(p,'before-'+pathway)
    await p.locator({selected:'#pass-cut',suggested:'#from-cut',restart:'#after'}[pathway]).click()
    await p.locator('#player [data-start]').waitFor({state:'attached'})
    assert(!p.url().includes('step1-'))
    const score=parseInt(await p.locator('#player [data-score]').innerText())
    const expected={selected:2,suggested:1,restart:0}[pathway]
    assert.equal(score,expected)
    await fit(p,'#player')
    await shot(p,'workbench-'+pathway)
    const send=pathway!=='restart'
    if(send)await p.getByRole('button',{name:'从这一步出题',exact:true}).first().click()
    const file=await capture(p,send?'[data-invite=save]':'#portable',pathway+'.html')
    assert(!file.take);assert.equal(Boolean(file.point),send)
    assert.equal(Boolean(file.ticket),send)
    if(pathway==='suggested')assert.deepEqual(file.point,starts[key].point)
    if(pathway==='selected'){
      const received=kit.open(create,card.config,file.point)
      assert.equal(received.count,original.tick)
      assert.deepEqual(received.s,s)
    }
    await p.close()
    const guest=await open(file.url,width,844,false)
    await guest.locator('#game [data-start]').waitFor()
    assert.equal(parseInt(await guest.locator('#game [data-score]').innerText()),expected)
    await fit(guest,'#game')
    await shot(guest,'received-'+pathway)
    const plain=await capture(guest,'#download',pathway+'-plain.html')
    assert(!plain.ticket&&!plain.point&&!plain.take)
    if(pathway==='selected'){
      for(const k of ['接手这一步','向左','向左','确认','确认','向右','确认','确认','向右','向上','确认']){
        await guest.getByRole('button',{name:k,exact:true}).first().tap()
        await guest.waitForTimeout(270)
      }
      await guest.getByText(/小挑战完成/).first().waitFor()
      assert.equal(parseInt(await guest.locator('#game [data-score]').innerText()),3)
      await shot(guest,'complete')
    }
    report.checks.push({pathway,width,seconds,tick:original.tick,source:[s.score,s.coins,s.goods],score,point:file.point?.end||null,ticket:file.ticket?.key||null,clean:true,challengePlayed:pathway==='selected'})
    await guest.close()
    console.log(pathway,width,score)
  }
}catch(e){err=e}finally{await close(err)}
