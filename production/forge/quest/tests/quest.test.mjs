import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'
import {idle,makeDriver} from './replay.mjs'

function game(pattern,overrides={}){
  const config={engine:'quest',pattern,feel:'flow',world:'ink',difficulty:'normal',target:5,seed:42,...overrides}
  const g=createScene(config),get=g.snapshot,driver=makeDriver(config)
  function step(input={},count=1){
    for(let i=0;i<count;i++)g.step(1/60,{...idle(),...input})
    return get()
  }
  function until(at,policy=driver,max=4200){
    let s=get()
    for(let i=0;i<max&&!at(s)&&s.status==='playing';i++)s=step(policy(s,s.tick))
    assert.ok(at(s),JSON.stringify({at:String(at),status:s.status,reason:s.reason,tick:s.tick,phase:s.phase}))
    return s
  }
  function select(match){
    const pick=typeof match==='function'?match:o=>o.kind===match
    step()
    const {options,selected}=get()
    const target=options.findIndex(pick)
    assert.ok(target>=0)
    for(let d=target-selected;d!==0;d-=Math.sign(d)){
      step({left:d<0,right:d>0})
      step()
    }
    assert.equal(get().selected,target)
    return step({action:true})
  }
  return {get,step,until,select,reset:g.reset}
}
const run=s=>s.phase==='run',report=s=>s.phase==='report'
const follow=high=>s=>({right:true,action:!!(s.next&&high(s.cursor)&&s.grounded&&s.next.x-s.x<105&&s.next.x-s.x>30)})

test('初始快照独立，非法配置拒绝，长按确认不能连续选和跳，停住不计分',()=>{
  for(const bad of [{seed:0},{seed:10000},{target:4},{world:'sky'},{pattern:'novel'},{difficulty:'auto'},{engine:'x'},{feel:'z'}])
    assert.throws(()=>game('sweep',bad),TypeError)
  for(const pattern of ['sweep','switch','pulse']){
    const a=game(pattern)
    const init=a.get(),copy=a.get()
    copy.team[0].xp=100
    copy.options[0].id=100
    assert.deepEqual(a.get(),init)
    const idle=a.step({},600)
    assert.equal(idle.score,0)
    assert.deepEqual(idle.options,init.options)
    const stay=a.step({action:true},450)
    assert.equal(stay.phase,'run')
    assert.equal(stay.jumps,0)
    assert.equal(stay.cursor,0)
    assert.equal(stay.score,0)
    assert.equal(stay.x,init.x)
    a.reset()
    assert.deepEqual(a.get(),init)
  }
})

test('旅途委托决定同行者、路线、目标、经验和下一站招募',()=>{
  const [a,b]=[game('sweep'),game('sweep')]
  const low=a.select('fruit'),high=b.select('star')
  assert.notEqual(low.active[1].id,high.active[1].id)
  assert.ok(low.mission.fruit>high.mission.fruit&&low.mission.stars<high.mission.stars)
  assert.notDeepEqual(low.nodes,high.nodes)
  assert.ok(low.skills.restore>high.skills.restore&&low.skills.jump<high.skills.jump)
  for(const g of [a,b]){
    assert.equal(g.get().team.length,1)
    const end=g.until(report)
    assert.deepEqual(end.team,end.active)
    assert.equal(end.history[0].decision,end.mission.kind)
    assert.ok(end.team[0].xp===end.stars+1)
    g.until(s=>s.phase==='contract')
  }
  assert.notDeepEqual(a.get().options,b.get().options)
  assert.ok(a.get().team[0].level<b.get().team[0].level)
})

