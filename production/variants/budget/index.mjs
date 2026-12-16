// 行动预算。只读取已完成的业务动作，不接管按键、计时、得分或绘制。
// 可去掉 export 后将整个文件嵌入独立 HTML。只有 challenge === 'budget' 时启用。
export function budgetFor(config){
  const {engine,pattern,target=5}=config||{}
  if(typeof engine!=='string'||typeof pattern!=='string'||![3,5,7].includes(target))return null
  const key=engine+'.'+pattern
  function rule(title,limit,description,tip){
    return {key,title,limit,unit:'格',description,tip,
      conditions:['完成原局 '+target+' 分目标','累计花费不超过 '+limit+' 格']}
  }
  if(key==='workshop.pulse')return rule('合批榨汁',target===3?8:2*target+4,
    '开机榨汁一次 2 格，精酿升级和交单各 1 格。采果免费。',
    '先做一杯交首单，花 6 币精酿。攒四份果再开机，一次出两杯，分两单卖。')
  if(key==='settle.sweep')return rule('先园后宅',target+2,
    '住宅落地时紧邻公园花 1 格，否则花 3 格。水塔、公园、拆除各 1 格，改建按新建筑收。',
    '水塔和公园放在斜对角，两者之间的住宅既有水又省工。拆退材料不退预算。')
  if(key==='dispatch.switch')return rule('少跑空程',target+1,
    '派出、召回、改派每艘各 1 格。驻岛生产和装箱自动进行，不额外收费。',
    '先给果园和纸坊各一艇。攒满两仓，用 ↓ 调一艘去装箱，再看下单补料。')
  return null
}

export function wrapBudget(createScene){
  return function createBudgetScene(config){
    if(config?.challenge!=='budget')return createScene(config)
    const rule=budgetFor(config)
    if(!rule)throw new RangeError('此玩法没有可用的行动预算')
    const {challenge,...core}=config
    const scene=createScene(core)
    const work=core.engine==='workshop',town=core.engine==='settle'
    const expected=work?['produced','level','score']:town?['placed','replaced','removed']:['dispatches','transfers','recalls']
    const names=work?{press:'榨汁',upgrade:'精酿',deliver:'交单'}:town?
      {water:'水塔',park:'公园',near:'园边住宅',home:'普通住宅',remove:'拆除'}:
      {send:'派出',recall:'召回',transfer:'改派'}
    let spent,tick,last,counts,firstOver,previous
    function read(){
      const s=scene.snapshot()
      if(s.pattern!==core.pattern||s.target!==core.target||expected.some(k=>!Number.isSafeInteger(s[k])||s[k]<0)||
        (s.engine&&s.engine!==core.engine))throw new Error('场景公开状态与预算规则不匹配')
      return s
    }
    function start(){
      previous=read();spent=0;tick=0;last=null;firstOver=null
      if(previous.status!=='playing'||expected.some(k=>previous[k]))throw new Error('请从未操作的新局开始预算')
      counts=Object.fromEntries(Object.keys(names).map(k=>[k,0]))
    }
    start()
    function price(code){return code==='home'?3:code==='press'?2:1}
    function quote(code){return {code,label:names[code],cost:price(code)}}
    function building(s,id,kind){
      if(kind==='remove'||kind==='empty')return 'remove'
      if(kind!=='home')return kind
      const row=Math.floor(id/s.cols),col=id%s.cols
      const park=s.tiles.some((v,i)=>v==='park'&&Math.abs(i%s.cols-col)+Math.abs(Math.floor(i/s.cols)-row)===1)
      return park?'near':'home'
    }
    function next(s){
      if(s.status!=='playing')return null
      if(work)return s.selected?quote(['','press','deliver','upgrade'][s.selected]):{code:'fruit',label:'采果',cost:0}
      if(town){
        if(s.phase!=='choose'||!s.preview?.changed||!s.preview.legal)return null
        return quote(building(s,s.cursor,s.preview.kind))
      }
      return s.pending?quote(s.pending):null
    }
    function pay(code){
      if(!Object.hasOwn(names,code))throw Error('未识别的计费动作')
      const entry=quote(code)
      counts[code]++;spent+=entry.cost
      last={tick,...entry,total:spent}
      if(spent>rule.limit&&!firstOver)firstOver=last
    }
    function step(dt,input){
      const a=previous
      scene.step(dt,input)
      const b=read()
      if(a.status==='playing'){
        if(Number.isFinite(dt)&&dt>0)tick++
        if(expected.some(k=>b[k]<a[k]))throw Error('累计动作倒退，请用 reset 重开')
        if(work){
          // 一次开机可能产两杯，按开机动作收费。订单用分差，避免最后一单漏算。
          if(b.produced>a.produced)pay('press')
          if(b.level>a.level)pay('upgrade')
          if(b.score>a.score)pay('deliver')
        }else if(town){
          if(b.placed+b.removed+b.replaced>a.placed+a.removed+a.replaced)
            pay(building(a,b.last.id,b.last.after))
        }else{
          // 同一帧可能有送达、收成或多条排队命令。只按实际执行的计数器差额。
          for(const [k,code] of [['dispatches','send'],['transfers','transfer'],['recalls','recall']])
            for(let i=a[k];i<b[k];i++)pay(code)
        }
      }
      previous=b
    }
    function snapshot(){
      const s=read(),left=rule.limit-spent,over=Math.max(0,-left)
      const baseStatus=s.status,complete=!over&&baseStatus==='won'
      const incoming=next(s)
      const summary=rule.title+' · '+rule.limit+' 格'
      const now=over?'超出 '+over+' 格':'余 '+left+' 格'
      const detail=over?'可重开':complete?'预算达成':baseStatus==='lost'?'原局未完成':
        town&&!incoming?'园边住宅 1，其他住宅 3':!work&&!town?'派、调、撤各 1':incoming.label+' '+incoming.cost
      const progress=now+' · '+detail
      const budget={key:rule.key,limit:rule.limit,spent,left,over,tick,counts:{...counts},
        last:last&&{...last},firstOver:firstOver&&{...firstOver},next:incoming,baseStatus,baseHint:s.hint,complete}
      const goal={summary,progress,complete,baseStatus}
      if(baseStatus==='won'&&over)return {...s,status:'lost',hint:'已完成原局，预算超出 '+over+' 格 · 重开再试',budget,goal}
      return {...s,budget,goal}
    }
    return {...scene,step,snapshot,reset(){scene.reset();start()}}
  }
}
