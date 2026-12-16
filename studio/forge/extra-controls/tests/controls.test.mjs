import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {createGestures} from '../index.mjs'
import {firstStep,controlScheme,explainFeel} from '../guidance.mjs'
import {decisionFor} from '../tips.mjs'
import {makeDemo} from '../lens.mjs'
import {engines,patterns,levels,config,drivers,desk,ticket,note,arrow,island,boat,planTap} from './harness.mjs'

const read=p=>readFile(new URL(p,import.meta.url))
function freeze(v){
  if(v&&typeof v==='object'){Object.freeze(v);for(const k of Object.values(v))freeze(k)}
  return v
}

test('单文件手势能随离线外壳封装，无外部引用，原有玩法不启用',async()=>{
  const text=String(await read('../index.mjs'))
  assert.doesNotMatch(text,/\b(import|document|window|fetch|eval|Math\.random|createScene|makeDriver)\b|<\/script/i)
  const module=await import('data:text/javascript;base64,'+Buffer.from(text).toString('base64'))
  assert.deepEqual(Object.keys(module),['createGestures'])
  for(const c of [null,{},config('drive'),config('deduce','unknown'),config('workshop')]){
    for(const f of [createGestures,decisionFor,makeDemo,controlScheme,firstStep])assert.equal(f(c),null)
    assert.equal(explainFeel(c).label,'暂无对照')
  }
  for(const engine of engines)for(const pattern of patterns){
    const c=config(engine,pattern)
    const g=module.createGestures(c)
    assert.deepEqual(Object.keys(g).sort(),['clear','pending','step','tap'])
    const d=desk(c),s=freeze(d.snap())
    const pt=engine==='dispatch'?island(2):ticket(2)
    assert.equal(g.step(s),null)
    assert.ok(g.tap(...pt,s))
    assert.ok(g.pending())
    assert.equal(g.step(s),null)
    assert.deepEqual(d.snap(),s)
  }
})

test('坐标越界、缝隙、背景、悬空控件、跨局属性、异常快照与终局均不发键',()=>{
  for(const engine of engines){
    const {a,snap}=desk(config(engine)),s=snap()
    const aim=engine==='dispatch'?island(1):ticket(1)
    const blanks=engine==='dispatch'?[[318,251],[480,506],[420,400],[72,453],[804,436]]:
      [[325,429],[635,390],[483,167],[802,280],[102,210],[480,286],[300,320]]
    for(const pt of [...blanks,[0,0],[NaN,210],[960,335],[-1,525],[485,540],[undefined,1],[197,Infinity]]){
      assert.equal(a.tap(...pt,s),false)
      assert.equal(a.step(s),null)
    }
    for(const changes of [{status:'lost'},{status:'won'},{mode:'paused'},{score:s.target},{engine:'drive'},
      {world:'dusk'},{feel:'weight'},{seed:2},{difficulty:'hard'},{target:7},{selected:3},{tick:NaN},{pending:true},
      ...engine==='dispatch'?[{crew:[]},{lanes:null},{move:500},{remaining:1/60}]:
        [{settling:1},{errors:null},{lives:0},{options:[]},{proof:null}]]){
      assert.equal(a.tap(...aim,{...s,...changes}),false,JSON.stringify(changes))
      assert.equal(a.pending(),false)
    }
    assert.equal(a.tap(...aim,null),false)
  }
})

test('新点、空点、跳帧、错帧、改题、换物料、手动选位都会取消旧意图',()=>{
  for(const e of engines)for(const kind of ['new','empty','gap','repeat','changed','cancel','manual']){
    const d=desk(config(e,'switch',{feel:'weight'})),a=d.a,s=d.snap()
    const pt=e==='dispatch'?island:ticket
    const dest=(s.selected+1)%3
    assert.ok(a.tap(...pt(dest),s));d.tick(2)
    const t=d.snap()
    assert.equal(t.selected,dest);assert.equal(a.pending(),true)
    if(kind==='new'){
      assert.equal(a.tap(...pt(s.selected),t),true)
      const end=d.tick(22)
      assert.equal(end.selected,s.selected)
      assert.equal(d.keys.filter(([,k])=>k==='action').length,1)
      continue
    }
    if(kind==='cancel')a.clear()
    if(kind==='manual')a.step({...t,selected:s.selected})
    if(kind==='empty')assert.equal(a.tap(2,2,t),false)
    if(kind==='repeat')a.step({...t,tick:t.tick-1})
    if(kind==='gap')a.step({...t,tick:t.tick+3})
    if(kind==='changed'){
      if(e==='dispatch')t.stock[0]++
      else t.options[1].stripes++
      assert.equal(a.step(t),null)
    }
    assert.equal(a.pending(),false)
    d.tick(30)
    assert.deepEqual(d.keys.map(([,k])=>k),['right'])
  }
})

test('每岛屋身和岛牌指向同一目标，改派需要点亮目的地，点驻艇撤一艘',()=>{
  for(const id of [0,1,2])for(const pt of [island(id),[148+323*id,id===1?158:176]]){
    const d=desk(config('dispatch','switch'))
    let s=d.tap(pt)
    assert.equal(s.dispatches,1);assert.equal(s.crew[0].line,id)
    assert.equal(s.crew[0].mode,'flight')
    assert.equal(d.a.tap(...boat(s.crew[0]),s),false)
    d.tap(pt)
    s=d.tick(60)
    assert.equal(s.lanes[id].workers,2)
    const dest=(id+1)%3
    s=d.tap(island(dest))
    assert.equal(s.selected,dest);assert.equal(s.transfers,0)
    assert.equal(s.transferFrom,id)
    s=d.tap(island(dest))
    assert.equal(s.transfers,1);assert.equal(s.lanes[dest].incoming,1)
    s=d.tick(s.transferFlight)
    const previous=s.lanes[id].work
    s=d.tap(boat(s.crew.find(p=>p.line===id)))
    assert.equal(s.recalls,1);assert.equal(s.lanes[id].assigned,0)
    assert.equal(s.available,0)
    assert.equal(d.a.tap(...pt,s),false)
    s=d.tick(s.returnFlight)
    assert.equal(s.available,1);assert.ok(s.lanes[id].work>=previous)
    d.replay()
  }
})