test('同一招募进度，熟搭档首摘双星，新搭档换来更多体力',()=>{
  const [a,b]=[game('switch'),game('switch')]
  for(const g of [a,b]){
    const third=g.until(s=>s.phase==='pair')
    assert.equal(third.team.length,3)
    assert.equal(third.options.length,3)
  }
  const known=a.select(o=>o.skills.link),fresh=b.select(o=>!o.skills.link)
  assert.equal(known.link,1)
  assert.equal(fresh.link,0)
  assert.ok(fresh.maxStamina>known.maxStamina)
  assert.notDeepEqual(known.nodes,fresh.nodes)
  const first=g=>g.until(s=>s.cursor===1)
  assert.equal(first(a).stars,2)
  assert.equal(first(b).stars,1)
  assert.equal(a.get().link,0)
  const second=a.until(s=>s.cursor===2,follow(()=>true))
  assert.equal(second.stars,3)
  const full=b.until(s=>s.phase==='pair'&&s.team.length===4)
  assert.equal(new Set(full.options.map(o=>o.ids.join(','))).size,6)
})

test('最后一位候选和全员合练互斥，等级与备选队伍随之变化',()=>{
  for(const kind of ['drill','recruit']){
    const g=game('switch')
    const prev=g.until(s=>s.phase==='recruit'&&s.team.length===3)
    const after=g.select(kind)
    assert.equal(after.phase,'pair')
    assert.equal(after.options.length,kind==='drill'?3:6)
    for(const member of prev.team)assert.equal(after.team.find(m=>m.id===member.id).xp,member.xp+(kind==='drill'?2:0))
  }
})

test('空中再按才双收，经验、充能、翻山余力和野炊数值真实结转',()=>{
  const a=game('pulse'),b=game('pulse')
  const trained=a.select('train'),rested=b.select('rest')
  assert.equal(trained.experience,0)
  assert.equal(rested.experience,2)
  assert.equal(trained.charges,1)
  assert.equal(rested.charges,0)
  assert.equal(trained.active[1].xp-rested.active[1].xp,2)
  const cast=a.until(s=>s.activated)
  assert.ok(cast.height>0&&cast.charges===0)
  const both=a.until(s=>s.cursor===1),star=b.until(s=>s.cursor===1)
  assert.deepEqual([both.stars,both.fruits,both.casts,both.activated],[1,1,1,false])
  assert.deepEqual([star.stars,star.fruits,star.casts],[1,0,0])
  assert.equal(both.stamina,star.stamina+1)
  const before=a.until(s=>s.cursor===s.nodes.length&&s.phase==='run')
  const end=a.until(report)
  assert.equal(end.stamina,before.stamina-1)
  assert.equal(end.experience,trained.experience+end.stars)
  a.until(s=>s.phase==='supply')
  const full=a.select('rest')
  assert.equal(full.stamina,Math.min(end.stamina+3,full.maxStamina))
  assert.equal(end.experience,full.experience)
})

test('经验不够的训练不会透支，原地改选野炊仍能通关',()=>{
  const g=game('pulse',{difficulty:'easy'})
  const locked=g.until(s=>s.phase==='supply'&&s.options.some(o=>o.kind==='train'&&o.cost>s.experience))
  const rejected=g.select('train')
  assert.equal(rejected.phase,'supply')
  assert.equal(rejected.event,'locked')
  for(const key of ['stamina','experience','charges','history','team'])assert.deepEqual(rejected[key],locked[key])
  g.select('rest')
  assert.equal(g.until(s=>s.status!=='playing').status,'won')
})

test('同一段起跑与松键，三种手感的速度、刹停距离、菜单长按都能实测',()=>{
  const movement=[],brakes=[],repeat=[]
  for(const feel of ['snap','flow','weight']){
    const g=game('switch',{feel})
    g.select('recruit')
    movement.push(g.step({right:true},6).vx)
    const peak=g.step({right:true},17)
    brakes.push(g.step({},23).x-peak.x)
    g.reset()
    const pair=g.until(s=>s.phase==='pair')
    const held=g.step({right:true},23)
    repeat.push((held.selected-pair.selected+3)%3)
    const again=g.step({right:true},5)
    repeat.push((again.selected-pair.selected+3)%3)
  }
  assert.ok(movement[0]>movement[1]&&movement[1]>movement[2])
  assert.ok(brakes[0]<brakes[1]&&brakes[1]<brakes[2])
  assert.deepEqual(repeat,[2,2,1,2,1,1])
})

