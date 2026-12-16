import {harness,act,frames,pathOf,local,sha} from '../cut21/browser.mjs'
import {item,dirs} from './cases.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {digest} from '../../phase5/common.mjs'
const mode=process.argv[2]||'web'
const desk=mode==='web'?local+'/studio/forge/':mode==='kit'?pathOf(process.argv[4]||'.local/p22/dist-a/造场-离线工作台.html'):null
const {open,capture,load,fit,close,shot,report,path,save}=await harness(process.argv[3]||'.local/p22/journey-'+mode)
const sym=k=>'[data-take="'+k+'"]'
const watch='dialog.zc-take[open]'
function windowState(){
  const root=document.querySelector('.zcplay')
  let mark=0
  const ar=root.querySelector('canvas').getContext('2d').getImageData(0,0,960,540).data
  for(let i=0;i<ar.length;i+=44)mark=Math.imul(mark^ar[i]^ar[i+1]<<8^ar[i+2]<<16,16777619)
  const pixels=[]
  for(let y=4;y<540;y+=9)for(let x=4;x<960;x+=10)for(let k=0;k<3;k++)pixels.push(ar[(y*960+x)*4+k])
  return {score:root.querySelector('[data-score]').textContent,mode:root.dataset.state,mark,pixels}
}
const selector='.zcplay [data-start]'
function remounted(a,b){
  assert.equal(a.score,b.score);assert.equal(a.mode,b.mode)
  assert.equal(a.pixels.length,b.pixels.length)
  const errors=a.pixels.map((x,i)=>Math.abs(x-b.pixels[i]))
  const mean=errors.reduce((s,x)=>s+x,0)/errors.length,large=errors.filter(x=>x>12).length
  // Two separately rasterized canvases can differ at antialiased edges.
  // Re-rendering must remain visually near-identical. A paused canvas is exact.
  assert(mean<.25&&large<40,JSON.stringify({mean,large}))
  return {mean,large,channels:errors.length}
}
async function pick(p,at){
  await p.locator('.zc-take .zc-trim input').evaluate((node,at)=>{
    if(+node.min>at||+node.max<at)throw Error([node.min,node.max,at].join('|'))
    node.focus();node.value=String(at)
    node.dispatchEvent(new Event('input',{bubbles:true}));node.dispatchEvent(new Event('change',{bubbles:true}))
    window.advanceDisplay(17)
  },at)
}
let err
try{
  for(let i=0;i<dirs.length;i++){
    const {recipe,host,c,auth,label,cut,same,next,fork,branch,alt,restore,origin}=await item(dirs[i])
    const id=c.engine,one=f=>id+'-'+f
    save(one('recipe.json'),JSON.stringify(recipe))
    save(one('new.html'),host.html)
    const p=await open(desk||pathOf(path(one('new.html'))),i===0?1280:390,860)
    if(desk)await load(p,path(one('recipe.json')))
    await p.locator(selector).first().waitFor({state:'attached'})
    const rendered=await p.evaluate(act,{schedule:auth.schedule})
    assert.equal(rendered.score,auth.s.score+' / '+c.target)
    await p.locator(sym('cut')).click()
    await p.locator(watch).waitFor()
    const snap=await p.evaluate(windowState)
    const latest=p.locator(watch+' [data-end="'+(cut.file.at+cut.count)+'"]')
    if(await latest.count())await latest.click()
    await pick(p,cut.file.at)
    const title=await p.locator(watch+' h2').innerText()
    if(label)assert.equal(title,'片尾 · '+label.headline)
    await fit(p,watch)
    await p.locator(sym('play')).click()
    await p.evaluate(frames,Math.floor(cut.count*.42))
    await p.locator(sym('play')).click()
    const pos=await p.locator('.zc-take-controls input').inputValue()
    assert(+pos>0&& +pos<cut.count)
    await p.evaluate(frames,12)
    assert.equal(await p.locator('.zc-take-controls input').inputValue(),pos)
    assert.deepEqual(await p.evaluate(windowState),snap)
    await shot(p,one('cut'))
    const shared=await capture(p,sym('go'),one('shared.html'))
    assert.deepEqual(shared.take,cut.file)
    assert(!shared.point&&!shared.ticket)
    await p.locator(sym('close')).click()
    assert.deepEqual(await p.evaluate(windowState),snap)
    const plain=await capture(p,desk?'#portable':'#download',one('plain.html'))
    assert(!plain.take&&!plain.point&&!plain.ticket)
    await p.close()
    const phone=await open(shared.url,390,844)
    await phone.locator(sym('watch')).waitFor()
    const base=await phone.evaluate(windowState)
    assert.equal(base.mode,'ready');assert.equal(base.score,cut.before.score+' / '+c.target)
    await fit(phone,'#game')
    await shot(phone,one('received'))
    await phone.locator(sym('watch')).tap()
    await phone.locator(sym('play')).tap()
    await phone.evaluate(frames,cut.count+5)
    assert.equal(await phone.locator(watch).getAttribute('data-replay'),'ended')
    assert.equal(await phone.locator(sym('points')).innerText(),auth.s.score+' / '+c.target)
    await shot(phone,one('end'))
    assert.deepEqual(await phone.evaluate(windowState),base)
    await phone.locator(sym('play')).tap()
    await phone.evaluate(frames,25)
    await phone.locator(sym('go')).tap()
    await phone.locator(selector).waitFor()
    const firstFrame=remounted(await phone.evaluate(windowState),base)
    await phone.locator(sym('watch')).tap()
    const track=phone.locator('.zc-take-controls input')
    await track.evaluate((e,t)=>{e.value=t;e.dispatchEvent(new Event('input'))},fork)
    await fit(phone,watch)
    await shot(phone,one('rewind'))
    await phone.locator(sym('here')).tap()
    const beforeTrial=await phone.evaluate(windowState)
    assert.equal(beforeTrial.score,origin.score+' / '+c.target)
    assert.equal(beforeTrial.mode,'ready')
    const trial=await phone.evaluate(act,{schedule:alt.schedule})
    assert.equal(trial.score,next.s.score+' / '+c.target)
    const comparison=await phone.locator('.zc-rival').innerText()
    assert(comparison.includes('原片')&&comparison.includes('你')&&comparison.includes('同一刻'),comparison)
    const outcome=await phone.locator('.zc-take-strip b').innerText()
    assert.equal(outcome,branch.headline)
    assert(comparison.includes(branch.detail),comparison)
    assert(comparison.includes('片中 '+(fork/60).toFixed(2)+' 秒起'))
    await fit(phone,'#game')
    await phone.locator('.zc-rival').scrollIntoViewIfNeeded()
    await shot(phone,one('different'))
    await phone.locator(sym('retry')).tap()
    const retryFrame=remounted(await phone.evaluate(windowState),beforeTrial)
    const repeat=await phone.evaluate(act,{schedule:restore.schedule})
    assert.equal(repeat.score,same.s.score+' / '+c.target)
    const matched=await phone.locator('.zc-take-strip b').innerText()
    assert(matched.includes('相同'),matched)
    assert(!await phone.locator(sym('cut')).isVisible())
    const clean=await capture(phone,'#download',one('no-forward.html'))
    assert(!clean.take&&!clean.point&&!clean.ticket)
    assert.equal(sha(plain.raw),sha(clean.raw))
    await phone.locator('[data-target="3"]').tap()
    assert.equal(await phone.locator(sym('watch')).count(),0)
    const changed=await capture(phone,'#download',one('newgoal.html'))
    assert(!changed.take&&!changed.point&&!changed.ticket)
    assert.deepEqual(changed.config,{...clean.config,target:3})
    await phone.close()
    const q=await open(changed.url,1280,840)
    await q.locator(selector).waitFor()
    assert.equal((await q.evaluate(windowState)).score,'0 / 3')
    const replay=await q.evaluate(act,{schedule:auth.schedule})
    assert(replay.score!=='0 / 3')
    assert(await q.locator(sym('cut')).isVisible())
    await q.locator(sym('cut')).click()
    const returned=await capture(q,sym('go'),one('response.html'))
    assert(returned.take&&!returned.point&&!returned.ticket&&returned.take.code!==shared.take.code)
    await q.close()
    const r=await open(returned.url,320,690)
    await r.locator(sym('watch')).tap()
    await fit(r,watch)
    await r.locator(sym('play')).tap()
    await r.evaluate(frames,370)
    assert.equal(await r.locator(watch).getAttribute('data-replay'),'ended')
    await r.close()
    if(desk){
      const w=await open(desk,1240,860,false)
      await load(w,path(one('shared.html')))
      await w.locator('iframe').first().waitFor({state:'attached'})
      const embedded=w.frameLocator('iframe').first()
      await embedded.locator(sym('watch')).waitFor()
      assert.match(await w.locator('#return-hint').textContent(),/操作回放.*普通下载/)
      await embedded.locator(sym('watch')).click()
      await embedded.locator(watch).waitFor()
      assert.equal(await embedded.locator(watch+' h2').innerText(),title)
      await embedded.locator(sym('go')).click()
      await w.close()
    }
    delete base.pixels
    const rec={id,mode,fork,branch,firstFrame,retryFrame,recipe:digest(recipe),version:shared.take.code,at:cut.file.at,span:cut.count,base,rendered,trial,repeat,comparison,matched,replay,second:returned.take.code}
    report.checks.push(rec)
    console.log(mode,id,comparison.replaceAll('\n',' '),matched,replay)
  }
}catch(e){err=e}
finally{await close(err)}
