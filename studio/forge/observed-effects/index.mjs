// Compare two public snapshots from the same run. No time, motion, intention or
// hint text is evidence of an outcome. Labels below come from the game rules.
import {observedEffect as relayEffect} from '../../../production/forge/relay/author/index.mjs'
const list=Array.isArray
const whole=n=>Number.isInteger(n)&&Math.abs(n)<10000
const count=n=>whole(n)&&n>=0
const word=s=>typeof s==='string'&&/^[\u3400-\u9fff]{1,5}$/u.test(s)
const changed=(a,b,k)=>whole(a?.[k])&&whole(b?.[k])?b[k]-a[k]:0
const sign=n=>n>0?'+'+n:'−'+(-n)
const pair=(a,b,key,label)=>changed(a,b,key)?label+sign(b[key]-a[key]):''
const sameList=(a,b)=>list(a)&&list(b)&&a.length===b.length
const different=(a,b)=>sameList(a,b)&&a.some((v,i)=>v!==b[i])
const cell=(s,i)=>count(i)&&count(s.cols)&&s.cols&&count(s.rows)&&i<s.cols*s.rows?
  (Math.floor(i/s.cols)+1)+'行'+(i%s.cols+1)+'列':''
function line(...parts){
  let text=''
  for(const p of parts){
    if(!p)continue
    const next=text?text+'，'+p:p
    if(next.length<=22)text=next
  }
  return text
}

function harvest(a,b){
  const x=a.inventory,y=b.inventory
  if(!list(x?.fruit)||!list(y?.fruit)||!count(b.capacity)||!count(b.coins))return ''
  const money=pair(a,b,'coins','金币'),fruit=y.fruit.length-x.fruit.length
  if(b.score>a.score)return line('交付果汁'+(b.score-a.score)+'瓶',money)
  if(changed(a,b,'failures')>0)return '拉枝过紧，已连续失手'+b.failures+'次'
  if(changed(a,b,'capacity')>0)return line('果袋扩到'+b.capacity+'格',money)
  if(x.press===false&&y.press===true)return line('买下压榨器',money)
  if(!x.juice&&y.juice)return line('果汁已上架','袋中剩'+y.fruit.length+'枚果实')
  if(fruit||money)return line(fruit?'袋中果实'+sign(fruit):'',money)
  if(!sameList(a.plots,b.plots))return ''
  const events=[]
  for(const [i,p] of b.plots.entries()){
    const q=a.plots[i]
    if(!p||!q)continue
    const name='第'+(i+1)+'格'
    if(p.state!==q.state){
      if(p.state==='withered')events.unshift(name+'枯萎')
      if(p.state==='ripe')events.push(name+'成熟')
      if(p.state==='growing')events.push(name+'已播种')
    }else if(changed(q,p,'stage')>0)events.push(name+'长了一阶')
    else if((p.watered&&!q.watered)||changed(q,p,'moistureRounds')>0)events.push(name+'已浇水')
  }
  return line(...events)
}

function traverse(a,b){
  if(!Number.isFinite(a.fuel)||!Number.isFinite(b.fuel)||a.fuel<0||b.fuel<0)return ''
  const fuel=b.fuel?'灯油剩'+Math.ceil(b.fuel):'灯油耗尽'
  const spring=changed(a,b,'visited')>0?'在蓝泉补过油':''
  if(b.score>a.score)return line('点亮'+(b.score-a.score)+'盏营灯',spring,fuel)
  if(spring)return line(spring,fuel)
  if(sameList(a.branches,b.branches)){
    const route=b.branches.find((v,i)=>a.branches[i]===''&&(v==='near'||v==='spring'))
    if(route)return line(route==='near'?'走了近路':'走了蓝泉那侧',fuel)
  }
  // The visible gauge rounds up. Walking consumes oil, standing still does not.
  return Math.ceil(b.fuel)<Math.ceil(a.fuel)?fuel:''
}

function survive(a,b){
  const gold=changed(a,b,'gold'),wind=changed(a,b,'wind')
  if(gold<0||wind<0||gold+wind!==b.score-a.score)return ''
  const blocked=changed(a,b,'blocks'),hits=changed(a,b,'hp')
  const shield=gold&&b.shield===1?'护盾在身':gold?'拾取护盾'+gold+'次':''
  return line(hits<0?'掉了'+(-hits)+'颗心':'',blocked>0?'护盾挡了'+blocked+'次':'',
    shield,wind?'拾到'+wind+'枚提速光团':'',changed(a,b,'dodges')>0?'闪过追兵':'')
}