test('走过分岔再回头，不重复采集；原地跳不能隔空采集',()=>{
  const g=game('sweep')
  const start=g.select('star')
  g.step()
  g.step({action:true},66)
  assert.equal(g.get().cursor,0)
  assert.equal(g.get().x,start.x)
  const got=g.until(s=>s.cursor===1)
  const back=g.step({left:true},38)
  assert.ok(back.x<got.x)
  const cross=g.until(s=>s.x>got.x+5,()=>({right:true}))
  for(const key of ['cursor','stars','fruits','nodes','stamina','score'])assert.deepEqual(cross[key],got[key])
  cross.nodes[0].taken=null
  assert.equal(g.get().nodes[0].taken,'star')
})

test('漏摘、漏果、耗尽三种失败，失败冻结并可重开获胜',()=>{
  for(const [kind,why,difficulty,high] of [
    ['fruit','stars','normal',()=>false],
    ['fruit','fruit','normal',()=>true],
    ['star','energy','hard',()=>true]
  ]){
    const g=game('sweep',{difficulty})
    const initial=g.get()
    g.select(kind)
    const end=g.until(s=>s.status==='lost',follow(high))
    assert.equal(end.reason,why)
    assert.equal(end.score,0)
    assert.deepEqual(end.team,initial.team)
    assert.deepEqual(g.step({right:true,action:true},240),end)
    g.reset()
    assert.deepEqual(g.get(),initial)
    assert.equal(g.until(s=>s.status!=='playing').status,'won')
  }
})

test('最后一处必须摘星而余力仅一，提示起跳，精确用完仍可到站',()=>{
  const g=game('sweep',{difficulty:'hard'})
  g.select('star')
  const gate=g.until(s=>s.cursor===5,follow(i=>i>=2))
  assert.equal(gate.stamina,1)
  assert.equal(gate.stars,3)
  assert.match(gate.advice,/起跳/)
  const end=g.until(report,follow(()=>true))
  assert.equal(end.stamina,0)
  assert.equal(end.score,1)
})

test('三条路线和三种手感均可通关，生效输入重放一致，挂机不续站',()=>{
  for(const pattern of ['sweep','switch','pulse'])for(const feel of ['flow','weight','snap']){
    const g=game(pattern,{feel,target:3,seed:9999})
    const first=g.until(report)
    assert.deepEqual(g.step({},600).history,first.history)
    const finish=g.until(s=>s.status==='won')
    assert.equal(finish.score,3)
    assert.ok(finish.levelUps>0)
    g.reset()
    const again=g.until(s=>s.status==='won')
    assert.deepEqual(again.history,finish.history)
    assert.equal(finish.tick-again.tick,578)
  }
})

test('相对黄色路标提前或延后约 40 像素起跳，都能完成五站',()=>{
  for(const gap of [65,143])for(const pattern of ['sweep','switch','pulse'])
    for(const feel of ['flow','snap','weight'])for(const difficulty of ['normal','hard'])
      for(const seed of [7,86,376,4073,8291]){
        const config={world:'alpine',difficulty,pattern,feel,seed,target:5}
        const g=game(pattern,config),drive=makeDriver(config)
        const final=g.until(s=>s.status!=='playing',(s,tick)=>{
          const input=drive(s,tick)
          if(s.phase==='run'&&s.next&&s.grounded){
            const delta=s.next.x-s.x,need=s.mission.stars-s.stars
            const rest=s.stamina<2&&s.nodes.length-s.cursor>need
            input.action=need>0&&!rest&&delta<=gap&&delta>26
          }
          return input
        })
        assert.equal(final.status,'won',JSON.stringify({config,gap}))
      }
})
