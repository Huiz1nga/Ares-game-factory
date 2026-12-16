// 造场实验 19。输入由调用者提供，所有分支从同一工厂重新创建，不写入场景状态。
export const buttons=Object.freeze(['left','right','up','down','action'])
export const rate=60
const maxTicks=18000
const dictionary=o=>o!==null&&typeof o==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(o))
function requireThat(test,msg){
  if(!test)throw new TypeError(msg)
}
function keysOf(o,allowed,where){
  requireThat(dictionary(o)&&Object.keys(o).every(k=>allowed.includes(k)),where+' 含不支持的字段或格式')
}
function toMask(f){
  if(Number.isInteger(f)&&f>=0&&f<=31)return f
  keysOf(f,buttons,'输入')
  let n=0
  for(let i=0;i<buttons.length;i++)if(Object.hasOwn(f,buttons[i])){
    requireThat(typeof f[buttons[i]]==='boolean','每个键必须是布尔值')
    if(f[buttons[i]])n+=1<<i
  }
  return n
}
export function unpack(f){
  const mask=toMask(f)
  return Object.fromEntries(buttons.map((k,i)=>[k,!!(mask&1<<i)]))
}
const fields={
  roster:{outcome:['status','score','hearts','resting','needRescue'],cost:['hearts'],response:['selected']},
  pulse:{outcome:['status','score','hits','misses','lives','combo','perfect','repairs'],cost:['lives','misses'],response:['holding']},
  fallback:{outcome:['status','score'],cost:[],response:[]}
}
const administrative=/^(?:seed|engine|world|feel|pattern|difficulty|target|selected|holding|progress|serial|age|held|repeat|dir|pressed|event|reason|hint|attempts|ignored|last|phase|.*(?:tick|time|clock|frame|timer|timestamp|ageMs|delta|timestampMs|input|elapsed|duration|countdown).*)$/i
function profile(engine,extensions){
  const def=Object.hasOwn(fields,engine)?fields[engine]:fields.fallback
  const limits={},extra=[],responses=[]
  requireThat(Array.isArray(extensions)&&extensions.length<=12,'扩展字段最多 12 个')
  for(const item of extensions){
    keysOf(item,['key','epsilon','unit','kind'],'扩展字段')
    const {key,unit,epsilon=0,kind='outcome'}=item
    requireThat(kind==='outcome'||kind==='response','请区分结算值 outcome 和连续反馈 response')
    requireThat(typeof key==='string'&&/^[A-Za-z][A-Za-z0-9_]{0,47}$/.test(key)&&!administrative.test(key)&&!Object.hasOwn(Object.prototype,key),'请使用可见玩法结果字段，禁止时钟、提示或按键等字段')
    requireThat(!def.outcome.includes(key)&&!def.response.includes(key)&&!Object.hasOwn(limits,key),'结果字段不能重复')
    requireThat(Number.isFinite(epsilon)&&epsilon>=0&&typeof unit==='string'&&unit.trim().length>0,'请声明单位与非负容差')
    if(kind==='response')responses.push(key)
    else extra.push(key)
    limits[key]=epsilon
  }
  return {...def,outcome:[...def.outcome,...extra],response:[...def.response,...responses],limits}
}
function configKey(c){
  requireThat(dictionary(c)&&Number.isSafeInteger(c.seed),'需要显式相同的整数种子')
  const names=Object.keys(c).sort()
  requireThat(names.every(k=>typeof c[k]==='string'||typeof c[k]==='boolean'||Number.isFinite(c[k])),'配置仅支持扁平 JSON 标量')
  return JSON.stringify(names.map(k=>[k,c[k]]))
}
function normalize(t){
  keysOf(t,['config','hz','startTick','frames'],'输入段')
  requireThat(t.hz===rate&&t.startTick===0,'须从第 0 帧开始，固定 60 Hz')
  requireThat(Array.isArray(t.frames)||t.frames instanceof Uint8Array,'需要布尔帧数组或五位掩码数组')
  requireThat(t.frames.length>0&&t.frames.length<=maxTicks,'每段长度应在 1 至 18000 帧')
  return {config:configKey(t.config),frames:Array.from(t.frames,toMask)}
}
function differences(a,b,names,epsilon={}){
  return names.filter(k=>a[k]!==b[k]&&!(typeof a[k]==='number'&&Math.abs(a[k]-b[k])<=(epsilon[k]??0)))
}
function pick(row,keys){return Object.fromEntries(keys.map(k=>[k,row[k]]))}
function resultAt(a,b,names,i,j=i){
  return {tick:Math.min(i,j),verifiedAt:Math.max(i,j),aTick:i,bTick:j,fields:names,a:pick(a,names),b:pick(b,names)}
}
function firstAligned(a,b,names,limits){
  for(let i=0;i<a.length;i++){
    const d=differences(a[i],b[i],names,limits)
    if(d.length)return resultAt(a[i],b[i],d,i)
  }
  return null
}
// 先得出每侧独立发生的离散结果，再按变更顺序比较。时间对齐差与实际结果差并列报告。
function ordered(a,b,names,limits){
  function events(rows){
    const list=[0]
    for(let i=1;i<rows.length;i++){
      if(differences(rows[list.at(-1)],rows[i],names,limits).length)list.push(i)
    }
    return list
  }
  const x=events(a),y=events(b)
  const counts=[x.length-1,y.length-1]
  for(let i=1;i<Math.min(x.length,y.length);i++){
    const l=x[i],r=y[i]
    const delta=differences(a[l],b[r],names,limits)
    if(delta.length)return {first:{...resultAt(a[l],b[r],delta,l,r),ordinal:i},counts,pending:null}
  }
  const n=Math.min(x.length,y.length)
  const pending=x.length===y.length?null:{side:x.length>y.length?'A':'B',tick:x[n]??y[n],ordinal:n}
  return {first:null,counts,pending}
}
function simulate(factory,cfg,frames,spec){
  const instance=factory({...cfg})
  const keys=[...spec.outcome,...spec.response]
  requireThat(instance&&typeof instance.step==='function'&&typeof instance.snapshot==='function','场景须提供 step 和 snapshot')
  const data=[]
  let ended=false
  try{
    for(let i=0;i<=frames.length;i++){
      if(ended){data.push(data.at(-1));continue}
      if(i>0)instance.step(1/rate,unpack(frames[i-1]))
      const snap=instance.snapshot()
      requireThat(dictionary(snap),'无公开快照')
      if(snap.tick!==undefined)requireThat(snap.tick===i,'场景 tick 与输入轴不一致，帧 '+i)
      for(const name of Object.keys(cfg))if(Object.hasOwn(snap,name))requireThat(snap[name]===cfg[name],'场景配置不一致 '+name)
      requireThat(['playing','lost','won'].includes(snap.status)&&Number.isFinite(snap.score),'快照必须有合法状态与分数')
      requireThat(i||snap.status==='playing','必须从未开始的一局重放')
      const row=pick(snap,keys)
      for(const k of keys){
        const v=row[k]
        requireThat(typeof v==='boolean'||Number.isFinite(v)||(k==='status'&&typeof v==='string'),'缺失或无效的观察值 '+k)
        if(spec.limits[k]>0)requireThat(typeof v==='number','带容差的字段须为数值')
      }
      data.push(row)
      ended=snap.status!=='playing'
    }
  }finally{instance.dispose?.()}
  return data
}
function classify(a,b,spec){
  const response=firstAligned(a,b,spec.response,spec.limits)
  const aligned=firstAligned(a,b,spec.outcome,spec.limits)
  const sequence=ordered(a,b,spec.outcome,spec.limits)
  const cost=firstAligned(a,b,spec.cost)
  const finish=differences(a.at(-1),b.at(-1),spec.outcome,spec.limits)
  const state=sequence.first?'outcome':sequence.pending?'pending':aligned?'timing-only':response?'response-only':'no-effect'
  return {state,firstResponse:response,firstAligned:aligned,firstOutcome:sequence.first,
    firstCostAligned:cost,pending:sequence.pending,changes:sequence.counts,
    final:{a:pick(a.at(-1),spec.outcome),b:pick(b.at(-1),spec.outcome),fields:finish}}
}
export function compareTapes(createScene,left,right,options={}){
  requireThat(typeof createScene==='function','需要同一个创建函数')
  keysOf(options,['extra'],'选项')
  const a=normalize(left),b=normalize(right)
  requireThat(a.config===b.config,'两段必须同种子、同配置')
  requireThat(a.frames.length===b.frames.length,'两段输入必须等长，不自动裁切或补帧')
  const config={...left.config},length=a.frames.length
  const spec=profile(config.engine,options.extra??[])
  let firstInput=null,changedFrames=0,buttonChanges=0
  for(let i=0;i<length;i++){
    const x=a.frames[i],y=b.frames[i]
    if(x===y)continue
    const changed=buttons.filter((_,j)=>((x^y)&1<<j)!==0)
    firstInput??={tick:i+1,a:x,b:y,changed}
    changedFrames++;buttonChanges+=changed.length
  }
  const base={config,hz:rate,frames:length,firstInput,changedFrames,buttonChanges,singleEdit:buttonChanges===1,
    observed:spec.outcome,feedback:spec.response,extra:(options.extra??[]).map(v=>({...v}))}
  const run=frames=>simulate(createScene,config,frames,spec)
  const keys=[...spec.outcome,...spec.response]
  const reject=(scope,mismatch)=>({...base,state:'unstable',scope,mismatch,firstOutcome:null,firstResponse:null,firstAligned:null,firstCostAligned:null})
  // ABBA 反向复演，连同第 0 帧核对。复演一致性严格按原观察值，无容差。
  const one=run(a.frames),two=run(b.frames)
  const bRepeat=firstAligned(two,run(b.frames),keys)
  if(bRepeat)return reject('repeat-b',bRepeat)
  const aRepeat=firstAligned(one,run(a.frames),keys)
  if(aRepeat)return reject('repeat-a',aRepeat)
  const early=firstAligned(one,two,keys)
  if(early&&early.tick<(firstInput?.tick??Infinity))return reject('before-input',early)
  const result={...base,...classify(one,two,spec),replays:4}
  if(!firstInput)result.state='identical'
  if(changedFrames>1){
    // 仅替换 A 的第一处分歧帧，保留 A 的全部后续输入。只回答该帧独自是否足够。
    const edited=a.frames.slice()
    edited[firstInput.tick-1]=firstInput.b
    const alternate=run(edited)
    const repeat=firstAligned(alternate,run(edited),keys)
    if(repeat)return reject('repeat-single',repeat)
    const lead=firstAligned(one,alternate,keys)
    if(lead&&lead.tick<firstInput.tick)return reject('before-single',lead)
    const trial=classify(one,alternate,spec)
    result.firstFrameOnly={state:trial.state,firstOutcome:trial.firstOutcome,final:trial.final}
    result.replays+=2
  }
  return result
}
export function compareInputs(createScene,config,leftFrames,rightFrames,options={}){
  const tape=frames=>({config,hz:rate,startTick:0,frames})
  return compareTapes(createScene,tape(leftFrames),tape(rightFrames),options)
}
