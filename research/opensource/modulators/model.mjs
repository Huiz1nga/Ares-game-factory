// 六组原创离散模型。A、B 共用动作、初始状态与时间轴。原仓只提供机制观察。
// winner=-1 表示平手。小数仅用于画面插值，判定域全部使用整数。
export const axes = [
  {
    id:'tide', tab:'海钓', title:'这一竿，收还是放？', label:'鱼的冲力', unit:'格',
    lo:1, hi:8, step:1, a:3, b:7, actions:['拉紧收线','松线卸力'], select:0,
    intro:'初始张力 4 格。拉紧能收 8 米，张力到 10 就断。松线始终能保住 3 米。',
    shift:'冲力到 6 格，拉紧从抢进度变成断线。让玩家先看见鱼发力，松线才有意义。',
    metric:'米', links:['line','surge'],
    idea:'把张力上限和卸力退让分开，预告峰值再让人选。',
    boundary:'只算当次净收线，忽略下回合积累。不能照套上游的归一化速率。'
  },
  {
    id:'tea', tab:'茶铺', title:'先上哪一份？', label:'等茶时限', unit:'秒',
    lo:1, hi:7, step:1, a:3, b:6, actions:['先做茶','先烤饼'], select:1,
    intro:'一人做两单。茶用 1 秒赚 6 分，饼用 4 秒赚 4 分。饼只等 4 秒，压线算准时。',
    shift:'客人肯等到第 5 秒，先烤饼就能两单全收。提前亮出等候时间，排队才值得算。',
    metric:'分', links:['patience','queue'],
    idea:'让两份订单共享工位，改变离队时限就能改变最优顺序。',
    boundary:'确定性离队，服务不可中断。随机放弃率不等同于等待秒数。'
  },
  {
    id:'leap', tab:'跃谷', title:'再晚一步，够得着吗？', label:'离台宽限', unit:'帧',
    lo:0, hi:6, step:1, a:1, b:4, actions:['边缘起跳','晚 3 帧跳'], select:1,
    intro:'在边缘跳得 4 分。晚 3 帧跳可以摘星得 7 分，超过宽限就掉下去。每秒 60 帧。',
    shift:'宽限到 3 帧就能摘星。加宽容错后，冒险的晚跳也可能成为最高分路线。',
    metric:'分', links:['grace','edge','buffer'],
    idea:'分别验证离开平台后和触地前的窗口，检查扣时与判定的先后。',
    boundary:'只算离台后宽限，等于上限仍有效。没有空跳或落地前缓存。轨迹为示意。'
  },
  {
    id:'route', tab:'星港', title:'多停一站，划算吗？', label:'每段起航费', unit:'点',
    lo:2, hi:14, step:1, a:5, b:11, actions:['直达终点','停靠补给'], select:1,
    intro:'终点给 24 点，全程燃料固定花 8 点。停靠再赚 8 点，但航程拆成两段，要付两次起航费。',
    shift:'每段花 8 点刚好打平。再贵一点，直达反而更赚。别让过站奖励永远覆盖成本。',
    metric:'点', links:['fuel','engine'],
    idea:'把距离成本与每段固定成本分开，同路程多停一次才有代价。',
    boundary:'结算允许负净值，默认一定有钱出发。未模拟资金不足、升级和最低收费。'
  },
  {
    id:'snow', tab:'雪运', title:'把货交给哪座站？', label:'松手后滑行', unit:'格',
    lo:0, hi:2, step:1, a:0, b:2, actions:['选近站','选远站'], select:0,
    intro:'选站后推一次，先走 1 格再滑行。近站在第 1 格，远站在第 3 格。正好送达得 6 分，每差一格少 3 分。',
    shift:'多滑 1 格，两站一样远。多滑 2 格，直接送远站才准。先画出滑行方向再让人选。',
    metric:'分', links:['ice','par'],
    idea:'起点、推力都不动，只改地面惯性，让目标选择产生反转。',
    boundary:'仅单向离散滑行，没有阻挡和连续摩擦。离站距离扣分为自定。'
  },
  {
    id:'beat', tab:'双拍', title:'稳住长音，还是抢双拍？', label:'双拍容差', unit:'毫秒',
    lo:10, hi:110, step:5, a:35, b:90, actions:['稳住长音','连击两下'], select:1,
    intro:'长音稳得 4 分。双拍首击 2 分，第二下应隔 240 毫秒，落在容差内再加 5 分。可亲手试打。',
    shift:'示范双拍提前 65 毫秒。容差放宽到 65 毫秒就能反超长音。实打后看自己的偏差。',
    metric:'分', links:['guitar','track','late'],
    idea:'回放同一对时间戳，分开观察受理、是否判漏与得分。',
    boundary:'只对比两次按下的间隔，不测音频、延迟或手速上限。长音为固定保底选项。'
  }
]
for (const spec of axes) {
  Object.freeze(spec.links)
  Object.freeze(spec.actions)
  Object.freeze(spec)
}
Object.freeze(axes)

