// Public snapshots and button inputs only. The shared clock is used for real-time conversions.
import {cfg,load,step,compactScene,patterns,levels,save} from './helpers.mjs'
import {decisionFor} from '../../../studio/forge/decision.mjs'
import {controlScheme,clockRate,advanceClock} from '../../../studio/forge/runtime.mjs'
import {responseFor} from '../../../fusion/weave/evidence.mjs'
import {games} from '../../../fusion/weave/components.mjs'
import * as studio from '../../../studio/forge/all.mjs'
import assert from 'node:assert/strict'

const out={observed:new Date().toISOString()}
const get=(e,p,opts)=>load(compactScene(cfg(e,p,opts)))
const select=(o,keys)=>Object.fromEntries(keys.split(' ').map(k=>[k,o[k]]))
function tap(scene,k,idle=15){step(scene,k);return step(scene,null,idle)}
out.tactics=[]
for(const p of patterns)for(const difficulty of levels){
  const c=cfg('tactics',p,{difficulty})
  const a=await load(compactScene(c))
  let q=a.snapshot()
  for(let i=0;i<48&&!q.lost&&q.status==='playing';i++){
    const d=q.waitCell-q.cursor
    q=tap(a,d===0?'action':Math.abs(d)>=q.cols?d>0?'down':'up':d>0?'right':'left',3)
  }
  out.tactics.push({p,difficulty,...select(q,'status turn hp maxHp lost hint'),alternative:decisionFor(c)?.alternative})
}

out.deck=[]
for(const p of patterns){
  const a=await get('deck',p)
  let q=a.snapshot()
  while(q.phase==='play'&&q.plays<20&&q.status==='playing'){
    const i=q.hand.map((card,i)=>[i,card.preview.light*2+card.preview.gain+(q.chain===card.suit?2:0)])
      .filter(([i])=>q.hand[i].playable).sort((a,b)=>b[1]-a[1])[0][0]
    if(q.selected!==i)tap(a,(i-q.selected+3)%3===1?'right':'left',20)
    q=tap(a,'action',24)
  }
  const before=select(q,'phase score hint plays deckSize')
  if(q.phase==='draft'){tap(a,'down');q=tap(a,'action')}
  out.deck.push({p,first:controlScheme(cfg('deck',p))[1],before,after:select(q,'additions swaps deckSize hint')})
}
out.logic=[]
for(const p of patterns){
  const a=await get('logic',p)
  let q=a.snapshot()
  for(let i=0;i<3;i++)q=tap(a,q.previews.find(m=>!m.block).key,22)
  const before=q.turn,undo=step(a,'action').turn,warn=step(a,'action',46)
  const reset=step(a,'action')
  out.logic.push({p,before,undo,hold47:select(warn,'turn resetHold hint'),hold48:select(reset,'turn resetHold last')})
}

out.pulse=[]
for(const p of patterns)for(const target of [3,5,7]){
  const a=await get('pulse',p,{target})
  let q=a.snapshot(),last=0
  const changes=[]
  while(q.status==='playing'&&q.tick<2300){
    const n=q.next
    const input=n.ticksUntil<=1&&(n.end===n.start||n.releaseInTicks>1)?n.key:''
    q=step(a,input)
    if(q.score!==last){changes.push(q.hits);last=q.score}
  }
  out.pulse.push({p,target,...select(q,'hits misses score status phrase goal'),changes})
}
async function rally(seed,difficulty,target,follow){
  const a=await get('sport','switch',{seed,difficulty,target})
  let q=a.snapshot(),rows=[]
  for(let i=0;i<3700&&q.status==='playing';i++){
    if(q.phase==='receive'&&q.receive.canSwing&&q.receive.inReach&&q.receive.progress>=.985){
      const at=q.hint
      const dir=follow?at.includes('右')?'right':at.includes('左')?'left':'':''
      q=tap(a,{action:true,...(dir?{[dir]:true}:{})},70)
      rows.push({at,dir,score:q.score,hp:q.hp,reason:q.last?.reason})
      continue
    }
    const d=q.receive.x-q.player
    q=step(a,d>.18?'right':d<-.18?'left':null)
  }
  return {seed,difficulty,target,follow,status:q.status,score:q.score,hp:q.hp,rows}
}
out.tennis=[]
for(const difficulty of ['normal','hard'])for(const target of [5,7])for(const follow of [false,true]){
  const sample=[]
  for(let seed=1;seed<=12;seed++)sample.push(await rally(seed,difficulty,target,follow))
  out.tennis.push({difficulty,target,follow,wins:sample.filter(x=>x.status==='won').length,losses:sample.filter(x=>x.status==='lost').length,
    unfinished:sample.filter(x=>x.status==='playing').length,caught:sample.flatMap(x=>x.rows).filter(x=>x.reason==='caught').length,example:sample[0]})
}