test('不误撤正赶来的艇，不在已结单的岛上补派',()=>{
  const d=desk(config('dispatch'))
  const dest=d.snap().lanes.find(l=>l.need===2).id
  d.tap(island(dest));d.tick(63)
  let s=d.tap(island(dest))
  assert.equal(s.lanes[dest].incoming,1)
  assert.equal(d.a.tap(...boat(s.crew[0]),s),false)
  s=d.tick(198)
  assert.equal(s.score,1)
  assert.equal(s.lanes[dest].ready,false)
  assert.equal(d.a.tap(...island(dest),s),false)
})

test('错票原样扣印泥，印泥耗尽会失败，不屏蔽错误选项',()=>{
  for(const pattern of patterns)for(const difficulty of levels){
    const c=config('deduce',pattern,{difficulty}),d=desk(c)
    const s=d.snap(),pt=planTap(c,s,drivers.deduce(c)(s,1))
    const wrong=((pt[0]-170)/310+1)%3
    for(let i=1;i<=s.maxLives;i++){
      const r=d.tap(ticket(wrong))
      assert.equal(r.errors,i);assert.equal(r.lives,s.maxLives-i)
      assert.equal(r.score,0);assert.equal(r.phase,0)
      assert.deepEqual(r.proof,[-1,-1])
      assert.equal(r.status,i===s.maxLives?'lost':'playing')
    }
    assert.equal(d.a.tap(...pt,d.snap()),false)
    d.replay()
  }
})

test('笔记和箭头只换一步，未完成核对不能送件，盖章过渡不可跨题确认',()=>{
  for(const pattern of patterns){
    const c=config('deduce',pattern),d=desk(c)
    let s=d.tap(note(1))
    assert.equal(s.phase,1);assert.deepEqual(s.proof,[-1,-1])
    assert.equal(d.a.tap(...note(1),s),false)
    s=d.tap(arrow)
    assert.equal(s.phase,2);assert.equal(s.score,0)
    s=d.tap(ticket(s.selected))
    assert.equal(s.phase,0);assert.equal(s.score,0);assert.equal(s.errors,0)
    const driver=drivers.deduce(c)
    for(let k=0;k<3;k++){
      s=d.tap(planTap(c,s,driver(s,s.tick+1)))
      assert.equal(s.score,k===2?1:0)
    }
    assert.ok(s.settling>0)
    assert.equal(d.a.tap(...ticket(0),s),false)
    s=d.tick(s.settling)
    assert.equal(s.score,1);assert.equal(s.phase,0);assert.deepEqual(s.proof,[-1,-1])
    d.replay()
  }
})

test('指引有上下键，按难度解释倒查，手感演示不因换画面或手感偷偷换键',()=>{
  for(const engine of engines)for(const pattern of patterns){
    const c=config(engine,pattern)
    const demo=makeDemo(c),other=makeDemo({...c,world:'dusk',feel:'snap',tempo:'quick'})
    assert.equal(controlScheme(c)[2],true)
    assert.deepEqual(Object.keys(decisionFor(c)),['prompt','move','cost','alternative'])
    for(const t of [-1,0.5,demo.frames,NaN,Infinity])assert.deepEqual(demo.keys(t),{})
    for(let t=0;t<demo.frames;t++)assert.deepEqual(demo.keys(t),other.keys(t))
    assert.ok(explainFeel({...c,tempo:'strike'}).limit.includes('不加分'))
    assert.equal(explainFeel({...c,tempo:'fixed'}).label,'暂无对照')
  }
  assert.match(firstStep(config('deduce','pulse',{difficulty:'hard'})),/倒查/)
  assert.doesNotMatch(firstStep(config('deduce','pulse',{difficulty:'normal'})),/倒查/)
})

test('留存浏览器二进制证据与点按适配器一致',async()=>{
  const proof=JSON.parse(await read('../evidence/browser.json'))
  const hash=async p=>createHash('sha256').update(await read(p)).digest('hex')
  assert.equal(proof.hashes.gestures,await hash('../index.mjs'))
  assert.equal(proof.games.length,12);assert.equal(proof.shots.length,12)
  assert.deepEqual(proof.errors,[])
  for(const item of proof.shots)assert.equal(item.sha256,await hash('../evidence/'+item.name))
})

test('点屋身和港牌之间也能派艇，岛与岛之间保持空白',()=>{
  for(const pattern of patterns){
    const c=config('dispatch',pattern)
    const {snap}=desk(c)
    const s=snap()
    for(const [x,y] of [[157,224],[480,206],[803,224]]){
      for(let b=-20;b<=10;b++){
        const g=createGestures(c)
        assert.equal(g.tap(x,y+b,s),true,pattern+' '+x+' '+(y+b))
      }
    }
    const g=createGestures(c)
    for (const x of [301,318,337,632,647,660])assert.equal(g.tap(x,235,s),false)
  }
})