export function axis(id) {
  const item=axes.find(row=>row.id===id)
  if (!item) throw new RangeError('未知场景')
  return item
}

export function play(id, setting, choice, gap=175) {
  const s=axis(id)
  if (!Number.isInteger(setting) || setting<s.lo || setting>s.hi || (setting-s.lo)%s.step ||
      (choice!==0 && choice!==1) || !Number.isInteger(gap) || gap<0 || gap>2000)
    throw new RangeError('请在给定范围内试验')
  switch (id) {
    case 'tide': {
      const tension=4+(choice ? -2 : setting)
      const snapped=tension>=10
      return {score:snapped ? 0 : choice ? 3 : 8, tension, snapped,
        why:choice ? '张力降到 2，保住进度' : '张力 '+tension+(snapped?'，断线':'，收线成功')}
    }
    case 'tea': {
      const tea=choice?5:1, pie=choice?4:5
      const teaOK=tea<=setting, pieOK=pie<=4
      return {score:6*teaOK+4*pieOK, tea,pie,teaOK,pieOK,
        why:'茶 '+tea+' 秒'+(teaOK?'准时':'超时')+' · 饼 '+pie+' 秒'+(pieOK?'准时':'超时')}
    }
    case 'leap': {
      const after=choice?3:0, landed=after<=setting
      return {score:landed?4+choice*3:0, after, landed,
        why:!landed?'晚了 '+(after-setting)+' 帧，坠落':choice?'仍能起跳，摘星落地':'边缘起跳，平稳落地'}
    }
    case 'route': {
      const income=24+8*choice, cost=8+(1+choice)*setting
      return {score:income-cost, income, cost, legs:1+choice,
        why:'收入 '+income+' − 燃料 8 − 起航 '+(cost-8)}
    }
    case 'snow': {
      const stop=1+setting, target=1+choice*2, miss=Math.abs(target-stop)
      return {score:6-3*miss, stop,target,miss,
        why:'停在第 '+stop+' 格，'+(miss?(stop>target?'滑过 ':'还差 ')+miss+' 格':'送达')}
    }
    case 'beat': {
      const error=gap-240, hit=Math.abs(error)<=setting
      return choice ? {score:hit?7:2, error,hit,gap,
        why:(error===0?'正中':(error>0?'晚 ':'早 ')+Math.abs(error)+' 毫秒')+(hit?'，双拍命中':'，只中首拍')} :
        {score:4, why:'长音完整，保底得分'}
    }
  }
}

export function match(id, setting, gap=175) {
  const results=[0,1].map(choice=>play(id,setting,choice,gap))
  const delta=results[1].score-results[0].score
  return {setting,results,winner:delta===0?-1:Number(delta>0)}
}

export function bands(id, gap=175) {
  const s=axis(id), runs=[]
  for(let n=s.lo;n<=s.hi;n+=s.step){
    const {winner}=match(id,n,gap)
    if(runs.at(-1)?.winner===winner) runs.at(-1).end=n
    else runs.push({start:n,end:n,winner})
  }
  return runs
}

// 可贴到内部制作单的复现步骤，A 作为固定参照。
export function brief(id, setting, action, gap=175) {
  const s=axis(id)
  const a=play(id,s.a,action,gap)
  const b=play(id,setting,action,gap)
  function verdict(value){
    const index=match(id,value,gap).winner
    return index<0?'平手':s.actions[index]
  }
  const timing=id==='beat'?'，双拍间隔固定 '+gap+' 毫秒':''
  const param=s.label+'从 '+s.a+' '+s.unit+' 调到 '+setting+' '+s.unit
  return '两局都选「'+s.actions[action]+'」'+timing+'。'+
    (setting===s.a?'两局参数相同，先验证结果一致':'只把'+param)+'。'+
    'A 得 '+a.score+' '+s.metric+'，B 得 '+b.score+' '+s.metric+'。'+
    '两招都试过，再比最优选择。A 为「'+verdict(s.a)+'」，B 为「'+verdict(setting)+'」。'
}
