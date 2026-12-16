// 独立复核成片与站内接手。只读第三季时间轴，不调用录制控制器。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {creators,posts} from './catalog.mjs'
import {creators as first} from '../editorial/catalog.mjs'
import {creators as second} from '../season2/catalog.mjs'
import {lookup} from '../model.mjs'
import {takeOver} from '../takeover.mjs'
import {plan,compact} from '../../forge/all.mjs'
import {createScene as aim} from '../../../production/forge/aim/index.mjs'
import {createScene as duel} from '../../../production/forge/duel/index.mjs'
import {createScene as collect} from '../../../production/forge/collect/index.mjs'
import {createScene as circuit} from '../../../production/forge/circuit/index.mjs'
import {createScene as tactics} from '../../../production/forge/tactics/index.mjs'
const timeline=JSON.parse(readFileSync(new URL('./timeline.json',import.meta.url)))
const engines={aim,duel,collect,circuit,tactics}
const authors=new Set([...first,...second,...creators].map(row=>row.id))
assert.equal(authors.size,first.length+second.length+creators.length)
for(const c of creators){
  assert.deepEqual(Object.keys(c).sort(),['bio','color','id','name'])
  assert.match(c.id,/^[a-z]+$/)
  assert.match(c.color,/^#[0-9A-F]{6}$/)
  assert.ok(c.bio && c.name)
}
assert.equal(posts.length,10)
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
assert.equal(worlds.size,10)

// 核查短片文案所指的具体动作，英雄帧可能是误按或反转，不把按键次数算成得分。
function checkBeat(id,s,keys,cut){
  const hero=s[cut.stillTick],next=s[cut.handoffTick]
  switch(id){
    case 'clip-21':
      assert.deepEqual([s[851].lane,s[884].lane,s[884].jumps-s[851].jumps],[2,0,2])
      assert.ok(next.requiredAim===1&&!next.aimReady&&s[988].aimReady)
      assert.ok(hero.event==='bounce'&&hero.quality==='perfect'&&s[1094].score===4)
      return '向左连跳两格，原地向右对准，完美回弹拿到第四分'
    case 'clip-22':
      assert.ok(keys[72].action&&s[72].aligned&&!s[72].visible&&s[72].misses===1)
      assert.ok(hero.event==='covered'&&hero.score===0)
      assert.ok(next.ready&&next.visible&&s[367].streak===4)
      return '叶片挡住第一次快门，精灵现身后连拍四次'
    case 'clip-23':
      assert.deepEqual([next.selected,next.held,next.cursor,next.board[next.cursor]],[7,'lamp',8,'tea'])
      assert.deepEqual(hero.last.completed,[3,2])
      assert.deepEqual([next.score,hero.score],[1,3])
      return '台灯与右侧茶壶交换，同时打包两列'
    case 'clip-24':
      assert.equal(s[111].last.cell,8)
      assert.equal(next.cursor,15)
      assert.deepEqual(hero.last.lit,[8,8])
      assert.deepEqual([next.score,hero.score],[2,4])
      return '上一盏灯同时照到两只小怪，一回合拿两分'
    case 'clip-25':
      assert.deepEqual([next.cursor,next.tiles[3].partner,next.tiles[8].partner],[3,8,3])
      assert.deepEqual([next.tiles[3].ports,hero.tiles[3].ports,next.tiles[8].ports,hero.tiles[8].ports],[2,4,7,11])
      assert.ok(hero.animating&&hero.tiles[3].lit)
      return '上格顺转、下格反转，接通第二盏'
    case 'clip-26':
      assert.deepEqual([s[430].hp,s[431].hp,s[431].event,s[520].lane],[3,2,'miss',0])
      assert.ok(next.canReturn&&hero.quality==='perfect'&&s[716].score===2)
      return '漏掉第二拍失去一颗心，跳上左台正中下一拍'
    case 'clip-27':
      assert.ok(s[190].subject.x<240&&s[191].subject.x>720&&s[191].score===2)
      assert.ok(hero.kind==='bird'&&hero.subject.x>720&&hero.x<240&&next.ready&&s[436].streak===4)
      return '从左侧追到右侧，片内三次命中续上四连拍'
    case 'clip-28':
      assert.deepEqual([s[241].held,s[241].board[s[241].cursor],s[242].event,s[241].hp,s[242].hp],
        ['lamp','tea','miss',2,1])
      assert.deepEqual([next.held,next.selected,next.cursor,next.board[5]],['lamp',9,5,'lamp'])
      assert.deepEqual([hero.last.event,hero.score,hero.hp],['miss',1,1])
      assert.deepEqual([s[410].last.event,s[410].score,s[410].hp],['pair',2,1])
      return '台灯配茶壶丢一颗心，重新选中两端的灯'
    case 'clip-29':
      assert.deepEqual([s[346].last.faded,next.cursor,hero.last.cut,hero.score],[3,10,3,4])
      assert.equal(next.buds[0]+next.cols,next.cursor)
      return '先丢三格，再从花下截回三格，留最后一朵可摘'
    case 'clip-30':
      assert.deepEqual([s[209].score,s[210].moves,hero.score],[0,8,4])
      assert.deepEqual(cut.scores.map(([t])=>t),[210,334,392,425])
      return '第八次转动才亮第一盏，随后三盏在两秒内依次点亮'
    default:assert.fail(id)
  }
}

export function checkTimeline({id,cut,proof},seekSeconds,mediaTime){
  const post=posts.find(p=>p.id===id)
  const built=plan(post.ids,post.options)
  const p={...post,config:built.config,recipe:compact(built)}
  const registered=lookup.get(id)
  if(registered)assert.deepEqual([registered.config,registered.ids,registered.options],[p.config,p.ids,p.options])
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
  const scores=[]
  for(let n=1;n<states.length;n++){
    assert.equal(states[n-1].status,'playing')
    if(states[n].score!==states[n-1].score)scores.push([n,states[n].score,states[n].status])
  }
  assert.deepEqual(scores,proof.scores)
  assert.deepEqual(cut.scores,scores.filter(([n])=>n>cut.firstTick&&n<=cut.lastTick))
  assert.ok(states[cut.firstTick].score<states[cut.lastTick].score)
  assert.equal(states.at(-1).score,p.config.target)
  const beat=checkBeat(id,states,inputs,cut)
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
  // 分别从片首、英雄帧、指定接手点、播放器实测位置、片尾续打及重开。
  const resumes=[]
  for(const tick of [cut.firstTick,cut.stillTick,cut.handoffTick,jump.tick,cut.lastTick]){
    const {scene,frame}=at((tick-cut.firstTick)/60)
    const start=scene.snapshot()
    assert.deepEqual(start,states[tick])
    for(let j=tick+1;j<inputs.length;j++)scene.step(1/60,inputs[j])
    assert.deepEqual(scene.snapshot(),states.at(-1))
    scene.reset()
    assert.deepEqual(scene.snapshot(),states[0])
    for(let j=1;j<=tick;j++)scene.step(1/60,inputs[j])
    assert.deepEqual(scene.snapshot(),start)
    resumes.push({frame,tick,score:start.score,won:true,resetAndReplayed:true})
  }
  // 独立分支，不沿用后续轨迹。提前按下方向或确认，另一局完全松手。
  const seconds=(cut.handoffTick-cut.firstTick)/60
  const live=at(seconds).scene,idle=at(seconds).scene
  const key=p.config.engine==='duel'&&p.config.pattern==='switch'?'right':'action'
  const before=live.snapshot()
  assert.ok(before.score>0&&!inputs[cut.handoffTick+1][key])
  live.step(1/60,{[key]:true})
  idle.step(1/60,{})
  const chosen=live.snapshot(),rest=idle.snapshot()
  let effect
  assert.equal(rest.score,before.score)
  if(key==='right'){
    assert.ok(chosen.aimReady&&!rest.aimReady)
    effect='aligned'
  }else if(p.config.engine==='duel'){
    assert.ok(chosen.event==='bounce'&&rest.event!=='bounce'&&chosen.quality==='perfect')
    effect='perfect'
  }else if(p.config.engine==='tactics'&&p.config.pattern==='sweep'){
    assert.equal(chosen.cut-rest.cut,3)
    effect='cut-3'
  }else{
    assert.ok(chosen.score>rest.score)
    effect='score+'+(chosen.score-rest.score)
  }
  // 模拟交接后短暂停顿。每次重新接手，覆盖松手 1 至 15 个逻辑步再按键的所有情况。
  for(let delay=1;delay<=15;delay++){
    const fresh=at(seconds).scene
    for(let i=0;i<delay;i++)fresh.step(1/60,{})
    assert.equal(fresh.snapshot().status,'playing')
    fresh.step(1/60,{[key]:true})
    const got=fresh.snapshot()
    if(effect==='aligned')assert.ok(got.aimReady)
    else if(effect==='perfect')assert.equal(got.event,'bounce')
    else if(effect==='cut-3')assert.equal(got.cut-before.cut,3)
    else assert.equal(got.score,chosen.score)
  }
  return {frames:t.frames,frame:jump.frame,tick:jump.tick,score:saved.score,beat,
    continued:'won',reset:true,allFramesPlayable:true,resumes,
    branch:{seconds,tick:cut.handoffTick,key,effect,score:chosen.score,idleScore:rest.score,maxTestedDelayTicks:15}}
}

// 单独运行时仅用 Node，核对已保存的媒体哈希和播放器取样位置，不要求浏览器或控制器。
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const read=name=>readFileSync(new URL(name,import.meta.url))
  const digest=name=>createHash('sha256').update(read(name)).digest('hex')
  const manifest=JSON.parse(read('./recipes.json'))
  const {clips}=JSON.parse(read('./reels/metadata.json'))
  const checks=JSON.parse(read('./reels/checks.json'))
  assert.equal(checks.timelineSha256,digest('./timeline.json'))
  assert.equal(checks.metadataSha256,digest('./reels/metadata.json'))
  assert.deepEqual(clips.map(c=>c.id),posts.map(p=>p.id))
  assert.deepEqual(Object.keys(manifest),posts.map(p=>p.id))
  let count=0
  for(const [i,r] of clips.entries()){
    const {id,config,media,still,handoff}=r
    const {ids,options}=posts[i],built=plan(ids,options)
    assert.deepEqual(manifest[id],compact(built))
    assert.deepEqual(config,built.config)
    assert.equal(r.modulePath,'production/forge/'+config.engine+'/index.mjs')
    assert.equal(digest('../../../'+r.modulePath),r.moduleSha256)
    for(const ext of ['mp4','jpg'])assert.equal(digest('./reels/'+id+'.'+ext),media[id+'.'+ext].sha256)
    assert.equal(digest('./stills/'+id+'.png'),still.sha256)
    assert.equal(digest('./stills/'+id+'-play.png'),handoff.sha256)
    const {playback,takeover}=checks.checks[i]
    const outcome=checkTimeline(r,playback.currentTime,playback.seek)
    assert.deepEqual(outcome,takeover)
    count+=outcome.frames
    console.log(id,outcome.branch.effect,outcome.beat)
  }
  assert.equal(count,checks.frames)
  console.log('PASS',clips.length,'clips',count,'takeovers',clips.length*5,'resumes and resets')
}
