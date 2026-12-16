import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createScene} from '../index.mjs'
import {controls,play} from './replay.mjs'

const worlds=['alpine','dusk','neon','ink']
const patterns=['sweep','switch','pulse']
const feels=['snap','flow','weight']
const difficulties=['easy','normal','hard']
const cfg={engine:'jump',world:'alpine',feel:'flow',pattern:'sweep',seed:173,target:5,difficulty:'normal'}
function step(scene,inputs={},frames=1){
  for(let i=0;i<frames;i++)scene.step(1/60,inputs)
  return scene.snapshot()
}

test('模块独立。初始状态、零时间、外部快照修改、越界失败和重置',()=>{
  const source=readFileSync(new URL('../index.mjs',import.meta.url),'utf8')
  assert.equal((source.match(/export /g)||[]).length,1)
  assert.doesNotMatch(source,/\b(import|eval|fetch|window|document|XMLHttpRequest|WebSocket|Math\.random|setTimeout|setInterval|Date)\b/)
  const game=createScene(Object.freeze({...cfg}))
  assert.deepEqual(Object.keys(game).sort(),['draw','reset','snapshot','step'])
  const start=game.snapshot()
  assert.equal(start.status,'playing')
  assert.equal(start.tick,0)
  assert.equal(start.score,0)
  game.step(0,{right:true,action:true})
  game.snapshot().platforms.pop()
  assert.deepEqual(game.snapshot(),start)
  assert.equal(step(game,{},300).x,start.x)
  for(const input of [{right:true},{left:true}]){
    const fail=step(game,input,180)
    assert.equal(fail.status,'lost')
    assert.equal(fail.score,0)
    assert.deepEqual(step(game,{action:true},32),fail)
    game.reset()
    assert.deepEqual(game.snapshot(),start)
  }
})

test('左右反向和松开制动。相同输入表现出三档加速与惯性',()=>{
  const rows=feels.map(feel=>{
    const game=createScene({...cfg,feel})
    const speed=step(game,{right:true},5).vx
    const x=step(game,{right:true},12).x
    const stopped=step(game,{},20)
    assert.equal(stopped.vx,0)
    assert.ok(stopped.grounded)
    assert.ok(step(game,{left:true},6).vx<0)
    return {feel,speed,slide:Math.round(stopped.x-x)}
  })
  assert.ok(rows[0].speed>rows[1].speed&&rows[1].speed>rows[2].speed)
  assert.ok(rows[0].slide<rows[1].slide&&rows[1].slide<rows[2].slide)
  console.log('第5帧速度与松开滑行距离',rows)
})

test('短按 3 帧与完整跳高不同，方向上等价，持续按住不会自动二跳',()=>{
  for(const feel of feels){
    function height(hold,key){
      const game=createScene({...cfg,feel})
      const ground=game.snapshot().y
      let h=0
      for(let i=0;i<120;i++){
        const s=step(game,{[key]:i<hold})
        h=Math.max(h,ground-s.y)
        assert.equal(s.jumps,1)
      }
      assert.equal(game.snapshot().y,ground)
      assert.equal(game.snapshot().landings,1)
      return Math.round(h)
    }
    const tap=height(3,'action'),full=height(120,'action')
    assert.equal(height(120,'up'),full)
    assert.ok(tap>35&&tap<80&&full>130&&full<160)
    console.log(feel,'短按/长按高度',tap,full)
  }
})

