// 独立复核成片与站内接手。只读第二季时间轴，不调用录制控制器。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {creators,posts} from './catalog.mjs'
import {creators as first} from '../editorial/catalog.mjs'
import {takeOver} from '../takeover.mjs'
import {plan,compact} from '../../forge/extended.mjs'
import {createScene as traverse} from '../../../production/forge/traverse/index.mjs'
import {createScene as survive} from '../../../production/forge/survive/index.mjs'

const timeline=JSON.parse(readFileSync(new URL('./timeline.json',import.meta.url)))
const engines={traverse,survive}
const authors=new Set([...first,...creators].map(row=>row.id))
assert.equal(authors.size,first.length+creators.length)
for(const c of creators){
  assert.deepEqual(Object.keys(c).sort(),['bio','color','id','name'])
  assert.match(c.id,/^[a-z]+$/)
  assert.match(c.color,/^#[0-9A-F]{6}$/)
  assert.ok(c.bio && c.name)
}
assert.equal(posts.length,8)
assert.deepEqual(Object.keys(timeline),posts.map(p=>p.id))
const worlds=new Set()
for(const post of posts){
  assert.deepEqual(Object.keys(post).sort(),['author','caption','challenge','id','ids','options','tag'])
  assert.ok(authors.has(post.author))
  assert.ok((post.caption.match(/\p{Script=Han}/gu)||[]).length>=9 && [...post.caption].length<=26)
  assert.match(post.tag,/^\p{Script=Han}{2,5}$/u)
  assert.match(post.challenge,/^[^。！？\n]+。$/u)
  assert.equal(new Set(post.ids).size,3)
  const {engine,world}=plan(post.ids,post.options).config
  assert.ok(Object.hasOwn(engines,engine))
  assert.ok(['ink','neon','alpine','dusk'].includes(world))
  worlds.add(engine+'/'+world)
}
assert.equal(worlds.size,8)

// 以公开快照核对每条文案的转折，避免把一次按钮按下误写为实际闪过影兽。
function checkBeat(id,s,inputs){
  switch(id){
    case 'clip-13':
      assert.equal(s[401].score,3)
      assert.ok(inputs[431].action && inputs[431].right)
      assert.equal(s[443].dashes-s[430].dashes,1)
      assert.equal(s[443].dodges-s[430].dodges,3)
      break
    case 'clip-14':
      assert.equal(s[1306].score,4)
      assert.ok(inputs[1307].action && s[1416].fuel<1 && s[1417].fuel>34)
      break
    case 'clip-15':
      assert.deepEqual([s[294].hp,s[294].gold,s[294].wind],[1,0,4])
      assert.deepEqual([s.at(-1).hp,s.at(-1).wind],[1,5])
      break
    case 'clip-16':
      assert.ok(s[860].blocked && s[860].speed<.1)
      assert.ok(s[984].x>s[984].next.rock.x && s[984].springs[2])
      assert.equal(s[1175].score,3)
      break
    case 'clip-17':
      assert.deepEqual([s[259].shield,s[260].shield,s[291].shield],[1,0,1])
      assert.equal(s[260].blocks,1)
      break
    case 'clip-18':
      assert.ok(s[728].z>s[728].next.goal.z+s[728].capture)
      assert.ok(inputs[746].down && s[746].vz<0)
      assert.ok(s[790].charging>0 && s[806].score===1 && s[807].score===2)
      break
    case 'clip-19':
      assert.ok(s[246].gold>s[245].gold && s[251].blocks>s[250].blocks)
      assert.ok(s[329].wind>s[328].wind && inputs[333].action && inputs[333].left && inputs[333].up)
      assert.equal(s[340].dodges-s[332].dodges,2)
      break
    case 'clip-20':
      assert.ok(s[869].visited>s[868].visited && s[1030].score===3 && s[1151].visited>s[1150].visited)
      break
    default: assert.fail(id)
  }
}

export function checkTimeline({id,cut,proof},seekSeconds,mediaTime){
  const post=posts.find(p=>p.id===id)
  const built=plan(post.ids,post.options)
  const p={...post,config:built.config,recipe:compact(built)}
  const make=engines[p.config.engine]
  const t=timeline[id]
  assert.deepEqual(Object.keys(t).sort(),['firstTick','frames','ids','lastTick','runs','sig','stride'])
  assert.deepEqual(t.ids,post.ids)
  assert.deepEqual([t.firstTick,t.lastTick,t.stride,t.frames],[cut.firstTick,cut.lastTick,2,cut.frames])
  const scene=make(p.config),states=[scene.snapshot()],inputs=[null]
  for(const [bits,count] of t.runs){
    assert.ok(Number.isInteger(bits)&&bits>=0&&bits<=31&&Number.isInteger(count)&&count>0)
    const keys={left:!!(bits&1),right:!!(bits&2),up:!!(bits&4),down:!!(bits&8),action:!!(bits&16)}
    for(let j=0;j<count;j++){
      scene.step(1/60,keys)
      states.push(scene.snapshot())
      inputs.push(keys)
    }
  }
  assert.equal(states.length-1,proof.totalTicks)
  assert.equal(states.at(-1).status,'won')
  assert.equal(createHash('sha256').update(JSON.stringify(states.at(-1))).digest('hex'),proof.finalHash)
  checkBeat(id,states,inputs)
  const at=seconds=>takeOver(make,p,timeline,seconds)
  for(let f=0;f<t.frames;f++){
    const tick=t.firstTick+2*f
    const actual=at(f/30)
    assert.equal(actual.frame,f)
    assert.equal(actual.tick,tick)
    assert.equal(states[tick].status,'playing')
    assert.deepEqual(actual.scene.snapshot(),states[tick])
  }
  assert.equal(at(t.frames/30).tick,t.lastTick)
  assert.throws(()=>at(-1))
  assert.throws(()=>takeOver(make,p,{[id]:{...t,sig:'different'}},1))
  const jump=at(seekSeconds)
  assert.ok(jump.frame>0 && jump.tick>t.firstTick)
  assert.equal(jump.frame,Math.round(mediaTime*30))
  assert.deepEqual(at(mediaTime).scene.snapshot(),jump.scene.snapshot())
  const saved=jump.scene.snapshot()
  assert.ok(saved.score>0)
  // 从实际定位帧续打至终局，再重开。另用相反方向证明接手后由新输入控制。
  for(let j=jump.tick+1;j<inputs.length;j++)jump.scene.step(1/60,inputs[j])
  assert.deepEqual(jump.scene.snapshot(),states.at(-1))
  jump.scene.reset()
  assert.deepEqual(jump.scene.snapshot(),states[0])
  const a=at(seekSeconds).scene,b=at(seekSeconds).scene
  for(let j=0;j<22;j++){
    a.step(1/60,{left:true})
    b.step(1/60,{right:true})
  }
  assert.ok(a.snapshot().x<b.snapshot().x)
  return {frames:t.frames,frame:jump.frame,tick:jump.tick,score:saved.score,
    continued:'won',reset:true,oppositeDirections:true,allFramesPlayable:true}
}