function dispatch(c,a,b){
  const craft=c.pattern==='switch',names=craft?['果园','纸坊','装箱']:['西港','云桥','东港']
  const wins=b.score-a.score,misses=changed(a,b,'misses')
  const result=wins>0?(craft?'送出'+wins+'盒':c.pattern==='pulse'?'起航'+wins+'班':'送达'+wins+'单'):''
  const cost=misses>0?'错过'+misses+(c.pattern==='pulse'?'班':'单'):''
  const outcome=line(result,cost,pair(a,b,'lives','爱心'))
  if(craft&&different(a.stock,b.stock)&&b.stock.length===2&&b.stock.every(count))
    return line(outcome,'库存有'+b.stock[0]+'份果、'+b.stock[1]+'张纸')
  if(!sameList(a.lanes,b.lanes)||b.lanes.length!==3)return ''
  const route=[]
  for(const [i,v] of b.lanes.entries()){
    const u=a.lanes[i]
    if(!u||!v||v.id!==i||u.id!==i||!count(v.workers)||!count(v.incoming)||
      v.assigned!==v.workers+v.incoming||v.assigned>2)return ''
    if(u.workers===v.workers&&u.incoming===v.incoming)continue
    if(v.workers)route.push(names[i]+'已到'+v.workers+'艇')
    if(v.incoming)route.push(names[i]+'在途'+v.incoming+'艇')
    if(!v.assigned&&u.assigned>0)route.push(names[i]+'已无派艇')
  }
  return line(outcome,...route,changed(a,b,'available')?'空闲'+b.available+'艇':'')
}

function story(a,b){
  // In the reply phase, stock, clues and even ending can still be previews.
  const x=a.committed,y=b.committed
  if(!x||!y||!list(a.history)||!list(b.history))return ''
  if(b.history.length>a.history.length){
    const heart=k=>changed(x,y,k)?(k==='fox'?'阿柚':'小砚')+sign(y[k]-x[k])+'心':''
    return line(pair(x,y,'oil','灯油'),pair(x,y,'rope','绳索'),heart('fox'),heart('owl'))
  }
  return changed(a,b,'revisions')<0?'改口机会剩'+b.revisions+'次':''
}

function deck(a,b){
  if(changed(a,b,'additions')>0&&count(b.deckSize))return '添了新牌，牌组共'+b.deckSize+'张'
  if(changed(a,b,'swaps')>0)return '已换掉'+(b.swaps-a.swaps)+'张牌'
  if(changed(a,b,'plays')<=0)return ''
  const lit=b.score-a.score
  return line(lit>0?'点亮'+lit+'盏灯':b.plays===a.plays+1&&b.last?.event==='recycle'?'回收一张牌':'',
    pair(a,b,'energy','能量'),pair(a,b,'light',lit?'余光':'灯光'),
    changed(a,b,'chains')>0?'完成连携':'')
}

function workshop(a,b){
  if(!word(b.rawName)||!word(b.goodName)||!count(b.raw)||!count(b.goods))return ''
  const goods=pair(a,b,'goods',b.goodName),raw=pair(a,b,'raw',b.rawName),coins=pair(a,b,'coins','金币')
  return line(b.score>a.score?'已交'+(b.score-a.score)+'单':'',changed(a,b,'level')>0?'工坊升级':'',
    changed(a,b,'rejected')>0?'报价被拒':'',goods,raw,coins)
}

function idle(a,b){
  // Passive mining and rent alone do not demonstrate a choice.
  if(b.score>a.score)return line('建成'+(b.score-a.score)+'座楼',pair(a,b,'crystals','晶石'))
  if(changed(a,b,'bursts')>0)return line('已爆发'+(b.bursts-a.bursts)+'次',count(b.charge)?'蓄力剩'+b.charge+'格':'')
  if(changed(a,b,'charge')>0)return '已蓄力'+b.charge+'格'
  if(changed(a,b,'sold')>0)return line('卖出'+(b.sold-a.sold)+'颗晶石',changed(a,b,'income')>0?'收入'+(b.income-a.income)+'币':'')
  if(changed(a,b,'invested')<=0)return ''
  return line(changed(a,b,'quarry')>0?'矿场升级':'',changed(a,b,'furnace')>0?'熔炉升级':'',
    changed(a,b,'warehouse')>0?'晶仓升级':'',!a.double&&b.double?'开启双产':'','投入'+(b.invested-a.invested)+'币')
}

function quest(a,b){
  const peers=list(b.active)&&b.active.length===2&&b.active.every(p=>word(p?.name))
  const changedTeam=peers&&list(a.active)&&b.active.some((p,i)=>a.active[i]?.id!==p.id)
  const job=b.mission?.decision
  const choice=job&&job!==a.mission?.decision?
    (job==='train'?'学了双收术':job==='rest'&&count(b.stamina)?'野炊后体力'+b.stamina:job==='fruit'?'接了果园采收':job==='star'?'接了追星快递':''):''
  const progress=b.score>a.score?'完成'+(b.score-a.score)+'份委托':''
  return line(progress,choice,changedTeam?b.active.map(p=>p.name).join('和')+'同行':'',
    pair(a,b,'experience','经验'),pair(a,b,'stamina','体力'),pair(a,b,'charges','双收次数'),
    changed(a,b,'stars')>0?pair(a,b,'stars','星星'):'',changed(a,b,'fruits')>0?pair(a,b,'fruits','果子'):'')
}

