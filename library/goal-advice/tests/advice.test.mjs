import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {goalsFor} from '../../../production/goals/index.mjs'
import {makeDriver as buildDeck} from '../../../production/forge/deck/tests/replay.mjs'
import {explainGoal} from '../index.mjs'
import {configs,create,play,dt} from './routes.mjs'

const forCode=id=>configs.find(c=>c.engine+'.'+c.pattern===id)
function table(code){
  const game=create(forCode(code),true)
  const s=()=>game.snapshot()
  const wait=(n=1)=>{for(let i=0;i<n;i++)game.step(dt,{});return s()}
  const press=(k='action',n=18)=>{game.step(dt,{[k]:true});return wait(n-1)}
  const until=fn=>{
    for(let n=0;n<2400&&s().status==='playing';n++){
      if(fn(s()))return s()
      wait()
    }
    assert.fail('未到达目标状态 '+code)
  }
  return {s,press,wait,until}
}
function collect(code,observe,advanced=true){
  const samples=[]
  const {s}=play(forCode(code),advanced,(a,key,b,t)=>observe(a,b,samples,key,t))
  assert.equal(s.status,'won')
  assert.ok(samples.length,code+' 未触发')
  return samples
}

test('仅覆盖已有进阶目标。无需 DOM，普通局可预览，不改变配置',async()=>{
  const source=await readFile(new URL('../index.mjs',import.meta.url),'utf8')
  assert.doesNotMatch(source,/\b(?:document|window|fetch|import|eval)\b/)
  const mod=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
  assert.deepEqual(Object.keys(mod),['explainGoal'])
  const engines='aim circuit collect deck deduce dispatch drive duel fly harvest idle jump logic merge pulse quest settle sport stealth story survive tactics traverse workshop'.split(' ')
  for(const target of [3,5,7,undefined]){
    let n=0
    for(const engine of engines)for(const pattern of ['sweep','switch','pulse']){
      const c=Object.freeze({engine,pattern,target}),goal=goalsFor(c),advice=mod.explainGoal(c)
      if(!goal){assert.equal(advice,null);continue}
      n++
      assert.deepEqual(Object.keys(advice),['base','extra','tip','example'])
      assert.deepEqual(explainGoal({...c,challenge:'decision'}),advice)
      for(const v of Object.values(advice))assert.ok(v.trim()&&v.length<=36,v)
      advice.base=''
      assert.ok(explainGoal(c).base)
    }
    assert.equal(n,11)
  }
  for(const c of [null,undefined,{},false,{engine:'deck',pattern:'foo'},...[0,null,4,6,'5',8].map(target=>({engine:'idle',pattern:'switch',target}))])
    assert.equal(explainGoal(c),null)
})

test('伐木、锯板与发货。两板大单仍只记一分，建仓另耗两木',()=>{
  const events=collect('workshop.sweep',(a,b,out)=>{
    if(a.serial===b.serial)return
    if(b.event==='sold'&&a.order.premium){
      assert.equal(a.goods-b.goods,2)
      assert.equal(b.score-a.score,1)
      out.push('big')
    }
    if(b.event==='expanded'){
      assert.equal(a.raw-b.raw,2);out.push('expand')
    }
  })
  assert.ok(events.includes('big')&&events.includes('expand'))
})

test('出售看预算。低预算报高价不耗货，换客确实扣四秒',()=>{
  const {press,s}=table('workshop.switch')
  press();press('right');press();press('right')
  assert.equal(s().order.budget,4)
  const before=press('up')
  const after=press()
  assert.equal(after.event,'rejected');assert.equal(before.goods,after.goods)
  assert.equal(after.penalty-before.penalty,4)
  assert.equal(after.order.budget,7)
  press('up')
  assert.equal(press().revenue,7)
  const deals=collect('workshop.switch',(a,b,out)=>{
    if(b.score>a.score)out.push([a.order.budget,a.order.listed])
  },false)
  assert.deepEqual([...new Set(deals.map(([budget,price])=>budget+'-'+price))].sort(),['4-4','7-4'])
})

test('精酿花费不倒扣销售额，每杯另奖两币',()=>{
  const events=collect('workshop.pulse',(a,b,out)=>{
    if(a.serial===b.serial)return
    if(b.event==='expanded'){
      assert.equal(a.coins-b.coins,6);assert.equal(a.revenue,b.revenue);out.push('upgrade')
    }
    if(b.event==='sold'&&a.level){
      assert.equal(b.revenue-a.revenue,a.order.listed+2*a.order.units);out.push(a.order.units===2?'big':'small')
    }
  })
  assert.ok(events.includes('upgrade')&&events.includes('big'))
})

test('同一张红牌，满能才得到额外三点灯光',()=>{
  const a=table('deck.sweep'),b=table('deck.sweep')
  const choose=(desk,suit)=>{
    const {selected,hand}=desk.s(),id=hand.findIndex(v=>v.suit===suit)
    if(selected!==id)desk.press((id-selected+3)%3===1?'right':'left')
  }
  choose(a,2)
  const early=a.press()
  b.press();choose(b,1);b.press('down');b.press()
  assert.equal(b.s().energy,5)
  choose(b,2)
  const full=b.press()
  assert.equal(early.last.name,full.last.name);assert.equal(full.last.bonus,3)
  assert.equal(full.generated-early.generated,3)
  assert.equal(full.bursts,1);assert.equal(early.bursts,0)
})