out.story=[]
for(const difficulty of levels){
  const a=await get('story','switch',{difficulty})
  const initial=a.snapshot().revisions
  for(let i=0;i<initial;i++){
    tap(a,'action',24);tap(a,'left',24);tap(a,'action',24)
  }
  const q=tap(a,'action',24)
  const final=tap(a,'left',24)
  out.story.push({difficulty,initial,phase:q.phase,revisions:q.revisions,left:q.options[0],hint:final.hint})
}

out.time=[]
for(const tempo of ['quick','steady','relaxed','think','watch','strike']){
  const c=cfg('deck','sweep',{tempo,feel:'weight'})
  const a=await load(compactScene(c))
  let debt=0,count=0,f=0,current=a.snapshot().selected,changes=[]
  while(changes.length<2&&f<90){
    f++
    debt=advanceClock(debt,clockRate(c,true,0)/60,dt=>{
      a.step(dt,{right:true});count++
      const k=a.snapshot().selected
      if(k!==current){changes.push({frame:f,tick:count});current=k}
    })
  }
  out.time.push({tempo,says:responseFor(c),changes,observedMs:Math.round((changes[1].frame-changes[0].frame)*1000/60)})
}

out.ideas=[]
const phrases=['连锁卡牌','回收能量','卡组构筑','足球','网球','高尔夫','三消','同级合并','连线消除','推箱子','踩机关','滑行解谜','按住长音','音游','采珠','造岛','筑堤','工序接力','预判风向','还原路线','校准时刻','交叉推理']
for(const phrase of phrases){
  const text='我想做'+phrase+'，画面黑白剪影，手感灵敏'
  const s=studio.parseIdea(text)
  if(!s.matched){out.ideas.push({text,problem:s.problem});continue}
  const p=studio.plan(s.ids,{seed:42,target:5,difficulty:s.difficulty??'normal',...(s.picks?{picks:s.picks}:{})})
  const c=p.config
  if(c?.engine==='survive')continue
  out.ideas.push({text,gaps:s.gaps,labels:p.selections.map(studio.label),config:c,
    applied:c?games[c.engine].variants[c.pattern]:null})
}

out.traverse=[]
for(const p of patterns){
  const tally={p,match:0,firstLeft:0,firstRight:0,examples:[]}
  for(let seed=1;seed<=24;seed++){
    const a=await get('traverse',p,{seed})
    const {next,hint}=a.snapshot()
    const side=next.spring.x<next.rock.x?'左':'右'
    if(hint.includes(side+'蓝泉'))tally.match++
    if(side==='左')tally.firstLeft++;else tally.firstRight++
    if(!tally.examples.some(e=>e.side===side))tally.examples.push({seed,side,hint,next})
  }
  out.traverse.push(tally)
}
out.idle=[]
{
  const a=await get('idle','switch')
  for(const k of [null,'up','up','down','down'])out.idle.push({k,...select(tap(a,k),'power mineRate forgeRate hint')})
}
save('paths.json',out)
for(const [k,v] of Object.entries(out))if(Array.isArray(v))console.log(k,v.length)
console.table(out.tennis.map(({example,...o})=>o))
console.log('Notes won',out.pulse.filter(x=>x.status==='won').length,'elapsed',out.time.map(r=>r.observedMs),
  'tactics',out.tactics.map(r=>r.status),'undo',out.logic.map(r=>r.hold48.turn),'story',out.story.map(s=>s.revisions))
console.log('Draft',out.deck.map(r=>[r.before.score,r.after.additions]),'Mono',out.ideas.filter(r=>r.config?.look==='mono').length)
assert.equal(out.tennis.reduce((n,r)=>n+r.unfinished,0),0)