function settle(a,b){
  const names={water:'水塔',home:'住宅',park:'公园',power:'风塔',mine:'矿场',mill:'工坊',tree:'花树',pond:'池塘'}
  if(!different(a.tiles,b.tiles))return ''
  const i=b.last?.id
  if(!count(i)||a.tiles[i]===b.tiles[i])return ''
  const id=b.tiles[i],prev=b.last.before
  if(id!==b.last.after)return ''
  const what=id==='empty'&&Object.hasOwn(names,prev)?'拆除'+names[prev]:
    Object.hasOwn(names,id)?'建好'+names[id]:''
  return what?line(what,pair(a,b,'money','材料'),pair(a,b,'population','居民')):''
}

function board(c,a,b){
  const d=k=>changed(a,b,k),win=b.score-a.score
  const step=count(b.remaining)?'还剩'+b.remaining+'步':''
  switch(c.engine){
    case 'circuit': {
      if(d('moves')<=0||!sameList(a.tiles,b.tiles))return ''
      const n=b.tiles.filter((v,i)=>count(v?.ports)&&v.ports!==a.tiles[i]?.ports).length
      return line(n?n+'格接口改变':'',win?'亮灯数'+sign(win):'',step)
    }
    case 'logic': {
      if(!d('turn'))return ''
      if(d('turn')<0)return d('rewinds')>0?line('已撤回',step):''
      const location=cell(b,b.player)
      const push=different(a.boxes,b.boxes)
      return line(push?'推了箱子':location?'停在'+location:'',win>0?'完成'+win+'格':'',step)
    }
    case 'collect': {
      if(d('hp')<0)return line(c.pattern==='pulse'?'配对失败':'摆件没放对',pair(a,b,'hp','爱心'))
      if(win>0)return c.pattern==='switch'?'排好'+win+'列':c.pattern==='pulse'?'配成'+win+'对':'摆好'+win+'件'
      if(!different(a.board,b.board))return ''
      const position=cell(b,b.last?.to)
      return position?'摆件移到'+position:''
    }
    case 'merge': {
      if(d('moves')<=0)return ''
      return line(d('cleared')>0?'消掉'+d('cleared')+'枚':c.pattern==='switch'?'合并了'+d('moves')+'次':'',
        win>0?'得'+win+'分':'',step)
    }
    case 'tactics': {
      if(d('turn')<=0)return ''
      const position=cell(b,b.unit)
      const land=list(a.land)&&list(b.land)?b.land.length-a.land.length:0
      const lamps=list(b.lamps)&&list(a.lamps)&&b.lamps.some(l=>count(l?.cell)&&!a.lamps.some(q=>q?.cell===l.cell))
      return line(pair(a,b,'hp','爱心'),win>0?'得'+win+'分':'',land?'领地'+sign(land)+'格':'',
        lamps?'新灯已亮':'',position&&b.unit!==a.unit?'移到'+position:'')
    }
    case 'construct': {
      const change=pair(a,b,'stock',word(b.material)?b.material:'材料')
      const newCell=list(b.built)&&list(a.built)&&b.built.find(i=>!a.built.includes(i))
      const pos=cell(b,newCell)
      return line(win>0?'送出'+win+'份礼物':'',pos?'铺在'+pos:'',change,pair(a,b,'lives','爱心'))
    }
    case 'deduce': {
      if(win>0)return '已送达'+win+'站'
      if(d('lives')<0)return line('核对出错',pair(a,b,'lives','爱心'))
      if(!different(a.proof,b.proof)||b.proof.length!==2)return ''
      const n=b.proof.filter(count).length
      return n?'已核对'+n+'条记录':'已撤回标记'
    }
    default:return ''
  }
}

function expedition(a,b){
  if(changed(a,b,'dropped')>0)return '返船时掉了'+(b.dropped-a.dropped)+'枚贝'
  if(changed(a,b,'saved')>0)return line('已存入'+(b.saved-a.saved)+'枚贝',pair(a,b,'score','得分'))
  if(!list(a.cargo)||!list(b.cargo)||!count(b.load)||!count(b.capacity))return ''
  const kinds={sun:'日贝',moon:'月贝',amber:'深贝',pearl:'浅贝',shell:'贝'}
  const pick=b.cargo.find(t=>t&&Object.hasOwn(kinds,t.kind)&&!a.cargo.some(u=>u?.id===t.id))
  return pick?line('带上了'+kinds[pick.kind],'负重'+b.load+'/'+b.capacity):''
}

