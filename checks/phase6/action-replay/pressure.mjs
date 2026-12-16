import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createScene,entries,configFor} from './scenes.mjs'
import {makeDriver,record,apply,verdict,verifyTape} from './index.mjs'

const report={timed:{},jump:{},story:{},blind:{}},evidence={}
const seeds=Array.from({length:13},(_,i)=>1+Math.floor((i+.5)*9999/13))
const feels=['flow','weight','snap'],targets=[3,5,7]
const dt=1/60,idle=Object.freeze({})
function count(group,key){group[key]=(group[key]||0)+1}
function save(id,t){
  if(!evidence[id]){
    verifyTape(createScene(t.config),t)
    evidence[id]=t
  }
}
function summarize(s,t){
  const r=t.result
  count(s,'n');count(s,r.status)
  if(r.status==='lost')s.losses.push([t.config.seed,t.config.target,t.config.feel,t.ticks,r.score,r.reason??r.base])
  if(r.status==='won'&&r.leftFrames!==undefined){
    if(!s.tight||s.tight.leftFrames>r.leftFrames)
      s.tight={seed:t.config.seed,target:t.config.target,feel:t.config.feel,ticks:t.ticks,leftFrames:r.leftFrames}
    if(r.leftFrames<300)count(s,'under5s')
  }
}

// 同一策略。增加真实流逝帧，不暂停倒计时。每个配置只跑一次，不择优。
for(const name of entries.slice(0,3)){
  const out=report.timed[name]={}
  for(const [tag,opts] of [['base',{}],['read5gap60',{wait:300,gap:60}],['read5gap90',{wait:300,gap:90}]]){
    const g=out[tag]={byTarget:{},losses:[]}
    for(const target of targets)for(const feel of feels)for(const seed of seeds){
      const c=configFor(name,{difficulty:'hard',world:'dusk',feel,seed,target})
      const t=record(createScene(c),c,opts)
      summarize(g,t)
      const m=g.byTarget[target]??={}
      count(m,t.result.status)
      if(t.result.status==='lost')save(name+'.'+tag+'.timeout',t)
    }
    const {losses,...summary}=g
    console.log(name,tag,summary)
  }
}
// 过每道分岔前 112 逻辑像素开始计反应延迟。始终向右，保持同一寻星策略。
for(const jumpLag of [0,12,18,24]){
  const g=report.jump[jumpLag]={byFeel:{},losses:[]}
  for(const target of targets)for(const feel of feels)for(const seed of seeds){
    const c=configFor('quest.sweep',{difficulty:'hard',world:'alpine',feel,seed,target})
    const t=record(createScene(c),c,{jumpLag})
    summarize(g,t)
    const m=g.byFeel[feel]??={}
    count(m,t.result.status)
    if(t.result.status==='lost')save('quest.late'+jumpLag+'.'+feel,t)
  }
  console.log('jump',jumpLag,g.won,g.lost,g.byFeel)
}

// 用灵敏手感快速检查全部种子。每种策略各自固定，未根据结果重试。
// 若一幕有原生安全选择，核对券规则仍有安全入口。若两边皆有警告，单列此前走法造成的困境。
for(const mode of ['clear','recover','left']){
  const g=report.story[mode]={failExamples:[],noSafeExamples:[]}
  for(let seed=1;seed<=9999;seed++){
    const c=configFor('story.sweep',{difficulty:'hard',feel:'snap',target:7,seed})
    const a=createScene(c),act=makeDriver(c,{mode,gap:2,read:0})
    let s=a.snapshot(),tick=0,last=-1,bad=false
    while(s.status==='playing'&&s.consequence.rejected<3&&tick<300){
      if(s.phase==='choice'&&last!==s.score){
        last=s.score
        const safe=s.options.filter(o=>!o.warning)
        if(!safe.length){
          bad=true
          if(g.noSafeExamples.length<5)g.noSafeExamples.push({seed,score:s.score,stock:s.stock,
            warnings:s.options.map(o=>o.warning),actors:s.history.map(h=>h.actor)})
        }else if(!safe.some(o=>o.consequence.allowed))count(g,'allSafeLocked')
      }
      a.step(dt,act(s,tick++))
      s=a.snapshot()
    }
    const r=verdict(s)
    count(g,r.rejected>=3?'locked':r.status)
    if(r.rejected)count(g,'deniedAtLeastOnce')
    if(r.ledger.some(e=>e[5]))count(g,'mercy')
    if(bad)count(g,'noSafe')
    if(r.status==='lost'){
      if(g.failExamples.length<5)g.failExamples.push({seed,ending:r.ending,score:r.score,denied:r.rejected})
      if(r.rejected)count(g,'lostAfterRejection')
      const id='story.'+mode+(bad?'.noSafe':'.risk')+(r.rejected?'.afterBlock':'')
      if(!evidence[id]){
        // 本例以可读节奏另录，不能替换或提高上面的首次统计。
        const tape=record(createScene(c),c,{mode})
        assert.deepEqual(tape.result,r)
        save(id,tape)
      }
    }
  }
  console.log('story',mode,g.won,g.locked,g.lost,g.noSafe,g.lostAfterRejection,g.mercy,g.allSafeLocked)
}

// 在每个难度和目标上从一个新开局录键，复用到另外 32 个等参种子。
// 只延长空输入至关门，没时限的场景再给 2 秒完成排队确认。playing 不等同于 lost。
for(const name of entries){
  const g=report.blind[name]={}
  for(const difficulty of ['easy','normal','hard'])for(const target of targets){
    const group=g[difficulty+'.'+target]={}
    const c=configFor(name,{difficulty,feel:'flow',target,world:'neon',seed:seeds[0]})
    const ref=record(createScene(c),c)
    assert.equal(ref.result.status,'won')
    for(let j=1;j<=32;j++){
      const seed=1+Math.floor(j*9998/32)
      const a=createScene({...c,seed})
      const s=apply(a,ref.runs)
      if(s.status==='playing'){
        const n=s.seconds?Math.max(1,Math.round(s.remaining*60)+1):120
        for(let k=0;k<n;k++)a.step(dt,idle)
      }
      const r=verdict(a.snapshot())
      count(group,r.status)
      if(r.rejected)count(group,'rejected')
      if(r.status==='won'&&!group.winSeed)group.winSeed=seed
    }
  }
  console.log('blind',name,Object.values(g).reduce((sum,v)=>sum+(v.won||0),0),'/288')
}

const result={seeds,targets,feels,lossColumns:'seed target feel ticks score reasonOrBaseStatus',...report}
const digest=data=>createHash('sha256').update(data).digest('hex')
for(const [name,payload] of [['pressure.json',result],['counterexamples.json',evidence]]){
  const url=new URL(name,import.meta.url),data=JSON.stringify(payload)+'\n'
  if(process.argv.includes('--save'))writeFileSync(url,data,{flag:'wx'})
  else assert.equal(digest(readFileSync(url)),digest(data),name+' 已变化，请复核')
  console.log(name,digest(data))
}
