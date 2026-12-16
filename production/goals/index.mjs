// 可选进阶目标。只读公开快照，规则不接触按键、时钟、随机数或绘制。
function decisionRule(config) {
  const {engine,pattern,target=5}=config||{}
  if(![3,5,7].includes(target))return null
  const half=Math.floor(target/2)
  const count=(title,summary,tip,label,required,read)=>({
    title,summary,tip,
    check(s){
      const current=read(s)
      return {progress:label+' '+current+'/'+required,complete:current>=required}
    }
  })
  switch(engine+'.'+pattern){
    case 'workshop.sweep':
      return count('整车出货','交付至少 '+half+' 个大单','攒两块木板，在发货处按 ↑ 选大单。扩建后别忘了备料。',
        '大单',half,s=>s.shipped-s.score)
    case 'workshop.switch':
      // 每笔普通报价为 4，每笔高价为 7。先扣掉添炉加成，再还原成交笔数。
      return count('看价开店','至少 '+half+' 次以 7 币成交','看客人预算，按 ↑ 报 7，按 ↓ 报 4。添炉奖励不计入报价。',
        '高价成交',half,s=>(s.revenue-s.upgrade.bonus-4*s.score)/3)
    case 'workshop.pulse':
      return count('丰收账本','累计销售额达到 '+target*7+' 币','攒两份果汁按 ↑ 接大单，或早升精酿多拿奖励。花钱不扣销售额。',
        '销售额',target*7,s=>s.revenue)
    case 'deck.sweep':
      return count('满能放光','满能打出耗能牌 '+(half+1)+' 次','用绿牌或 ↓ 回收攒到 5 能量，再出左上角费用大于 0 的牌。',
        '满能加成',half+1,s=>s.bursts)
    case 'deck.switch':
      return {
        title:'牌组换新',summary:'加牌至少 '+half+' 次，且替换至少 1 次',tip:'选新牌时按 ↓ 加牌，按 ↑ 换旧牌。找不到旧牌时会改为加牌。',
        check:s=>({progress:'加牌 '+s.additions+'/'+half+' · 替换 '+s.swaps+'/1',complete:s.additions>=half&&s.swaps>=1})
      }
    case 'deck.pulse':
      return count('三色连锁','完成 '+half+' 组绿蓝红连锁','先留足能量，按绿、蓝、红连续出牌。回收会中断连锁。',
        '完整连锁',half,s=>s.chains)
    case 'idle.sweep':
      // 以实际生产量与熔炼次数之差计量，满仓导致的单份产出不算。
      return count('双产不空转','让双产额外炼出 '+half+' 颗晶石','留 8 币开双产。先建楼或扩仓，熔炼时空出两格才多得一颗。',
        '额外晶石',half,s=>s.produced-s.refined)
    case 'idle.switch':
      return {
        title:'择价出售',summary:'卖出至少 '+half+' 颗晶石，均价不低于 5 币',tip:'等报价达到 5 或 6 再卖。低价卖过也能用高价补回来，记得留晶建楼。',
        check(s){
          const balance=s.income-5*s.sold
          const average=s.sold?(s.income/s.sold).toFixed(2):'—'
          return {progress:'售 '+s.sold+'/'+half+' · 均价 '+average+'/5',complete:s.sold>=half&&balance>=0}
        }
      }
    case 'idle.pulse':
      return {
        title:'蓄满再放',summary:'至少爆发 '+half+' 次，平均每次消耗 ≥ 4.5 格',tip:'攒满 5 格再爆发，少蓄了可多做几次满蓄补回。未释放的蓄力不算。',
        check(s){
          const used=s.taps-s.charge
          const need=Math.ceil(4.5*Math.max(half,s.bursts))
          return {progress:'爆发 '+s.bursts+'/'+half+' · 已用 '+used+'/'+need+' 格',
            complete:s.bursts>=half&&used>=need}
        }
      }
    case 'quest.switch':
      return {
        title:'老搭档',summary:'同一对伙伴一起到站 '+(target-1)+' 次',tip:'换过队也能接着累计。配队时重选老搭档，默契能让首颗星翻倍。',
        check(s){
          const best=s.history.reduce((last,visit)=>visit.bond>=(last?.bond||0)?visit:last,null)
          const names=best?best.team.map(id=>s.team.find(p=>p.id===id).name).join('＋'):'搭档'
          const count=best?.bond||0
          return {progress:names+' '+count+'/'+(target-1),complete:count>=target-1}
        }
      }
    case 'story.sweep':
      return {
        title:'接力送信',summary:'首尾由不同伙伴带路，结局两人各留至少 2 心',tip:'看清每次选项的心和油。末幕换另一位带路，回信时可改口。',
        check(s){
          // 试选的后果可能撤回。只认已确认的信件与账本。
          const a=s.history[0]?.actor,last=s.history.at(-1)?.actor
          const {fox,owl}=s.committed
          const finished=s.score===s.target
          const changed=finished&&a!==last
          const lead=a==null?'待选首位':finished?(changed?'已交接':'首尾同伴相同'):'首幕由'+s.people[a]+'带路'
          return {progress:lead+' · 已确认 柚 '+fox+' 砚 '+owl,complete:changed&&fox>=2&&owl>=2}
        }
      }
    default:return null
  }
}

// 不要求已打开挑战。普通版可先用同一配置预览，条件按原胜利与附加要求的顺序展示。
export function goalsFor(config){
  const rule=decisionRule(config)
  if(!rule)return null
  return {title:rule.title,description:rule.summary+'。'+rule.tip,conditions:['完成原局 '+(config.target??5)+' 分目标',rule.summary]}
}

export function wrapGoal(createScene){
  return function createWithGoal(config){
    const scene=createScene(config)
    if(config?.challenge!=='decision')return scene
    const rule=decisionRule(config)
    if(!rule)return scene
    return {...scene,snapshot(){
      const base=scene.snapshot()
      const {progress,complete}=rule.check(base)
      const goal={summary:rule.summary,progress,complete,baseStatus:base.status}
      if(base.status==='won'&&!complete){
        return {...base,status:'lost',hint:'原局完成，进阶未达成 · '+progress+' · 请重试',goal}
      }
      return {...base,goal}
    }}
  }
}
