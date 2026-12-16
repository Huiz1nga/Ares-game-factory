// Reopen every recorded ending in a browser with the network disabled. Rerun the
// original steering with keyboard events, then inspect the independent comparison.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {harness,pathOf,act} from './browser.mjs'
import {read} from './draw.mjs'
const home=process.argv[2]||'.local/p21/cut100',out=process.argv[3]||'.local/p21/screen100'
const {open,close,fit,report,shot,save}=await harness(out)
const list=read('codec.json').checks
let p,err
report.scope='Internal offline browser. First displayed author answer is simulated only on blocked rows. All controls replayed with a virtual animation clock.'
try{
  for(const x of list){
    const url=pathOf(join(home,x.n+'.html')),width=[320,390,1300][(x.n-1)%3]
    if(!p)p=await open(url,width,845)
    else{
      await p.setViewportSize({width,height:845})
      await p.goto(url,{waitUntil:'load'})
    }
    const run=JSON.parse(readFileSync(join(home,x.n+'.json'),'utf8'))
    assert.equal(run.tag,x.fingerprint)
    const t={n:x.n,cohort:x.cohort,rule:x.rule,width}
    try{
      await p.locator('[data-take=watch]').waitFor()
      const start=await p.locator('#game [data-score]').innerText()
      assert.equal(parseInt(start),x.first)
      await p.locator('[data-take=watch]').click()
      await fit(p,'.zc-take[open]')
      const receipt=await p.evaluate(()=>{
        const film=document.querySelector('.zc-take[open]'),range=film.querySelector('.zc-take-controls input')
        const go=pos=>{range.value=pos;range.dispatchEvent(new Event('input',{bubbles:true}))}
        const ctx=film.querySelector('canvas').getContext('2d')
        const pixels=()=>ctx.getImageData(0,0,960,540).data
        const initial=pixels();go(range.max);const end=pixels(),score=film.querySelector('[data-take=points]').textContent
        go(0)
        const back=pixels()
        let sum=0,changed=0,peak=0,animated=0
        for(let i=0;i<back.length;i+=4){
          let max=0
          for(let j=i;j<i+3;j++){
            const delta=Math.abs(initial[j]-back[j])
            max=Math.max(max,delta);sum+=delta
            if(initial[j]!==end[j])animated++
          }
          peak=Math.max(max,peak)
          if(max>12)changed++
        }
        return {score,n:+range.max,animated:!!animated,rewind:{mean:sum/(960*540*3),changed,peak}}
      })
      assert.equal(receipt.n,x.duration);assert.equal(parseInt(receipt.score),x.last)
      assert.equal(start,await p.locator('#game [data-score]').innerText())
      await p.locator('[data-take=go]').click()
      const trial=await p.evaluate(act,{schedule:run.schedule})
      const display=await p.locator('.zc-rival').innerText()
      const same=await p.locator('.zc-take-strip b').innerText()
      Object.assign(t,{start,receipt,trial,comparison:display,same})
      assert.match(display,/同一刻[\s\S]*原片/)
      assert.match(same,/显示的结果相同/)
      assert.equal(trial.state,'won')
      await fit(p,'#game')
      await p.locator('[data-take=retry]').click()
      assert.equal(start,await p.locator('#game [data-score]').innerText())
      t.checked=true
    }catch(e){
      t.failure=e.message.slice(0,140)
      if(report.checks.filter(x=>x.failure).length<5)await shot(p,'fault-'+x.n)
    }
    report.checks.push(t)
    if(x.n%10===0){
      console.log('records',x.n,'checks',report.checks.filter(x=>x.checked).length)
      save('progress.json',JSON.stringify(report))
    }
  }
  const broken=report.checks.filter(x=>!x.checked)
  if(broken.length)console.log(broken.slice(0,3))
  assert.equal(broken.length,0)
  await p.close()
}catch(e){err=e}finally{await close(err)}
