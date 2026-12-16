// 造场内测。只信任调用方的本地场景工厂和发起者指定的规则，分数一律重算。
const configFields=['engine','pattern','world','feel','difficulty','target','seed']
const keys=['left','right','up','down','action']
const insist=(ok,msg)=>{if(!ok)throw new TypeError(msg)}
const integer=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max
function exact(obj,fields){
  return obj!=null&&Object.getPrototypeOf(obj)===Object.prototype&&Object.keys(obj).length===fields.length&&fields.every(k=>Object.hasOwn(obj,k))
}
export function course(config,{deadline,settle,order='quality',revision}={}){
  insist(exact(config,configFields)&&config.engine==='relay'&&config.pattern==='pulse','仅适用双桨灯会合拍模式')
  insist(['alpine','dusk','neon','ink'].includes(config.world)&&['snap','weight','flow'].includes(config.feel)&&['normal','easy','hard'].includes(config.difficulty)&&[3,5,7].includes(config.target)&&integer(config.seed,1,9999),'配置有误')
  insist(integer(deadline,1,3600)&&integer(settle,0,60),'截止 1 至 3600 步，等候 0 至 60 步')
  insist(['quality','speed'].includes(order)&&typeof revision==='string'&&/^[a-f0-9]{64}$/.test(revision),'缺少排序规则或本地组件版本')
  const cfg=Object.freeze({...config})
  const key=['first-lamp-v1',revision,60,...configFields.map(f=>cfg[f]),deadline,settle,order].join('/')
  return Object.freeze({key,config:cfg,deadline,settle,order,revision,hz:60})
}
export function tape(c,inputs){
  insist(Array.isArray(inputs)||inputs instanceof Uint8Array,'需要每步的五键掩码')
  return {course:c.key,inputs:Array.from(inputs)}
}
function buttons(mask){
  return Object.fromEntries(keys.map((key,i)=>[key,!!(mask&(1<<i))]))
}
function attempt(factory,c,frames){
  const game=factory({...c.config})
  const events=[]
  let prior=game.snapshot()
  insist(configFields.every(k=>prior[k]===c.config[k])&&prior.tick===0&&prior.score===0&&prior.strokes===0&&prior.pending===0&&prior.status==='playing','没有从同一局起点重放')
  let contacts=0,opened=0,previous=0,atCut=null,extra=0
  function advance(mask){
    const active=mask&~previous
    if(active)contacts++
    previous=mask
    game.step(1/60,buttons(mask))
    const s=game.snapshot()
    insist(s.tick===prior.tick+1&&Number.isInteger(s.pending)&&s.pending>=0,'模拟步或待结算动作异常')
    if(s.serial!==prior.serial){
      const landing=s.strokes!==prior.strokes||s.misses!==prior.misses
      if(s.event==='swing'||(landing&&!prior.pending&&active&&s.lastStroke?.grade!=='late'))opened++
      events.push({tick:s.tick,mask,event:s.event,grade:landing?s.lastStroke?.grade??null:null,energy:s.energy,pending:s.pending,streak:s.streak,score:s.score})
    }
    prior=s
  }
  const running=()=>prior.status==='playing'&&prior.score===0
  // 首次亮灯立即冻结名次。截止步本身仍可以输入。
  for(let n=0;n<c.deadline&&running();n++)advance(frames[n])
  if(prior.tick===c.deadline)atCut={pending:prior.pending,streak:prior.streak,score:prior.score,energy:prior.energy}
  // 只消化截止点已经存在的一次落桨。额外时间不给任何按键，不能起下一桨。
  const drain=Math.min(c.settle,atCut?.pending??0)
  while(running()&&prior.pending>0&&extra<drain){advance(0);extra++}
  const lit=prior.score===1&&prior.strokes>=2&&opened>=2&&contacts>=2
  const pairPerfect=lit?events.filter(r=>r.grade==='perfect'||r.grade==='good').slice(-2).filter(r=>r.grade==='perfect').length:null
  const reason=lit?'lit':contacts===0?'empty':prior.status==='lost'?'exhausted':prior.pending>0?'still-pending':
    opened===0?'no-stroke':prior.misses>0?'missed':'not-linked'
  game.dispose?.()
  return {ok:lit,reason,tick:prior.tick,finish:lit?prior.tick:null,energy:prior.energy,lit:prior.score,perfect:pairPerfect,totalPerfect:prior.perfect,
    contacts,opened,strokes:prior.strokes,misses:prior.misses,rests:prior.rests,atCut,extra,events}
}
export function judge(factory,c,entry){
  const refused=reason=>({ok:false,reason,finish:null})
  insist(typeof factory==='function'&&c?.key===course(c.config,c).key&&c.hz===60,'请传入可信工厂和固定挑战参数')
  if(!exact(entry,['course','inputs']))return refused('bad-shape')
  if(entry.course!==c.key)return refused('different-course')
  if(!Array.isArray(entry.inputs)||entry.inputs.length!==c.deadline)return refused('bad-length')
  const frames=Array.from(entry.inputs)
  if(!frames.every(n=>integer(n,0,31)))return refused('bad-frame')
  // 全新建局再判一遍，仅证明本机所查字段一致。
  const a=attempt(factory,c,frames),b=attempt(factory,c,frames)
  return JSON.stringify(a)===JSON.stringify(b)?a:refused('unstable')
}
export function race(factory,c,reference,challenger){
  const a=judge(factory,c,reference),b=judge(factory,c,challenger)
  let verdict='unranked',decidedBy=null
  if(a.ok&&b.ok){
    const fields=c.order==='quality'?['perfect','finish']:['finish']
    decidedBy=fields.find(k=>a[k]!==b[k])??null
    const wins=decidedBy==='perfect'?b.perfect>a.perfect:b.finish<a.finish
    verdict=decidedBy===null?'tie':wins?'new-best':'kept'
  }
  return {reference:a,challenger:b,verdict,decidedBy}
}