test('选牌的加牌、替换和无旧牌回退确实分开计数',()=>{
  const first=collect('deck.switch',(a,b,out)=>{
    if(a.phase==='draft'&&b.phase==='play')out.push([a.add,b.event])
  })
  assert.deepEqual(first[0],[true,'add'])
  const c=forCode('deck.switch'),g=create(c,true),pick=buildDeck(c)
  let s=g.snapshot(),actions=[]
  for(let t=0;t<3000&&s.status==='playing';t++){
    let k=pick(s,t)
    if(s.phase==='draft'){
      const i=s.offers.findIndex(o=>o.suit===2)
      k=s.pending||s.move||s.age<.42?{}:s.selected!==i?{right:true}:s.add?{up:true}:{action:true}
    }
    g.step(dt,k);const next=g.snapshot()
    if(s.phase==='draft'&&next.phase==='play')actions.push([!!s.offers[s.selected].replace,next.event])
    s=next
  }
  assert.deepEqual(actions.slice(0,3),[[true,'swap'],[true,'swap'],[false,'add']])
})

test('绿蓝红三张依次打出加灯光。中间回收会断连',()=>{
  const a=table('deck.pulse'),b=table('deck.pulse')
  const turn=(desk,suit)=>{
    const cur=desk.s(),index=cur.hand.findIndex(card=>card.suit===suit)
    desk.press((index-cur.selected+3)%3===1?'right':'left')
  }
  for(const desk of [a,b]){
    assert.equal(desk.press().chain,1)
    turn(desk,1)
  }
  assert.equal(a.press().last.bonus,1)
  turn(a,2)
  const finish=a.press()
  assert.equal(finish.last.bonus,3);assert.equal(finish.chains,1)
  b.press('down')
  assert.equal(b.press().chain,0);assert.equal(b.s().event,'recycle')
})

test('双产按额外入炉数计。只剩一格时增产为零',()=>{
  const yields=collect('idle.sweep',(a,b,out)=>{
    if(a.serial!==b.serial&&b.event==='double')assert.equal(b.amount,8)
    if(a.double&&b.refined>a.refined){
      const slots=a.capacity-a.crystals-a.cargo.filter(v=>v.type==='crystal').reduce((x,v)=>x+v.units,0)
      assert.equal(b.produced-a.produced,Math.min(2,slots));out.push(b.produced-a.produced)
    }
  })
  assert.ok(yields.includes(1)&&yields.includes(2))
})

test('择价出售的两笔实际成交能把均价从 4 拉到 5',()=>{
  const {press,until}=table('idle.switch')
  assert.equal(press().event,'quarry')
  press('right');press('right')
  for(const price of [4,6]){
    until(s=>s.crystals&&s.price===price&&s.nextPriceIn>.33)
    assert.equal(press().amount,price)
  }
  const result=until(s=>s.sold===2)
  assert.equal(result.income,10);assert.equal(result.goal.complete,true)
})

test('平均消耗只认已释放的蓄力。四格再五格正好达线',()=>{
  const {press,until,s}=table('idle.pulse')
  for(let i=0;i<4;i++)press()
  press('right');press()
  assert.equal(s().bursts,1);assert.equal(s().charge,0)
  press('left')
  for(let i=0;i<5;i++)press()
  assert.equal(s().goal.complete,false);assert.match(s().goal.progress,/已用 4\//)
  press('right');until(v=>v.available[1]);press()
  assert.equal(s().bursts,2);assert.equal(s().taps-s().charge,9)
  assert.equal(s().goal.complete,true)
})

test('老搭档再到站才涨默契，首颗星翻倍。新搭档单独累计',()=>{
  const picked=collect('quest.switch',(a,b,out)=>{
    if(a.phase==='run'&&b.stars>a.stars&&!a.stars)out.push(b.stars)
  })
  assert.equal(picked[0],1);assert.ok(picked.slice(1).every(x=>x===2))
  const other=play(forCode('quest.switch'),false).s
  assert.ok(other.history.every(h=>h.bond===1))
})

test('接力送信看首尾和结局两人心数。回信改口确实消耗次数且撤销试选',()=>{
  const {press,s}=table('story.sweep')
  const start=s();press();press('left')
  assert.equal(s().options[s().selected].label,'改口')
  const again=press()
  assert.equal(again.revisions,start.revisions-1)
  assert.deepEqual(again.committed,start.committed);assert.equal(again.score,0)
  const end=play(forCode('story.sweep'),true).s
  assert.equal(end.people[end.history[0].actor],'阿柚')
  assert.equal(end.people[end.history.at(-1).actor],'小砚')
  assert.ok(Math.min(end.committed.fox,end.committed.owl)>=2)
})
