// Obtain a legal first target from public APIs. The browser only receives an actual touch/click.
export async function target(config,gestures){
  const {engine}=config
  const s=(await import('../../../production/forge/'+engine+'/index.mjs')).createScene(config).snapshot()
  const g=gestures(config)
  const coords={
    logic:s.previews?.filter(m=>m.block===null).map(({to:i})=>[152+82*(i%9),140+72*Math.floor(i/9)]),
    story:[[713,474],[247,474]],deck:[[480,332],[199,332],[761,332]],
    idle:[364,596,828,132].map(x=>[x,463]),workshop:[362,598,830,130].map(x=>[x,393]),
    quest:[[713,461],[247,461],[871,462]],settle:[[338,296],[453,296],[223,296]],
    tactics:[[480,210],[575,288],[385,288]],merge:[[439,207],[439,289]],
    collect:[[480,181],[375,181],[480,276],[480,151],[480,157]],
    circuit:[[421,269],[539,269],[480,269]]
  }
  for(const [x,y] of coords[engine]??[])if(g.tap(x,y,s))return [x,y]
  for(let y=150;y<=490;y+=20)for(let x=180;x<=820;x+=20)
    if([[x-12,y-12],[x+12,y-12],[x-12,y+12],[x+12,y+12],[x,y]].every(([u,v])=>g.tap(u,v,s)))return [x,y]
  throw Error('No legal target '+engine)
}
import {geometry} from './measure.mjs'
import {route} from '../../../production/forge/logic/tests/replay.mjs'
import assert from 'node:assert/strict'

const item=(snap,key)=>snap.items.find(i=>i.key===key)
export async function exercise({p,engine,meta,entry,hit,take,wait,state,touch}){
  assert.equal(engine,'logic')
  const g=(await import('../../../production/forge/logic/index.mjs')).createScene(meta.config)
  const score=s=>item(s,'score')?.str
  async function move(key){
    if(touch)await p.locator('[data-key='+key+']').tap({timeout:1900})
    else await p.keyboard.press('Arrow'+key[0].toUpperCase()+key.slice(1))
    await p.waitForTimeout(245)
    g.step(1/60,{[key]:true})
    for(let i=0;i<21;i++)g.step(1/60,{})
  }
  async function restart(snap){
    await hit(item(snap,'start'))
    await wait()
    const next=await p.evaluate(geometry)
    entry['after'+snap.status]={status:next.status,score:score(next),inputs:next.inputs.slice(-1)}
    assert.equal(next.status,'playing')
    assert.equal(score(next),'0 / '+meta.config.target)
  }
  for(const finish of ['lost','won']){
    g.reset()
    const path=route(g.snapshot())
    const trace=entry[finish+'Moves']=[]
    let s=g.snapshot()
    let paused=false
    while(s.status==='playing'&&trace.length<48){
      const key=finish==='lost'&&s.score>0?
        s.previews.find(m=>m.block===null&&m.pushTo==null&&m.activate==null)?.key:path.shift()
      assert.ok(key)
      await move(key)
      s=g.snapshot()
      const actual=await p.locator('[data-score]').textContent()
      trace.push({key,score:actual})
      if(!paused&&s.score>0&&finish==='lost'){
        paused=true
        await hit(item(await p.evaluate(geometry),'pause'))
        const pause=await take('paused')
        assert.equal(score(pause),'1 / '+meta.config.target)
        await hit(item(pause,'start'))
        assert.equal(await state(),'playing')
      }
      if(await state()!=='playing')break
    }
    await p.waitForTimeout(260)
    const snap=await take(finish)
    assert.equal(snap.status,finish)
    assert.equal(score(snap),(finish==='lost'?1:meta.config.target)+' / '+meta.config.target)
    await restart(snap)
  }
  await p.evaluate(()=>document.fullscreenElement?document.exitFullscreen():undefined)
}

