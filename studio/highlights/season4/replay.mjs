// 独立复核成片与站内接手。只读第四季时间轴，不调用录制控制器。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {creators,posts} from './catalog.mjs'
import {creators as first} from '../editorial/catalog.mjs'
import {creators as second} from '../season2/catalog.mjs'
import {creators as third} from '../season3/catalog.mjs'
import {lookup} from '../model.mjs'
import {takeOver} from '../takeover.mjs'
import {plan,compact} from '../../forge/all.mjs'
import {createScene as sport} from '../../../production/forge/sport/index.mjs'
import {createScene as workshop} from '../../../production/forge/workshop/index.mjs'
import {createScene as stealth} from '../../../production/forge/stealth/index.mjs'
import {createScene as pulse} from '../../../production/forge/pulse/index.mjs'
import {createScene as story} from '../../../production/forge/story/index.mjs'
import {createScene as deck} from '../../../production/forge/deck/index.mjs'
import {createScene as quest} from '../../../production/forge/quest/index.mjs'
import {createScene as idle} from '../../../production/forge/idle/index.mjs'
import {createScene as merge} from '../../../production/forge/merge/index.mjs'
import {createScene as settle} from '../../../production/forge/settle/index.mjs'
import {createScene as logic} from '../../../production/forge/logic/index.mjs'
const timeline=JSON.parse(readFileSync(new URL('./timeline.json',import.meta.url)))
const engines={sport,workshop,stealth,pulse,story,deck,quest,idle,merge,settle,logic}
const authors=new Set([...first,...second,...third,...creators].map(row=>row.id))
assert.equal(authors.size,first.length+second.length+third.length+creators.length)
for(const c of creators){
  assert.deepEqual(Object.keys(c).sort(),['bio','color','id','name'])
  assert.match(c.id,/^[a-z]+$/)
  assert.match(c.color,/^#[0-9A-F]{6}$/)
  assert.ok(c.bio && c.name)
}
assert.equal(posts.length,12)
assert.deepEqual(Object.keys(timeline),posts.map(p=>p.id))
const worlds=new Set()
for(const post of posts){
  assert.deepEqual(Object.keys(post).sort(),['author','caption','challenge','id','ids','options','tag'])
  assert.ok(authors.has(post.author))
  assert.ok((post.caption.match(/\p{Script=Han}/gu)||[]).length>=9 && [...post.caption].length<=26)
  assert.match(post.tag,/^\p{Script=Han}{2,5}$/u)
  assert.match(post.challenge,/^[^。！？\n]+。$/u)
  assert.equal(new Set(post.ids).size,3)
  const built=plan(post.ids,post.options)
  const {engine,world,pattern}=built.config
  assert.deepEqual(post.options.picks,[engine+'.'+pattern,null,null])
  assert.deepEqual(built.selections.map(x=>x.mode),['rule','dossier','dossier'])
  assert.ok(built.rows[1].editorial&&built.rows[2].editorial&&!built.tentative.length)
  assert.ok(!('look' in built.config)&&!('tempo' in built.config))
  assert.ok(Object.hasOwn(engines,engine))
  assert.ok(['ink','neon','alpine','dusk'].includes(world))
  worlds.add(engine+'/'+world)
}
assert.equal(worlds.size,12)

assert.equal(new Set(posts.flatMap(p=>p.ids)).size,posts.length*3)

// 只从场景快照核对选题。实际计分和按键反馈有时相隔几十个逻辑步。
function checkBeat(id,s,keys,cut){
  const hero=s[cut.stillTick],next=s[cut.handoffTick]
  switch(id){
    case 'clip-31':
      assert.deepEqual([s[400].receive.reply,s[466].last.reason,s[466].hp],[-1,'caught',2])
      assert.ok(next.receive.inReach&&next.receive.canSwing&&next.receive.open===1)
      assert.ok(keys[662].right&&keys[662].action&&hero.last.reason==='winner'&&hero.score===2)
      return '先把球送到对手手里，下一拍打右侧空当得分'
    case 'clip-32':
      assert.deepEqual([next.coins,next.level,s[174].coins,s[174].level],[12,0,6,1])
      assert.deepEqual([hero.event,hero.amount,s[270].score,s[292].score],['made',2,3,4])
      return '花六枚币添炉，一炉两块糕，分两次售出'
    case 'clip-33':
      assert.deepEqual([hero.current,hero.alarm,hero.lives],['lit',5,3])
      assert.deepEqual([s[252].event,s[252].lives,s[252].x,s[252].y],['wake',2,8,4])
      assert.ok(next.canPost&&next.x===0&&s[489].score===2)
      return '踩进光里被送回原处，绕过扫光投出第二封信'
    case 'clip-34':
      assert.deepEqual([s[270].last,s[270].lives,next.next.key],['wrong',2,'left'])
      assert.ok([324,360,432,468].every(j=>s[j].last==='perfect'&&s[j].lastTick===j))
      assert.deepEqual([hero.combo,hero.lives,hero.repairs],[4,3,1])
      return '敲错轨丢一格能量，接连四次精准补回'
    case 'clip-35':
      assert.ok(s[130].clue.reversed&&s[130].clue.mark==='白羽')
      assert.ok(next.verdict===false&&next.context.includes('西窗')&&next.revisions===1)
      assert.ok(hero.verdict&&hero.context.includes('金羽')&&hero.revisions===0&&s[487].score===2)
      return '白羽纸条要反着读，敲错西窗后改口找金羽'
    case 'clip-36':
      assert.ok(next.aligned&&next.power>=next.green[0]&&next.power<=next.green[1])
      assert.ok(s[199].last.ok&&s[199].last.x>2&&hero.last.ok&&hero.last.x< -2)
      assert.ok(keys[397].action&&!keys[398].action&&hero.score===2)
      return '绕过人墙先中右侧，再从左侧进球'
    case 'clip-37':
      assert.deepEqual([next.energy,next.phase,s[223].last.removed,s[223].last.name],[1,'draft','苔鹿','森冠'])
      assert.deepEqual([s[257].energy,s[257].last.gain,s[300].last.name,hero.last.name,hero.last.chain],[4,3,'潮鲸','星焰',3])
      return '森冠回三格能量，接潮鲸和星焰打出三连'
    case 'clip-38':
      assert.equal(next.options[0].kind,'train')
      assert.equal(s[431].mission.decision,'train')
      assert.ok(keys[473].action&&keys[475].action&&s[475].activated)
      assert.deepEqual([hero.event,hero.stars,hero.fruits],['both',1,1])
      return '选择学习双收术，起跳后施放，星果同收'
    case 'clip-39':
      assert.ok(s[1205].score===4&&next.coins===8&&!next.double)
      assert.ok(hero.double&&hero.coins===0&&hero.produced-next.produced===2)
      assert.ok(hero.cargo.some(x=>x.type==='crystal'&&x.units===2))
      return '建好第四座楼，花尽八枚币，下一批产出两颗晶'
    case 'clip-40':
      assert.equal(s[54].lastPick.length,3)
      assert.equal(next.wantedName,'蓝莓')
      assert.deepEqual(next.selection,hero.lastPick)
      assert.ok(hero.lastPick.length===5&&hero.earned===2&&hero.score===3)
      return '先收三颗梨，再连五颗蓝莓，一次拿两分'
    case 'clip-41':
      assert.ok(next.cursor===1&&next.options[next.tool]==='park'&&next.population===2)
      assert.deepEqual([hero.last.after,hero.last.cost,hero.last.delta,hero.population],['park',1,2,4])
      assert.deepEqual(hero.last.affected,[1,2,6])
      return '两栋住宅共享一个公园，入住人数从二变四'
    case 'clip-42':
      assert.deepEqual([s[205].player,next.closed,s[239].closed,hero.player,hero.closed],[13,31,13,31,13])
      assert.ok(s[239].score===2&&s[375].score===3&&s[375].closed===31)
      return '从上门到二号，换下门折返到三号'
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
  // 两个新局面分别测试实际选择与对照。足球的对照继续按住，其他对照松开所有按键。
  const seconds=(cut.handoffTick-cut.firstTick)/60
  const [buttons,horizon,effect]={
    'clip-31':[['right action'],92,'回球得分'],
    'clip-32':[['action'],7,'添炉'],
    'clip-33':[['action'],5,'寄出第二封'],
    'clip-34':[['left'],10,'左轨命中'],
    'clip-35':[['action'],10,'消耗改口机会'],
    'clip-36':[[''],90,'松手进球'],
    'clip-37':[['down','','action'],15,'改成加牌'],
    'clip-38':[['right','','action'],15,'改为野炊'],
    'clip-39':[['action'],6,'开启双产'],
    'clip-40':[['action'],6,'收五颗蓝莓'],
    'clip-41':[['action'],7,'增住两人'],
    'clip-42':[['right'],10,'开下门'],
  }[id]
  const control=id==='clip-36'?'action':''
  const press=keys=>Object.fromEntries(keys.split(' ').filter(Boolean).map(k=>[k,true]))
  const before=states[cut.handoffTick]
  assert.ok(before.score>0)
  let result
  for(let delay=0;delay<=15;delay++){
    const live=at(seconds).scene,idle=at(seconds).scene
    for(let j=-delay;j<horizon;j++){
      live.step(1/60,press(j<0?control:buttons[j]??''))
      idle.step(1/60,press(control))
    }
    const a=live.snapshot(),b=idle.snapshot()
    assert.equal(b.score,before.score)
    assert.equal(a.status,'playing')
    assert.notDeepEqual(a,b)
    if(id==='clip-32')assert.ok(a.level===1&&b.level===0&&a.coins===6)
    else if(id==='clip-35')assert.ok(a.revisions===0&&a.phase==='choice'&&b.revisions===1)
    else if(id==='clip-37')assert.ok(a.additions===1&&a.event==='add'&&b.phase==='draft')
    else if(id==='clip-38')assert.ok(a.mission.decision==='rest'&&a.stamina>b.stamina&&b.phase==='supply')
    else if(id==='clip-39')assert.ok(a.double&&!b.double&&a.coins===0)
    else assert.equal(a.score-b.score,['clip-40','clip-41'].includes(id)?2:1)
    if(!delay)result={score:a.score,controlScore:b.score}
  }
  return {frames:t.frames,frame:jump.frame,tick:jump.tick,score:saved.score,beat,
    continued:'won',reset:true,allFramesPlayable:true,resumes,
    branch:{seconds,tick:cut.handoffTick,buttons,horizon,control,effect,...result,maxTestedDelayTicks:15}}
}

// 单独运行时仅用 Node，核对已保存的媒体哈希和播放器取样位置，不要求浏览器或控制器。
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const read=name=>readFileSync(new URL(name,import.meta.url))
  const digest=name=>createHash('sha256').update(read(name)).digest('hex')
  const manifest=JSON.parse(read('./recipes.json'))
  const origins=JSON.parse(read('./origins.json'))
  const mobile=JSON.parse(read('./mobile.json'))
  assert.deepEqual([mobile.width,mobile.height,mobile.deviceTest],[320,180,false])
  for(const file of ['mobile-1.jpg','mobile-2.jpg'])assert.equal(digest('./'+file),mobile.files[file])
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
    assert.deepEqual(manifest[id],{version:1,ids,options})
    assert.deepEqual(origins[id].map(x=>[x.id,x.key,x.mode,x.decision]),built.selections.map((x,j)=>[ids[j],x.key,x.mode,'pass']))
    const pair=mobile.results[i]
    assert.deepEqual([pair.id,pair.sha256,pair.actions.length],[id,media[id+'.mp4'].sha256,2])
    for(const a of pair.actions)assert.ok(a.fromFrame<a.toFrame&&a.toFrame<r.cut.frames&&a.changedFraction>.005)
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
