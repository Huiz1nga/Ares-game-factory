// 独立复核成片与站内接手。只读第六季时间轴，不调用录制控制器。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {posts} from './catalog.mjs'
import {lookup,channels} from '../model.mjs'
import {takeOver} from '../takeover.mjs'
import {plan,compact} from '../../forge/all.mjs'
import {decorate} from '../../forge/finish.mjs'
import {createScene as dispatch} from '../../../production/forge/dispatch/index.mjs'
import {createScene as deduce} from '../../../production/forge/deduce/index.mjs'
const engines={dispatch:decorate(dispatch,false),deduce:decorate(deduce,false)}
const timeline=JSON.parse(readFileSync(new URL('./timeline.json',import.meta.url)))
assert.deepEqual(Object.keys(timeline),posts.map(p=>p.id))
const patterns=new Set()
for(const post of posts){
  assert.deepEqual(Object.keys(post).sort(),['author','caption','challenge','id','ids','options','tag'])
  assert.ok(channels.has(post.author))
  assert.ok((post.caption.match(/\p{Script=Han}/gu)||[]).length>=9 && [...post.caption].length<=26)
  assert.match(post.tag,/^\p{Script=Han}{2,5}$/u)
  assert.match(post.challenge,/^[^。！？\n]+。$/u)
  assert.equal(new Set(post.ids).size,3)
  const built=plan(post.ids,post.options)
  const {engine,world,pattern}=built.config
  const manual=post.tag==='作者改编'
  assert.deepEqual(post.options.picks,[(manual?'@':'')+engine+'.'+pattern,world+'.base',built.config.feel+'.standard'])
  assert.ok(built.selections.every((s,i)=>s.key===post.options.picks[i]&&(i===0&&manual?s.rule==='manual-variant':built.rows[i].available[i].some(v=>v.key===s.key&&v.proof.decision==='pass'))))
  assert.deepEqual(built.selections.map(x=>x.mode),[manual?'custom':'rule','dossier','dossier'])
  assert.ok(built.rows[1].editorial&&built.rows[2].editorial&&built.tentative.length===0)
  assert.ok(!('look' in built.config)&&!('tempo' in built.config))
  assert.ok(Object.hasOwn(engines,engine))
  assert.ok(['ink','neon','alpine','dusk'].includes(world))
  if(manual)assert.ok(built.rows[0].available[0].some(v=>v.engine===engine&&v.proof?.decision==='pass'))
  patterns.add(engine+'.'+pattern)
}
assert.equal(patterns.size,posts.length)
assert.equal(new Set(posts.map(p=>p.ids.join('/'))).size,posts.length)
assert.equal(patterns.size,6)

function checkBeat(id,s,keys,cut){
  // 首帧至尾帧必须在同一道题面上，避免前一题的印章与文案相撞。
  if(s[cut.firstTick].notes)for(const f of s.slice(cut.firstTick,cut.lastTick+1))assert.deepEqual(f.notes,s[cut.firstTick].notes)
  switch(id){
    case 'clip-53':
      assert.deepEqual([s[168].lanes[2].assigned,s[168].lanes[2].need],[2,2])
      assert.deepEqual(s[265].lanes.map(x=>x.assigned),[1,1,0])
      assert.deepEqual(s[cut.lastTick].history.map(h=>[h.line,h.tick]),[[2,191],[0,439],[1,499]])
      return '两艇合送东港，随后分头送西港、云桥'
    case 'clip-54':
      assert.deepEqual([s[578].stock,s[652].stock,s[783].stock,s[876].stock],[[3,0],[3,1],[3,2],[1,1]])
      assert.deepEqual(s[668].crew.map(c=>c.line),[2,1])
      assert.ok(keys[668].down&&s[876].score===2&&s[876].event==='delivered')
      return '果园先满仓，等纸到位就把果园的艇调去装箱'
    case 'clip-55':
      assert.deepEqual([s[808].window.id,s[808].window.need,s[808].lanes[1].assigned],[1,1,2])
      assert.ok(keys[779].down&&s[915].lives===2&&s[916].lives===1&&s[916].message.includes('挤满'))
      assert.deepEqual(s[947].crew.map(c=>c.line),[2,2])
      return '云桥只要一艇，多派一艇掉一颗心，下一站两艇同去东港'
    case 'clip-56':
      assert.deepEqual(s[800].proof,[2,0])
      assert.deepEqual(s[800].options.map(v=>[v.mark,v.stripes]),[['月',2],['星',4],['叶',1]])
      assert.deepEqual([s[820].score,s[820].lastDelivery.town,s[820].lastDelivery.why],[3,'云顶','星扣和4道纹都吻合'])
      return '月扣对得上口供，纹数却对不上照片，四道纹星扣同时符合'
    case 'clip-57':
      assert.deepEqual(s[480].proof,[1,2])
      assert.deepEqual(s[480].notes,['起点 茶山','依次 山 → 海 → 海'])
      assert.equal(s[577].lastDelivery.why,'茶山→月湾→竹里→茶山')
      return '茶山出发，绕过月湾和竹里，最后寄回茶山'
    case 'clip-58':
      assert.deepEqual(s[472].notes,['站钟 08:10  快5分','最晚 08:45 到站'])
      assert.deepEqual([s[472].clue.dial+s[472].clue.correction,s[472].options[1].depart],[485,485])
      assert.deepEqual(s[493].lastDelivery,{town:'星街',why:'08:05进·08:05发·08:40到'})
      return '站钟快五分，八点零五发车，八点四十到星街'
  }
  throw Error('缺少已核对选题')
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
  // 与松手对照，并在允许的操作窗口内逐步延迟。
  const seconds=(cut.handoffTick-cut.firstTick)/60
  const [buttons,horizon,effect]={
    'clip-53':[['action'],22,'第一艇飞去西港'],
    'clip-54':[['down'],16,'果园的艇改飞装箱岛'],
    'clip-55':[['right',...Array(15).fill(''),'down'],112,'转派一艇，云桥准点起航并保住两颗心'],
    'clip-56':[['action'],14,'确认星扣，送达云顶'],
    'clip-57':[['action'],14,'绕一圈送回茶山'],
    'clip-58':[['action'],14,'赶上星街的车'],
  }[id]
  const control=''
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
    if(id==='clip-53')assert.deepEqual([a.lanes[0].assigned,b.lanes[0].assigned],[1,0])
    else if(id==='clip-54')assert.deepEqual([a.transfers-b.transfers,a.crew[0].line,b.crew[0].line],[1,2,0])
    else assert.equal(a.score-b.score,1,id+' 延迟 '+delay)
    if(id==='clip-55')assert.deepEqual([a.lives,b.lives],[2,1])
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
  for(const file of ['mobile-1.jpg'])assert.equal(digest('./'+file),mobile.files[file])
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
    assert.deepEqual(origins[id].map(x=>[x.id,x.key,x.mode,x.decision]),built.selections.map((x,j)=>[ids[j],x.key,x.mode,x.mode==='custom'?'manual':x.proof.decision]))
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
