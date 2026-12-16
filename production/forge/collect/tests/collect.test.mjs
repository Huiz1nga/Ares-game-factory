import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as api from '../index.mjs'
import {makeDriver} from './replay.mjs'
import {dt,patterns,worlds,sample,run,matrix} from './audit.mjs'

const create=(params={})=>api.createScene({...sample,...params})
function advance(g,n,keys={}){
  for(let i=0;i<n;i++)g.step(dt,keys)
  return g.snapshot()
}
function at(game,k){
  const {cursor,cols}=game.snapshot()
  const dx=k%cols-cursor%cols,dy=Math.floor(k/cols)-Math.floor(cursor/cols)
  const tap=key=>{game.step(dt,{[key]:true});game.step(dt,{})}
  for(let i=0;i<Math.abs(dx);i++)tap(dx>0?'right':'left')
  for(let i=0;i<Math.abs(dy);i++)tap(dy>0?'down':'up')
  assert.equal(game.snapshot().cursor,k)
  tap('action')
  return game.snapshot()
}
test('零依赖单一导出，构建即得快照，非法参数拒绝，外部修改不污染',()=>{
  const src=readFileSync(new URL('../index.mjs',import.meta.url),'utf8')
  assert.deepEqual(Object.keys(api),['createScene'])
  assert.doesNotMatch(src,/\b(import|fetch|XMLHttpRequest|WebSocket|eval|Function|setInterval|setTimeout|requestAnimationFrame|Date|localStorage|sessionStorage)\b|https?:|Math\.random/)
  for(const [k,v] of [['seed',0],['seed',10000],['seed',.2],['target',1],['difficulty','max'],['pattern','alt'],
    ['world','fire'],['feel','smooth'],['engine','tactics']]){
    assert.throws(()=>create({[k]:v}),/配置有误/)
  }
  for(const pattern of patterns){
    const g=create({pattern}),initial=g.snapshot(),copy=g.snapshot()
    assert.deepEqual(Object.keys(g).sort(),['draw','reset','snapshot','step'])
    assert.equal(initial.tick,0);assert.equal(initial.turn,0);assert.equal(initial.score,0)
    assert.equal(initial.status,'playing');assert.ok(initial.hint.length>4)
    copy.board.fill(null);copy.samples.pop();copy.available.pop();copy.hp=0
    if(copy.request){copy.request.at=200;copy.requests[0].kind='invalid'}
    for(const h of [0,-1,Infinity,NaN])g.step(h,{action:true})
    assert.deepEqual(g.snapshot(),initial)
  }
})
test('移动不消耗爱心，同轴相反抵消，按下沿只确认一次，三档重发时差可见',()=>{
  const travel=[]
  for(const feel of ['weight','flow','snap']){
    const g=create({feel})
    const start=g.snapshot()
    assert.equal(advance(g,4,{left:true,right:true}).cursor,start.cursor)
    const moved=advance(g,24,{right:true})
    travel.push(moved.cursor-start.cursor)
    assert.equal(moved.turn,0);assert.equal(moved.hp,start.hp)
    assert.equal(advance(g,90,{right:true}).cursor,13)
    assert.equal(advance(g,90,{up:true}).cursor,6)
    assert.equal(advance(g,90,{down:true}).cursor,20)
  }
  assert.deepEqual(travel,[1,2,3])
  for(const pattern of patterns){
    const g=create({pattern})
    assert.equal(advance(g,180,{action:true}).turn,1)
    g.reset()
    const idle=advance(g,3600)
    assert.equal(idle.status,'playing');assert.equal(idle.turn,0);assert.equal(idle.score,0)
    assert.equal(idle.hp,idle.maxHp)
  }
})
test('摆放区分横纵与斜角，失配品留在桌面，纠正和挪位不能重复记分',()=>{
  const g=create()
  assert.deepEqual(g.snapshot().request,{kind:'lamp',at:15})
  assert.equal(at(g,15).turn,0)
  const wrong=at(g,9)
  assert.equal(wrong.hp,1);assert.equal(wrong.loose,9);assert.equal(wrong.board[9],'lamp');assert.equal(wrong.score,0)
  const match=at(g,8)
  assert.equal(match.hp,1);assert.equal(match.score,1);assert.equal(match.board[9],null)
  assert.equal(match.board[8],'lamp');assert.equal(match.loose,null)
  assert.equal(at(g,8).event,'lift')
  const invalid=at(g,10)
  assert.equal(invalid.event,'blocked');assert.equal(invalid.hp,1)
  const changed=at(g,14)
  assert.equal(changed.event,'move');assert.equal(changed.board[8],null);assert.equal(changed.board[14],'lamp')
  assert.equal(changed.last.gain,0);assert.equal(changed.score,1)
  assert.deepEqual(changed.request,{kind:'cat',at:6})
  assert.equal(at(g,14).event,'lift');assert.equal(at(g,14).event,'release')
  for(const i of [5,12,11,3])at(g,i)
  const end=g.snapshot()
  assert.equal(end.status,'won');assert.equal(end.decor.length,5)
  assert.equal(end.board.filter(Boolean).length,10)
})
test('同一目标允许多种布置，结果对应真实位置',()=>{
  const a=create(),b=create()
  for(const i of [8,5,12,11,3])at(a,i)
  for(const i of [16,13,20,5,9])at(b,i)
  assert.equal(a.snapshot().status,'won');assert.equal(b.snapshot().status,'won')
  assert.notDeepEqual(a.snapshot().board,b.snapshot().board)
  assert.equal(a.snapshot().hp,b.snapshot().hp)
})
test('收集先露出再配对，锁定格不扣心，原格放回，错配不偷走物品',()=>{
  const g=create({pattern:'pulse'}),init=g.snapshot()
  assert.deepEqual(init.available,[5,6,7,8,9])
  assert.equal(at(g,4).event,'blocked')
  assert.equal(at(g,9).held,'plant')
  assert.equal(at(g,9).selected,null)
  at(g,9)
  const miss=at(g,5)
  assert.equal(miss.hp,1);assert.equal(miss.score,0);assert.deepEqual(miss.board,init.board)
  at(g,9)
  const match=at(g,8)
  assert.deepEqual(match.album,['plant'])
  assert.equal(match.board[9],null);assert.equal(match.board[8],null)
  assert.deepEqual(match.available,[3,4,5,6,7])
  assert.equal(at(g,9).score,1)
  for(const i of [7,5,0,2,4,6,1,3])at(g,i)
  const end=g.snapshot()
  assert.equal(end.status,'won');assert.equal(end.board.filter(Boolean).length,0)
  assert.equal(new Set(end.album).size,5)
})
test('归位只有向对应列交换才有效，正确件锁定，整列完成后清空并可一次收好两列',()=>{
  const g=create({pattern:'switch'}),start=g.snapshot()
  assert.equal(at(g,0).event,'blocked')
  assert.equal(at(g,1).held,'lamp')
  const wrong=at(g,3)
  assert.equal(wrong.hp,1);assert.deepEqual(wrong.board,start.board)
  at(g,1)
  const swap=at(g,2)
  assert.equal(swap.score,0);assert.equal(swap.board[1],'plant');assert.equal(swap.board[2],'lamp')
  assert.equal(at(g,2).event,'blocked')
  for(const k of [7,8,7,6,5,1,3,5,3,9])at(g,k)
  const end=g.snapshot()
  assert.equal(end.last.gain,2);assert.equal(end.status,'won')
  assert.equal(end.board.filter(Boolean).length,0)
  assert.equal(new Set(end.done).size,5)
})
test('三个目标档、难度和种子改变起局、可选范围与操作量',()=>{
  const cards=['easy','normal','hard'].map(difficulty=>create({pattern:'switch',difficulty}).snapshot())
  assert.deepEqual(cards.map(s=>s.hp),[3,2,1])
  assert.deepEqual(cards.map(s=>s.available.length),[5,8,10])
  assert.equal(create({pattern:'pulse',difficulty:'easy'}).snapshot().available.length,10)
  assert.equal(create({pattern:'pulse',difficulty:'hard'}).snapshot().cols,4)
  for(const target of [3,5,7])for(const pattern of patterns){
    const initial=create({pattern,target}).snapshot()
    assert.equal(initial.board.filter(Boolean).length,pattern==='sweep'?target:2*target)
    const distinct=new Set(Array.from({length:50},(_,i)=>create({pattern,target,seed:i+1}).snapshot().board.join(',')))
    assert.ok(distinct.size>=10)
  }
})
test('回放只用公开布尔键，空输入无增长，胜负冻结，重开恢复，四世界同输入结果相同',()=>{
  for(const pattern of patterns)for(const wrong of [false,true]){
    const config={...sample,pattern},g=create({pattern}),initial=g.snapshot()
    const s=run(config,wrong),trace=new Map(s.keys)
    assert.equal(s.status,wrong?'lost':'won')
    const drive=makeDriver(config,wrong)
    for(let i=0;i<s.tick;i++){
      const input=drive(Object.freeze(g.snapshot()),i)
      assert.deepEqual(input,trace.has(i+1)?{[trace.get(i+1)]:true}:{})
      for(const [k,val] of Object.entries(input))assert.ok(['left','right','up','down','action'].includes(k)&&typeof val==='boolean')
      g.step(dt,input)
    }
    const final=g.snapshot()
    assert.equal(final.status,s.status)
    assert.deepEqual(advance(g,70,{left:true,action:true}),final)
    for(const world of worlds){
      const copy=create({pattern,world})
      for(let i=1;i<=s.tick;i++)copy.step(dt,trace.has(i)?{[trace.get(i)]:true}:{})
      assert.deepEqual(copy.snapshot(),final)
    }
    g.reset();assert.deepEqual(g.snapshot(),initial)
  }
})
test('4 世界 × 3 路线 × 3 手感 × 3 难度 × 3 目标 × 3 种子，三组对照',()=>{
  const result=matrix()
  assert.deepEqual(result.unresolved,[])
  for(const k of ['configurations','won','lostOnPurpose','unchangedIdle'])assert.equal(result[k],972)
  for(const report of Object.values(result.five))assert.equal(report.under60,108)
  console.log('五目标回放',JSON.stringify(result.five))
})
