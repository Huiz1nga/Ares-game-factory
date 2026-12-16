import assert from 'node:assert/strict'
import {plan,compact,readRecipe} from '../../../studio/forge/all.mjs'
import {starts} from '../../../studio/highlights/portable/choice/start.mjs'
import {choicesFor} from '../../../studio/highlights/portable/choice/index.mjs'
import {factory} from '../../phase5c/playback.mjs'
import {decodeReturn} from '../../../studio/highlights/portable/return.mjs'
import {readFileSync} from 'node:fs'
import {kit,run,takes} from './cases.mjs'
import {harness,act,frames,local,pathOf} from './browser.mjs'
const mode=process.argv[2]||'web',pfx=mode==='web'?local+'/studio/forge/':pathOf(process.argv[4]||'.local/p21/dist-a/造场-离线工作台.html')
const h=await harness(process.argv[3]||'.local/p21/friction-'+mode)
const inn='checks/phase6/fresh21/run-1797370535717/shop-saved.html'
const source=decodeReturn(readFileSync(inn,'utf8'))
const observed=async p=>p.evaluate(()=>({state:document.querySelector('.zcplay').dataset.state,progress:document.querySelector('[data-score]').textContent,task:document.querySelector('.zc-invite')?.dataset.result}))
async function shop(){
  const v=plan(['east-my-time-at-portia','A1','SKY']),recipe=compact(v),c=v.config,make=await factory(c)
  const f='first-order.json'
  h.save(f,JSON.stringify(recipe,null,2))
  assert.deepEqual(c,source.config)
  const author=await h.open(pfx)
  await h.load(author,h.path(f))
  await author.locator('#player [data-start]').waitFor()
  const replay=run(c,make(c),source.point.runs)
  const a=await author.evaluate(act,{schedule:replay.schedule})
  assert.equal(a.score,'1 / 5')
  await author.locator('[data-baton=pin]').tap()
  assert.equal(await author.locator('[data-invite=open]').innerText(),'从这一步出题')
  await author.locator('[data-invite=open]').tap()
  const q=author.locator('.zc-invite-modal[open]')
  await q.locator('[data-goal=income]').tap()
  await h.shot(author,'shop-next')
  const version=await h.capture(author,'[data-invite=save]','next-order.html')
  assert.deepEqual(version.point,source.point)
  assert.equal(version.ticket.from,source.point.end)
  assert.equal(version.ticket.key,'income')
  assert(!version.take)
  await q.locator('[data-invite=close]').tap()
  assert.equal((await observed(author)).state,'paused')
  assert.equal(await author.locator('.zc-invite').count(),0)
  await author.close()
  const challenge=await h.open(version.url)
  await challenge.locator('.zc-invite').waitFor()
  const initial=await observed(challenge)
  assert.deepEqual(initial,{state:'ready',progress:'1 / 5',task:'ready'})
  assert.match(await challenge.locator('.zc-invite').innerText(),/交完下一单/)
  await h.fit(challenge,'#game')
  await h.shot(challenge,'shop-arrived')
  const start=kit.open(make,c,version.point).s
  assert.equal(start.coins,10)
  const idle=await challenge.evaluate(act,{schedule:[[0,3,50],[0,3,50],[0,3,50]]})
  assert.equal(idle.score,'1 / 5');assert.equal((await observed(challenge)).task,'playing')
  await challenge.locator('[data-invite=again]').tap()
  assert.deepEqual(await observed(challenge),initial)
  const move=dir=>[[dir,4],[0,22]]
  const offer=[...move(1),...move(1),...move(16),...move(2),...move(16),...move(2),...move(16)]
  const next=run(c,kit.open(make,c,version.point).scene,offer)
  assert.equal(next.s.score,2)
  assert(next.s.coins>start.coins)
  await challenge.evaluate(act,{schedule:next.schedule})
  const second=await observed(challenge)
  assert.equal(second.task,'won');assert.equal(second.progress,'2 / 5')
  await h.shot(challenge,'shop-done')
  const plain=await h.capture(challenge,'#download','new-shop.html')
  assert(!plain.ticket&&!plain.point&&!plain.take)
  h.report.checks.push({case:'sales',initial,fromCoins:start.coins,afterCoins:next.s.coins,second,idle})
  await challenge.close()
}
async function short(id,w){
  const source=starts[id],c=readRecipe(source.recipe).config,make=await factory(c)
  const options=choicesFor(c)
  const turn=options.fork.pick(make,c,kit,options.data,source.point)
  const t=await h.open(pfx+'?stage='+id,w,844)
  await t.locator('#player [data-baton=send]').waitFor()
  const alongside=t.locator('[data-invite=alongside]')
  await alongside.waitFor()
  const at=await alongside.boundingBox()
  assert(at&&at.y>=0&&at.y+at.height<=844&&at.height>=42,id+' '+JSON.stringify(at))
  await h.fit(t,'#player')
  await h.shot(t,id+'-tools')
  await alongside.tap()
  const challenge=await h.capture(t,'[data-invite=save]',id+'-challenge.html')
  assert(challenge.ticket&&challenge.ticket.from===source.point.end)
  await t.locator('[data-invite=close]').tap()
  if(['clip-110','clip-111','clip-112','clip-107'].includes(id)){
    assert(!await t.locator('[data-take=cut]').isVisible())
    const next=run(c,turn.at(),turn.tape[1])
    const answer=await t.evaluate(act,{schedule:next.schedule})
    assert.equal(answer.score,next.s.score+' / '+c.target)
    await t.locator('[data-take=cut]').tap()
    await t.locator('dialog.zc-take').waitFor()
    assert.match(await t.locator('.zc-take-bottom p').innerText(),/团队实录/)
    const cut=await h.capture(t,'[data-take=go]',id+'-short.html')
    const total=kit.valid(source.point.runs)
    assert(cut.take&&!cut.point&&!cut.ticket&&cut.take.at>=total)
    const review=takes.read(make,c,kit,cut.take)
    assert(review)
    await t.locator('[data-take=close]').tap()
    const original=await h.capture(t,'[data-baton=send]',id+'-original.html')
    assert(!original.take&&!original.ticket);assert.deepEqual(original.point,source.point)
    const friend=await h.open(cut.url,w,844)
    await friend.locator('[data-take=watch]').tap()
    await friend.locator('[data-take=play]').tap()
    await friend.evaluate(frames,375)
    assert.equal(await friend.locator('.zc-take').getAttribute('data-replay'),'ended')
    await h.shot(friend,id+'-watch')
    await friend.locator('[data-take=go]').tap()
    assert.equal((await observed(friend)).progress,review.before.score+' / '+c.target)
    const plain=await h.capture(friend,'#download',id+'-friend.html')
    assert(!plain.take&&!plain.point&&!plain.ticket)
    await friend.close()
    h.report.checks.push({case:id,width:w,at,challenge:challenge.ticket.key,officialTicks:total,from:cut.take.at,span:review.count,answer})
  }
  await t.close()
}
let error
try{await shop();for(const [n,w] of [[107,390],[110,320],[111,390],[112,360]])await short('clip-'+n,w)}
catch(e){error=e}
finally{await h.close(error)}