function relay(c,a,b){
  // Full snapshots include the active partner. Retain the counter-only format for old summaries.
  if(a.active!=null||b.active!=null)return relayEffect(c,a,b)
  const energy=c.pattern==='sweep'?'脚力':c.pattern==='switch'?'路钱':'体力'
  return line(b.score>a.score?'点亮'+(b.score-a.score)+'盏灯':'',changed(a,b,'passes')>0?'已交灯':'',
    changed(a,b,'opens')>0?'桥已常开':'',changed(a,b,'misses')>0?'错过划桨时机':'',
    changed(a,b,'perfect')>0?'划中金心':'',pair(a,b,'energy',energy))
}

// Host contract: pass full detached scene/player snapshots, reset the baseline
// on restart, and suppress the message when the returned string is empty.
export function observedEffect(config,beforeSnapshot,afterSnapshot){
  const c=config,a=beforeSnapshot,b=afterSnapshot
  if(!c||!a||!b||a.status!=='playing'||!['playing','won','lost'].includes(b.status))return ''
  if(!count(a.score)||!count(b.score)||!count(a.target)||!a.target||a.target!==b.target||
    a.score>=a.target||b.score>b.target||b.status==='won'&&b.score!==b.target)return ''
  if(c.engine!=='harvest'&&!['sweep','switch','pulse'].includes(c.pattern))return ''
  for(const key of ['engine','pattern','world','feel','target','difficulty','seed']){
    if(a[key]!=null&&b[key]!=null&&a[key]!==b[key]||
       c[key]!=null&&(a[key]!=null&&c[key]!==a[key]||b[key]!=null&&c[key]!==b[key]))return ''
  }
  if(b.tick<a.tick||b.time<a.time)return ''
  const win=b.score-a.score,d=k=>changed(a,b,k)
  if(win<0&&!['logic','circuit','settle'].includes(c.engine))return ''
  const hp=pair(a,b,'hp','爱心'),lives=pair(a,b,'lives','爱心')
  switch(c.engine){
    case 'harvest':return harvest(a,b)
    case 'traverse':return traverse(a,b)
    case 'survive':return survive(a,b)
    case 'dispatch':return dispatch(c,a,b)
    case 'story':return story(a,b)
    case 'deck':return deck(a,b)
    case 'workshop':return workshop(a,b)
    case 'idle':return idle(a,b)
    case 'settle':return settle(a,b)
    case 'quest':return quest(a,b)
    case 'expedition':return expedition(a,b)
    case 'promise':return line(win?'送达 +'+win:'',b.phase==='dispatch'&&a.phase!=='dispatch'?(b.route==='boat'?'送油换人情，下步可请船':'留油点灯，下步不能请船'):'',d('time')<0?'绕岸用去一次余时':'')
    case 'roster':return line(win?'得分 +'+win:'',d('hearts')<0?'失去一颗心':'',b.resting!==a.resting&&b.players?.[b.resting]?b.players[b.resting].name+' 轮休':'')
    case 'relay':return relay(c,a,b)
    case 'drive':return line(win?'通过'+win+'个检查点':'',
      b.status==='lost'?(b.reason==='missed'?'错过检查点':b.reason==='offroad'?'驶离赛道':''):'')
    case 'jump':return line(win?'收集'+win+'枚星印':'',b.status==='lost'?'跌出云层':
      !win&&b.grounded&&count(b.platform)&&b.platform>a.lastPlatform?'落在前方平台':'')
    case 'fly':return line(win?'穿过'+win+'道航门':'',d('misses')>0?'错过'+d('misses')+'道航门':'')
    case 'aim':return line(win?'拍中'+win+'个目标':'',d('misses')>0?'拍空'+d('misses')+'次':'')
    case 'duel':return line(win?'回弹得分'+win+'次':'',hp,d('dodges')>0?'躲过'+d('dodges')+'次':'')
    case 'pulse':return line(d('hits')>0?'击中'+d('hits')+'拍':'',d('misses')>0?'错过'+d('misses')+'拍':'',lives)
    case 'sport':return line(win?(c.pattern==='sweep'?'进球':c.pattern==='pulse'?'进洞':'得分')+win+'次':'',hp)
    case 'stealth':{
      const marks=s=>s.pads.filter(p=>p?.marked===true).length
      const gain=sameList(a.pads,b.pads)?marks(b)-marks(a):0
      const pos=!b.moving&&d('steps')>0&&count(b.x)&&count(b.y)&&b.x<b.cols&&b.y<b.rows&&
        (b.x!==a.x||b.y!==a.y)?cell(b,b.y*b.cols+b.x):''
      return line(win?'投递'+win+'封信':'',lives,gain>0?'收集'+gain+'枚爪印':'',pos?'停在'+pos:'')
    }
    default:return board(c,a,b)
  }
}

