// 独立复核成片与站内接手。只读第五季时间轴，不调用录制控制器。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {creators,posts} from './catalog.mjs'
import {creators as first} from '../editorial/catalog.mjs'
import {creators as second} from '../season2/catalog.mjs'
import {creators as third} from '../season3/catalog.mjs'
import {creators as fourth,posts as previous} from '../season4/catalog.mjs'
import {lookup} from '../model.mjs'
import {takeOver} from '../takeover.mjs'
import {plan,compact} from '../../forge/all.mjs'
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
const engines={workshop,stealth,pulse,story,deck,quest,idle,merge,settle,logic}
const authors=new Set([...first,...second,...third,...fourth,...creators].map(row=>row.id))
assert.equal(authors.size,first.length+second.length+third.length+fourth.length+creators.length)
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
  const built=plan(post.ids,post.options)
  const {engine,world,pattern}=built.config
  assert.deepEqual(post.options.picks,[engine+'.'+pattern,world+'.base',built.config.feel+'.standard'])
  const prior=previous.map(p=>plan(p.ids,p.options)).find(p=>p.config.engine===engine)
  assert.ok(prior&&prior.config.pattern!==pattern&&prior.config.world!==world)
  assert.ok(built.selections.every((s,i)=>built.rows[i].available[i].some(v=>v.key===s.key)&&s.key===post.options.picks[i]))
  assert.deepEqual(built.selections.map(x=>x.mode),['rule','dossier','dossier'])
  assert.ok(built.rows[1].editorial&&built.rows[2].editorial&&(built.tentative.length===0||(engine==='idle'&&built.tentative.join()==='0')))
  assert.ok(!('look' in built.config)&&!('tempo' in built.config))
  assert.ok(Object.hasOwn(engines,engine))
  assert.ok(['ink','neon','alpine','dusk'].includes(world))
  worlds.add(engine+'/'+world)
}
assert.equal(worlds.size,10)

assert.equal(new Set(posts.map(p=>p.ids[1])).size,4)
assert.equal(new Set(posts.map(p=>p.ids[0])).size,10)

// 用原始公开快照核对每句文案和标志动作。
function checkBeat(id,s,keys,cut){
  const here=s[cut.handoffTick]
  switch(id){
    case 'clip-43':
      assert.deepEqual([s[355].upgrade.balance,s[386].coins,s[387].coins,s[387].level,s[451].goods],[-1,17,12,2,2])
      assert.ok(keys[387].action&&s[451].event==='made')
      return '差一币回本时花五币建厂，一次锯两块板'
    case 'clip-44':
      assert.ok([384,513].every(t=>s[t].event==='stamp'&&s[t].eventTick===t))
      assert.ok(here.pads.every(p=>p.marked)&&here.canPost&&here.x===0)
      assert.equal(s[586].event,'mail')
      return '两处停步盖爪印，返回左侧信箱投递'
    case 'clip-45':
      assert.deepEqual([s[360].combo,s[360].next.start,s[432].combo,s[522].combo],[6,432,7,9])
      assert.ok(s[432].last==='perfect'&&keys.slice(361,432).every(k=>!k.action))
      return '第六拍到第七拍隔七十二步，空一拍再击中'
    case 'clip-46':
      assert.deepEqual([s[336].stock.oil,s[398].stock.oil,s[398].stock.rope],[1,0,7])
      assert.equal(here.options[here.selected].label,'继续送信')
      assert.equal(s[448].options[0].label,'搭起绳桥')
      assert.equal(s[515].stock.rope,5)
      assert.ok(s[448].options[1].warning.includes('灯油不够'))
      return '最后一份油换三捆绳，抵达渡口时只有绳桥可走'
    case 'clip-47':
      assert.equal(s[198].last.name,'金羽')
      assert.deepEqual([s[232].light,s[232].need,s[232].energy,s[275].last.name,s[275].last.cost,s[275].score],[6,7,0,'月贝',0,2])
      return '金羽耗尽能量，零费月贝补最后一点光'
    case 'clip-48':
      assert.equal(s[346].detail,'绒绒入队')
      assert.deepEqual(s[435].active.map(m=>m.name),['栗宝','泡芙'])
      assert.ok(keys[414].action&&s[435].detail==='默契双星'&&s[435].stars===2)
      return '招募后组队，一跳拿到默契双星'
    case 'clip-49':
      assert.deepEqual([here.coins,here.price,s[1211].coins,s[1211].sold-here.sold,s[1441].score],[3,6,9,1,4])
      return '一颗晶卖六枚币，三枚变九枚，随后建起第四座楼'
    case 'clip-50':
      assert.ok(s[364].event==='grown'&&here.board[25]===here.board[26]&&here.board[25]===7)
      assert.deepEqual([s[441].event,s[441].score,s[441].lastPick],['harvest',2,[25,26]])
      return '先用两个小果合出大果，再配同级果收第二顶皇冠'
    case 'clip-51':
      const grid=s[445].networks[0],more=s[567].networks[0]
      assert.deepEqual([grid.working,grid.free,grid.stock,more.free,more.stock],[4,0,0,5,0])
      return '第四间开工耗完电和矿，补一座风塔只恢复供电'
    case 'clip-52':
      assert.deepEqual([s[137].last.key,s[137].last.activated,s[256].last.key,s[256].last.activated],['left',18,'right',17])
      assert.ok(s[137].score===3&&s[256].score===4)
      return '向左推亮第三圈，绕到左侧向右推亮第四圈'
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
    'clip-43':[['action'],12,'花五币建厂'],
    'clip-44':[['action'],12,'投递第二封信'],
    'clip-45':[['action'],18,'接上第九拍，得第三分'],
    'clip-46':[['action'],17,'确认交易，前往渡口'],
    'clip-47':[['action'],12,'打出月贝补光'],
    'clip-48':[['right action',...Array(31).fill('right')],32,'一跳两星'],
    'clip-49':[['action'],13,'卖一颗晶换六枚币'],
    'clip-50':[['action'],18,'合出第二顶皇冠'],
    'clip-51':[['action'],16,'第四间工坊开工'],
    'clip-52':[['left'],14,'向左推箱点亮金圈'],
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
    if(id==='clip-43')assert.ok(a.level===2&&b.level===1&&b.coins-a.coins===5)
    else if(id==='clip-48')assert.ok(a.stars===2&&!b.stars)
    else if(id==='clip-49')assert.ok(a.sold-b.sold===1&&a.coins-b.coins===6)
    else assert.equal(a.score-b.score,1,id+' 延迟 '+delay)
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
    assert.deepEqual(origins[id].map(x=>[x.id,x.key,x.mode,x.decision]),built.selections.map((x,j)=>[ids[j],x.key,x.mode,x.proof.decision]))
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