test('离台宽限、过期拒绝、提前按跳和空中重复输入',()=>{
  for(const feel of feels)for(const difficulty of difficulties){
    const scene=createScene({...cfg,feel,difficulty})
    const walkOff=()=>{
      for(let i=0;i<60;i++)if(!step(scene,{right:true}).grounded)return
      assert.fail('没有离开起始台')
    }
    walkOff()
    step(scene,{},2)
    const late=step(scene,{action:true})
    assert.equal(late.jumpKind,'coyote')
    assert.ok(late.vy<0)
    scene.reset()
    walkOff()
    step(scene,{},13)
    assert.equal(step(scene,{up:true}).jumps,0)
    scene.reset()
    const ground=scene.snapshot().y
    step(scene,{up:true},17)
    step(scene)
    assert.equal(step(scene,{up:true}).jumps,1)
    let s=step(scene)
    while(s.y<ground-22&&s.tick<90)s=step(scene)
    assert.equal(s.grounded,false)
    assert.equal(s.jumps,1)
    const buffered=step(scene,{action:true},4)
    assert.equal(buffered.jumps,2)
    assert.equal(buffered.landings,1)
    assert.equal(buffered.jumpKind,'buffer')
    assert.ok(buffered.vy<0)
  }
})

test('三种地形、难度和种子改变布局，画面与手感不改变碰撞面',()=>{
  const pads=patch=>createScene({...cfg,...patch}).snapshot().platforms
  const base=pads({})
  const direction=p=>p.slice(1).map((v,i)=>Math.sign(v.cx-p[i].cx))
  assert.deepEqual(direction(base),[1,1,1,1,1])
  assert.deepEqual(direction(pads({pattern:'switch'})),[1,-1,1,-1,1])
  const rhythm=pads({pattern:'pulse'})
  const gaps=rhythm.slice(1).map((p,i)=>p.x-rhythm[i].x-rhythm[i].width)
  assert.ok(gaps[1]>gaps[0]+40&&gaps[3]>gaps[2]+40)
  assert.ok(pads({difficulty:'hard'})[1].width<pads({difficulty:'easy'})[1].width)
  assert.notDeepEqual(base,pads({seed:174}))
  for(const world of worlds)for(const feel of feels)assert.deepEqual(pads({world,feel}),base)
  assert.deepEqual(base.slice(0,4),pads({target:3}))
})

test('星印只记一次，落地可停留，误过已收集的星印不增分',()=>{
  const scene=createScene(cfg)
  let s=scene.snapshot()
  while(s.tick<120&&!(s.score&&s.grounded))s=step(scene,controls(s))
  assert.equal(s.score,1)
  assert.equal(s.platform,1)
  assert.ok(s.platforms[1].collected)
  assert.equal(step(scene,{},18).platform,1)
  assert.equal(step(scene,{action:true},95).score,1)
})

test('4 世界 × 3 手感 × 3 地形 × 3 难度 × 3 目标 × 3 种子，逐帧验证 972 条通关和 972 条跌落',()=>{
  let runs=0,min=Infinity,max=0
  for(const world of worlds)for(const feel of feels)for(const pattern of patterns)for(const difficulty of difficulties)
  for(const target of [3,5,7])for(const seed of [1,173,9999]){
    const c={...cfg,world,feel,pattern,difficulty,target,seed}
    const game=createScene(c),initial=game.snapshot()
    const failed=step(game,{right:true},145)
    assert.equal(failed.status,'lost',JSON.stringify(c))
    game.reset()
    assert.deepEqual(initial,game.snapshot())
    let score=0
    const s=play(game,790,state=>{
      assert.ok(state.score===score||state.score===score+1)
      assert.ok(Number.isFinite(state.x)&&Number.isFinite(state.y))
      assert.ok(state.cameraY>state.y-540&&state.cameraY<state.y)
      score=state.score
    })
    assert.equal(s.status,'won',JSON.stringify(c))
    assert.equal(s.score,target)
    assert.equal(s.jumps,target)
    assert.equal(s.platforms.filter(p=>p.collected).length,target)
    assert.deepEqual(s,step(game,{left:true},10))
    game.reset()
    assert.deepEqual(initial,game.snapshot())
    runs++
    min=Math.min(s.tick,min);max=Math.max(s.tick,max)
  }
  assert.equal(runs,972)
  console.log('通关帧区间',{runs,min,max})
})
