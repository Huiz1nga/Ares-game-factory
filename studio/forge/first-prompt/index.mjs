// One public snapshot in, short plain text out. The host decides when to refresh.
// Scope: before the first point. No clocks, input injection or scene creation.
export function openingPrompt(config, snapshot) {
  const c=config, s=snapshot
  const list=Array.isArray, int=Number.isInteger, num=Number.isFinite
  const natural=x=>int(x)&&x>=0, positive=x=>int(x)&&x>0
  const word=x=>typeof x==='string'&&/^[\u3400-\u9fff]{1,8}$/u.test(x)
  const has=(a,k)=>list(a)&&natural(k)&&k<a.length
  if(!c||!s||s.status!=='playing'||s.score!==0||![3,5,7].includes(c.target)||s.target!==c.target||
     !['sweep','switch','pulse'].includes(c.pattern)||typeof c.engine!=='string')return null
  if(c.seed!=null&&(!positive(c.seed)||c.seed>9999))return null
  for(const [k,values] of [['world',['ink','alpine','neon','dusk']],['difficulty',['easy','normal','hard']],['feel',['flow','snap','weight']]]){
    if(c[k]!=null&&!values.includes(c[k]))return null
  }
  for(const k of ['world','difficulty','feel','engine','pattern','seed']){
    if(s[k]!=null&&c[k]!=null&&s[k]!==c[k])return null
  }
  if(s.mode!=null&&!['ready','playing'].includes(s.mode)&&!(c.engine==='settle'&&['map','choose'].includes(s.mode)))return null
  if(s.pending||s.move>0||s.animating||s.settling>0||s.confirming)return null
  const sweep=c.pattern==='sweep', swap=c.pattern==='switch', pulse=c.pattern==='pulse'
  if(c.engine==='promise'&&sweep&&s.phase==='pledge')return ask('第一封信怎么送？',s.weather==='fog'?'雾天先留油，再点灯':'涨潮先送油，再请船','绕岸需花一次余时，油和人情能留到下一封')
  if(c.engine==='roster'&&sweep&&list(s.players)&&list(s.current)&&list(s.next))return ask('这轮让谁上场？','先看下轮，左右选人，确认出场','出场后要休一轮，选错会扣心')
  const dir=k=>({left:'左',right:'右',up:'上',down:'下'})[k]
  const lr=d=>d<0?'左':d>0?'右':'正中'
  const vertical=d=>d<0?'上':d>0?'下':''
  const angle=(dx,dy)=>!dx&&!dy?'正中':(dx?lr(dx):'')+vertical(dy)
  const board=a=>positive(s.cols)&&positive(s.rows)&&s.cols<=32&&s.rows<=32&&list(a)&&a.length===s.cols*s.rows
  const menu=a=>list(a)&&a.length===4&&a.every(x=>typeof x==='boolean')&&has(a,s.selected)
  function ask(question,check,limit){
    const fields=[question,check,limit]
    if(!question.endsWith('？')||fields.some(x=>!x||x.length>20||/undefined|null|NaN|Infinity|[<>\r\n]/.test(x)))return null
    return {question,check,limit}
  }

  switch(c.engine){
    case 'dispatch': {
      // A reservation is not an arrival. Ignore the next window until it is current.
      const lanes=s.lanes
      if(!list(lanes)||lanes.length!==3||!natural(s.available)||!list(s.crew)||s.crew.length!==2||!list(s.commands)||s.commands.length||
        ![...lanes].every((v,i)=>v?.id===i&&word(v.name)&&natural(v.workers)&&natural(v.incoming)&&
        v.assigned===v.workers+v.incoming&&v.assigned===s.crew.filter(t=>t?.line===i).length))return null
      const free=s.available
      if(free!==s.crew.filter(t=>t?.mode==='idle').length)return null
      if(swap){
        if(!list(s.order)||s.order.length!==2||!s.order.every(positive)||!s.order.every((n,i)=>n===lanes[i].need&&natural(lanes[i].stock)))return null
        const [a,b]=s.order.map((n,i)=>Math.max(0,n-lanes[i].stock))
        if(!a&&!b)return null
        if(!free||!lanes.some((v,i)=>[a,b][i]>0&&!v.assigned))return null
        return ask('还缺'+a+'果'+b+'纸，'+(free===2?'先':'再')+'派去哪？','左右选果园或纸坊，点「派艇」','空闲'+free+'艇，两样备齐再装箱')
      }
      let port
      if(pulse){
        const w=s.window
        if(!w||!has(lanes,w.id))return null
        port=lanes[w.id]
        if(port.stage!=='now'||w.need!==port.need||w.due!==port.due)return null
      }else{
        port=lanes.filter(x=>x.ready&&positive(x.due)).sort((a,b)=>a.due-b.due)[0]
      }
      if(!port||!port.ready||![1,2].includes(port.need)||!positive(port.due)||!natural(s.tick)||port.due<=s.tick)return null
      const need=port.need, gap=need-port.assigned
      const which=pulse?'本班':'最急的', where=port.name
      const q=which+where+'要'+need+'艇，怎么派？'
      const count='已到'+port.workers+'艇，在途'+port.incoming+'艇'
      const limit=pulse?'到点只数已到的艇，多或少都扣心':'艇数正好才搬货，超时扣心'
      if(gap<0)return ask(where+'多派了'+(-gap)+'艇，要撤吗？','选中'+where+'，按上召回一艇',limit)
      if(!gap)return ask(where+'的'+need+'艇都到了吗？',count,limit)
      if(!free){
        if(!s.crew.some(t=>t&&t.line>=0&&t.line!==port.id))return null
        return ask(where+'还缺'+gap+'艇，哪艘能调？',count+'，先看别处的派单','没有闲艇，改派也要时间')
      }
      if(!positive(s.flight)||(!pulse&&!num(port.workSeconds)))return null
      if(port.due-s.tick<=s.flight+Math.ceil(60*(port.workSeconds||0)))return null
      if(free<gap)return ask(where+'还差'+gap+'艇，先派闲艇吗？','闲艇只剩'+free+'艘，还要调艇或等返港',limit)
      return ask(q,'左右选岛，点「派艇」派一艘',limit)
    }
    case 'idle': {
      const a=s.available
      if(!menu(a)||!natural(s.coins)||!list(s.actions)||s.actions.length!==4)return null
      if(pulse){
        if(!natural(s.charge)||!positive(s.chargeLimit)||s.charge>s.chargeLimit||s.actions[0]!=='蓄力')return null
        if(a[1]&&s.charge>=2)return ask('已攒'+s.charge+'格，现在爆发吗？','选爆发确认，看加速持续多久','爆发会用掉蓄力')
        if(!a[0]||s.charge>=s.chargeLimit)return null
        return ask('蓄力'+s.charge+'/'+s.chargeLimit+'，先攒几格？','选蓄力，反复点确认','至少两格可爆发，攒晶建楼得分')
      }
      if(!positive(s.mineCost)||!positive(s.forgeCost)||!positive(s.doubleCost)||!natural(s.crystals))return null
      if(s.actions[0]!=='升矿'||s.actions[2]!== (swap?'出售':'双产'))return null
      const funds=s.coins+'币', cost=[s.mineCost,s.forgeCost]
      if(a.slice(0,2).some((v,i)=>v&&s.coins<cost[i]))return null
      if(a[3]&&s.crystals>=s.buildCrystals&&s.coins>=s.buildCash)return ask('有'+s.crystals+'晶，先建楼吗？','选建楼确认，看剩余晶石','这座要'+s.buildCrystals+'晶'+(s.buildCash?'和'+s.buildCash+'币':''))
      if(swap&&a[2]&&s.crystals&&positive(s.price))return ask('一晶卖'+s.price+'币，先卖吗？','选出售确认，看钱和晶石','卖出的晶石不能拿去建楼')
      if(sweep&&a[2]&&!s.double&&s.coins>=s.doubleCost)return ask(funds+'，花'+s.doubleCost+'币开双产吗？','选双产确认，留意晶仓空位','仓满装不下多出的晶石')
      const limit=sweep&&!s.double&&s.coins<s.doubleCost?'双产还差'+(s.doubleCost-s.coins)+'币，攒晶建楼得分':swap&&!s.crystals?'卖晶能换币，建楼也要晶石':'升级要花币'
      if(a[0]&&a[1])return ask('有'+funds+'，先升矿还是升炉？',cost[0]===cost[1]?'左右选，按确认花'+cost[0]+'币升级':'左右选，升矿'+cost[0]+'币或升炉'+cost[1]+'币',limit)
      if(a[0]||a[1]){
        const i=a[0]?0:1,name=i?'升炉':'升矿'
        return ask('花'+cost[i]+'币'+name+'吗？','选'+name+'确认，看设备等级',limit)
      }
      if(!a.some(Boolean)&&s.coins<Math.min(...cost)&&num(s.rentRate)&&s.rentRate>0)return ask('还剩'+funds+'，先等租金吗？','看余额和下一笔产出','现在不能升级，等选项亮起')
      return null
    }
    case 'workshop': {
      const a=s.available
      if(!menu(a)||!natural(s.raw)||!positive(s.rawLimit)||!positive(s.crop)||!positive(s.recipe)||
        !natural(s.restock)||!natural(s.coins)||!natural(s.goods)||s.raw>s.rawLimit||s.error)return null
      const [raw,goods,pick,make,deliver]=sweep?['木料','木板','伐木','锯板','发货']:
        swap?['面粉','蛋糕','进货','烤糕','出售']:['苹果','果汁','采果','榨汁','交单']
      if(s.rawName!==raw||s.goodName!==goods||s.station!==[pick,make,deliver,s.upgrade?.name][s.selected])return null
      const count=Math.min(s.crop,s.rawLimit-s.raw)
      if(a[2]&&s.goods>=s.order?.units){
        const o=s.order
        if(!positive(o.units)||!positive(o.reward)||o.blocked)return null
        if(swap&&positive(o.budget))return ask('客人预算'+o.budget+'币，报多少？','选出售，上下调价，再确认','报价超预算，换客会扣时间')
        if(!swap)return ask('有'+s.goods+'份'+goods+'，接哪单？','选'+deliver+'，上下换单再确认','这单交'+o.units+'份得'+o.reward+'币')
        return null
      }
      if(a[1]&&s.raw>=s.recipe){
        const store=sweep&&a[3]&&s.upgrade?.available
        return ask('有'+s.raw+'份'+raw+'，'+(store?'锯板还是建仓？':'先'+make+'吗？'),
          '左右选工位，按确认'+(store?'花材料':'加工'),store?'建仓花'+s.upgrade.wood+'木'+s.upgrade.price+'币，能多囤货':
          s.recipe+'份'+raw+'做1份'+goods+'，再去'+deliver)
      }
      if(!a[0]||count<=0||s.coins<s.restock)return null
      // Only gathering is affordable at the start. Name it as a prerequisite.
      if(swap)return ask('首单蛋糕，花'+s.restock+'币进货吗？','选进货按确认，得'+count+'袋面粉','左右换到烤糕，出售别超预算')
      return ask('首单'+goods+'，怎么备料？','选'+pick+'按确认，得'+count+'份'+raw,
        '左右换工位，'+s.recipe+'份'+raw+make+'后'+deliver)
    }
    case 'story': {
      const o=s.options,t=s.stock
      if(s.phase!=='choice'||s.pendingSelection!=null||!list(o)||o.length!==2||!has(o,s.selected)||!t||
         ![...o].every(v=>word(v?.label)&&!v.disabled&&!v.warning)||!natural(t.oil)||!natural(t.rope))return null
      const [a,b]=o
      if(swap){
        const l=s.clue
        if(!l||!word(l.mark)||typeof l.negative!=='boolean'||l.reversed!==false||
          !list(l.pairs)||l.pairs.length!==2||!o.every(v=>l.pairs.some(p=>p?.object===v.object&&word(p.mark))))return null
        return ask((l.negative?'要避开':'要找')+l.mark+'，'+a.label+'还是'+b.label+'？','左右选，确认后看回信','走错会费油，当前有'+t.oil+'份油')
      }
      if(!o.every(v=>v.delta&&['rope','oil','fox','owl'].every(k=>int(v.delta[k])&&natural(t[k])&&natural(t[k]+v.delta[k]))))return null
      const d=o[s.selected].delta
      return ask(a.label+'，还是'+b.label+'？',
        pulse?o[s.selected].label+'后剩'+(t.oil+d.oil)+'油'+(t.rope+d.rope)+'绳':o[s.selected].label+'后剩'+(t.oil+d.oil)+'份油',
        pulse?'左右选，确认看回信，物资别透支':'左右选，确认看回信，别让爱心归零')
    }
    case 'deck': {
      if(s.phase!=='play'||!has(s.hand,s.selected)||!natural(s.energy)||!positive(s.cap)||s.energy>s.cap||!positive(s.need))return null
      const card=s.hand[s.selected],p=card?.preview
      if(!card?.playable||!word(card.name)||!p||p.blocked||![p.gain,p.light,p.refund,p.cost].every(natural))return null
      if(typeof p.recycle!=='boolean'||[p.gain,p.light,p.cost,p.refund].some(v=>v>99))return null
      if(p.recycle)return ask('要回收'+card.name+'吗？','确认回收，本次加'+p.gain+'点能量','回收不点灯，左右能换牌')
      if(p.cost>s.energy)return null
      const energy=s.energy-p.cost+p.gain+p.refund
      return ask('有'+s.energy+'能量，先出'+card.name+'吗？','确认出牌'+(p.light?'加'+p.light+'灯光':'不加灯光')+'，余'+energy+'能量',
        p.refund?'这次用尽能量会返'+p.refund+'点':pulse?'绿接蓝再接红，回收会断连':swap?'打够灯光后才能选新牌':'左右换牌，↓回收能量')
    }
    case 'quest': {
      const o=s.options
      if(!list(o)||o.length!==2||!has(o,s.selected)||![...o].every(v=>word(v?.label)))return null
      const choice=o[0].label+'，还是'+o[1].label+'？'
      if(sweep&&s.phase==='contract'){
        const j=o[s.selected].job
        if(!j||!positive(j.stars)||!natural(j.fruit))return null
        return ask(choice,'当前这单要'+j.stars+'星'+j.fruit+'果','左右选，按「行动」出发，跳起摘星')
      }
      if(swap&&s.phase==='recruit'&&o.every(v=>v.kind==='recruit'))return ask(choice,'左右看特长，按「行动」邀请入队','这一站只邀请一位')
      const train=o.find(v=>v.kind==='train')
      if(!pulse||s.phase!=='supply'||!positive(s.maxStamina)||!natural(s.stamina)||!natural(s.experience)||!positive(train?.cost)||!o.some(v=>v.kind==='rest'))return null
      if(s.experience<train.cost)return ask('经验不够，先野炊吗？','左右选野炊补给，按行动出发','学双收还差'+(train.cost-s.experience)+'经验')
      return ask('花'+train.cost+'经验学双收，还是野炊？',o[s.selected].kind==='train'?'选双收后余'+(s.experience-train.cost)+'经验':'左右选，按「行动」出发，野炊免费',s.stamina>=s.maxStamina?'体力已满，野炊不会再加体力':'现有'+s.experience+'经验，这次只能选一项')
    }
    case 'drive': {
      if(!num(s.offset)||!positive(s.kmh)||!num(s.nextGate)||s.nextGate<=0||!num(s.roadLimit)||typeof s.offRoad!=='boolean')return null
      if(s.offRoad&&s.offset!==0)return ask('车偏到'+lr(s.offset)+'边了，怎么回来？','先松加速，向'+lr(-s.offset)+'修回路面','长时间离开路面会失败')
      // Curvature describes the current tangent. Only the public forward cue
      // can identify the upcoming turn from rest. Never infer it from a seed.
      const bend=typeof s.hint==='string'&&/^前方([左右])弯/.exec(s.hint)
      if(!bend)return null
      return ask('前方'+bend[1]+'弯，先怎么过？','轻点'+bend[1]+'转，松开回正，沿路过门','当前时速'+s.kmh+'，先别急着加速')
    }
    case 'jump': {
      if(s.platform!==0||!s.grounded||!has(s.platforms,s.platform)||![s.x,s.y,s.nextX,s.nextY].every(num)||s.nextX===s.x)return null
      const p=s.platforms[s.platform],d=s.nextX-s.x
      if(!p||!num(p.x)||!num(p.width)||s.x<p.x||s.x>p.x+p.width)return null
      const where=lr(d)+(s.nextY===s.y?'边':vertical(s.nextY-s.y)+'方')
      if(s.vx*Math.sign(d)>0)return ask('正往'+lr(d)+'跑，准备起跳吗？','看脚下边缘，按住跳跃','落稳前还能用左右修正')
      return ask('下一座台在'+where+'，何时起跳？','往'+lr(d)+'助跑，离开平台前按住跳','摘星后还要落稳，跑过头会掉下去')
    }
    case 'fly': {
      if(!s.gate||![s.dx,s.dy,s.distance,s.gate.radius].every(num)||s.distance<=0||typeof s.aligned!=='boolean')return null
      if(s.aligned)return ask('白点进环了，能稳住吗？','松开方向，看是否穿过金环','对准不等于已经穿过')
      if(!s.dx&&!s.dy)return null
      const side=angle(s.dx,-s.dy)
      return ask('金环偏'+side+'，先往哪修？','往'+side+'飞，让白点进环后松手','穿过才计分，提速会缩短调整时间')
    }
    case 'traverse': {
      const q=s.next
      if(!q?.spring||!q.near||!q.goal||!q.rock||![s.x,s.z,q.spring.x,q.spring.z,q.near.x,q.near.z,s.fuel,q.goal.x,q.goal.z,q.rock.radius].every(num)||
         q.rock.radius<=0||q.goal.z<=Math.max(q.spring.z,q.near.z)||
         s.z>=Math.min(q.spring.z,q.near.z)||s.visited!==0||s.fuel<=0)return null
      const a=q.spring.x-s.x,b=q.near.x-s.x
      if(a*b>=0)return null
      return ask('走'+lr(a)+'边蓝泉，还是'+lr(b)+'边近路？','按↑前进，绕石到金灯旁松手','蓝泉补油，近路更短，停稳点灯')
    }
    case 'survive': {
      if(!list(s.cores)||!num(s.x)||!num(s.y)||s.cores.length!==2||!positive(s.hp)||!num(s.radius)||s.radius<=0||s.dash>0||s.inv>0||
        !list(s.foes)||s.foes.some(v=>!v||['aim','rush'].includes(v.state)))return null
      const spot=k=>{
        const v=s.cores.find(o=>o?.kind===k)
        if(!num(v?.x)||!num(v?.y))return null
        const dx=v.x-s.x,dy=v.y-s.y
        // A tiny vertical difference near spawn is well inside pickup reach.
        if(Math.hypot(dx,dy)<=s.radius)return null
        if(Math.abs(dy)<s.radius*.75)return lr(dx)
        return Math.abs(dx)>4*Math.abs(dy)?lr(dx)+'偏'+vertical(dy):angle(dx,dy)
      }
      const a=spot('gold'),b=spot('wind')
      if(!a||!b||a===b)return null
      return ask('拿'+a+'的盾，还是'+b+'的双箭头？','方向键靠近得分，每次只能拿一个','盾挡一次，箭头提速，按闪避躲追兵')
    }
    case 'duel': {
      if(s.phase!=='cue'||s.airborne||!has(s.pads,s.lane)||!has(s.pads,s.goal)||!positive(s.requiredCharge)||!natural(s.charge))return null
      const d=s.goal-s.lane
      if(!d)return ask('已站上亮台，要再跳吗？','先站稳，留意下个提示','亮台判定后再看回弹圈')
      return ask('亮台在'+lr(d)+'边，何时换台？','点左或右跳一格，落稳才算',
        sweep?'蓄满'+s.requiredCharge+'次再看回弹圈':swap?'落稳后还要对准回弹方向':'回弹要等圈亮，别提前按')
    }
    case 'pulse': {
      const n=s.next
      if(!positive(s.phrase)||!natural(s.hits)||!n||!int(n.ticksUntil)||!positive(s.lateTicks)||
        n.key!=='action'&&!['left','right'].includes(n.key)||!positive(n.start)||!positive(n.end))return null
      if(!positive(s.lives))return null
      const limit='再中'+(s.phrase-s.hits%s.phrase)+'个得一分，还剩'+s.lives+'心'
      if(s.holding&&sweep&&n.end>n.start&&int(n.releaseInTicks)&&n.releaseInTicks>=-s.lateTicks)
        return ask('长音还按着，何时松？','看尾环，到圈时松手',limit)
      if(n.ticksUntil< -s.lateTicks||s.holding||!natural(s.earlyTicks))return null
      const timing=n.ticksUntil>s.earlyTicks?'等进圈再':'现在'
      if(swap&&dir(n.key))return ask('下个箭头朝'+dir(n.key)+'，何时按？',timing+'点'+dir(n.key)+'键，留意命中',limit)
      if(n.key!=='action')return null
      if(sweep&&n.end>n.start)return ask('长音要按住多久？',timing+'按住打拍，尾环到圈松手',limit)
      if(pulse&&n.end===n.start)return ask(n.ticksUntil>s.earlyTicks?'这一拍什么时候点？':'音符到圈了，现在点吗？',timing+'轻点打拍一次',limit)
      return null
    }
    case 'stealth': {
      if(!positive(s.lives)||!board(s.cells)||!list(s.lamps)||!list(s.pads)||s.moving||s.stunned||!natural(s.x)||!natural(s.y))return null
      const lamp=s.lamps.find(v=>v?.column>s.x)
      if(!lamp||!natural(lamp.column))return null
      if(swap){
        const pad=s.pads.find(v=>v&&!v.marked)
        if(!pad||!natural(pad.x)||!natural(pad.y))return null
        const pos=angle(pad.x-s.x,pad.y-s.y)
        return ask(pos==='正中'?'踩着爪印了，要停下吗？':'怎么到'+pos+'的青色爪印？','避开亮格，走到爪印停下盖章','还差'+s.pads.filter(x=>x&&!x.marked).length+'枚，别直接投信')
      }
      if(pulse&&['lit','dark'].includes(lamp.state)){
        const on=lamp.state==='lit'
        return ask(on?'前面的灯还亮着，要等吗？':'前面的灯暗了，要过去吗？',on?'灯暗再向右走，途中可松手停步':'向右移动，留意下一轮灯光','还剩'+s.lives+'颗心，灯会再亮')
      }
      if(!sweep||!list(s.covers))return null
      const walls=s.covers.filter(v=>v?.x===lamp.column)
      if(!walls.length||!walls.some(v=>v.y===s.y))return null
      const north=Math.min(...walls.map(v=>v.y)),south=s.rows-1-Math.max(...walls.map(v=>v.y))
      if(!north||!south)return null
      return ask('屋脊挡路，走上沿还是下沿？','先向上或向下，再看灯光绕行','还剩'+s.lives+'颗心，避开亮格')
    }
    case 'sport': {
      if(swap){
        const r=s.receive
        if(!['ready','serve','receive'].includes(s.phase)||!num(s.player)||!num(r?.x)||!num(r.radius)||![-1,1].includes(r.open))return null
        const d=r.x-s.player
        return ask(Math.abs(d)>r.radius?'接球圈在'+lr(d)+'边，怎么接？':'到接球圈了，何时挥拍？',
          '左右跑进圈，脚下变绿按回击','留意两侧空当，提前挥拍会失手')
      }
      if(!['aim','charge'].includes(s.phase)||!num(s.aim)||!num(s.aimTarget)||!list(s.green)||s.green.length!==2||
         !s.green.every(num)||typeof s.aligned!=='boolean')return null
      const what=sweep?'球门亮圈':'旗杆'
      if(s.phase==='charge'&&!s.aligned)return null
      return ask(s.aligned?'瞄准'+what+'了，何时松手？':what+'在'+lr(s.aimTarget-s.aim)+'边，先瞄准吗？',
        s.aligned?'按住蓄力，指针到绿区再松':'左右对准，按住蓄力到绿区松开',
        sweep?'力度不够可能过不了人墙':'提前松手，球可能停在洞前')
    }
    case 'aim': {
      const t=s.subject
      if(!num(t?.x)||!num(t.y)||!num(s.x)||!num(s.y)||!s.visible||typeof s.ready!=='boolean'||
        s.kind!==(sweep?'bird':swap?'sprite':'star'))return null
      const point=pulse&&list(s.points)&&s.points.find(x=>x?.state==='next')
      if(pulse&&!positive(point?.number))return null
      const subject=sweep?'金鸟':swap?'小精灵':point.number+'号星'
      const where=angle(t.x-s.x,t.y-s.y)
      const q=s.ready?'对准'+subject+'了，现在拍吗？':s.aligned?'已经对上'+subject+'，等绿环吗？':subject+'在'+where+'，往哪追？'
      return ask(q,s.ready?'按拍摄，看是否命中':'方向键瞄准，绿环亮按「拍摄」',
        pulse?'要按编号连星':swap?'叶片遮住时先等一等':'追稳后再拍，拍空会记失误')
    }
    case 'circuit': {
      if(!board(s.tiles)||!has(s.tiles,s.cursor)||!natural(s.moves)||!positive(s.limit)||s.moves>=s.limit)return null
      const v=s.tiles[s.cursor],budget='还剩'+(s.limit-s.moves)+'步'
      if(!v||!natural(v.ports)||!int(v.partner))return null
      if(pulse)return ask('要接通两色灯，先移哪一列？','左右选列，按「移列」往下移一格','最下格回到顶端，'+budget)
      if(!v.ports||v.ports===15||v.source)return ask('这格固定，换哪一格？','方向选接头，按转动接通星灯',budget)
      if(swap&&v.partner>=0){
        const peer=s.tiles[v.partner]
        if(peer?.partner!==s.cursor)return null
        return ask('接通星灯，先转哪枚齿轮？','选格按「转动」，另一枚会反向转','转一次用一步，'+budget)
      }
      return ask('要点亮星灯，先转哪一格？','方向选格，按「转动」顺时针转',budget+'，接到灯才计分')
    }
    case 'tactics': {
      if(!positive(s.cols)||!positive(s.rows)||!natural(s.cursor)||!natural(s.turn)||!list(s.legal)||
        !s.legal.length||!natural(s.preview)||!positive(s.hp))return null
      const turn='确认会过一回合，还剩'+s.hp+'心'
      if(sweep&&list(s.buds)){
        return ask('往哪边铺地能摘花？','选青地旁的格子，确认铺地',turn)
      }
      if(swap&&positive(s.range)&&list(s.foes)){
        return ask('能在'+s.range+'格内拦住影兽吗？','看红圈，方向选青点，确认拦截','原地确认也会过一回合')
      }
      if(pulse&&positive(s.stride)&&positive(s.life)){
        return ask('影兽走'+s.stride+'步，灯放哪？','选路边青点，按确认布灯',
          '灯照相邻路格，能亮'+s.life+'回合')
      }
      return null
    }
    case 'collect': {
      if(!board(s.board)||!has(s.board,s.cursor)||!list(s.available)||!s.available.length||s.adjust!=null||s.loose!=null)return null
      const items={cat:'小猫',lamp:'台灯',tea:'茶壶',plant:'盆栽',cake:'蛋糕',globe:'星球',books:'书本'}
      if(sweep){
        const r=s.request,k=r?.kind
        if(!r||!has(s.board,r.at)||s.held!==k||!Object.hasOwn(items,k))return null
        const anchor={mat:'软垫',chair:'扶椅',table:'茶桌'}[s.board[r.at]]
        if(typeof anchor!=='string')return null
        return ask(items[k]+'放在发光'+anchor+'哪边？','在它上下左右的空格确认','斜角不算相邻')
      }
      const i=s.selected??s.cursor,k=s.board[i]
      if(!s.available.includes(i)||!Object.hasOwn(items,k))return null
      if(swap&&list(s.samples)&&s.samples.length===s.cols){
        if(!s.samples.includes(k))return null
        return ask(items[k]+'该回哪一列？','对照底牌，依次确认两个错件交换','整列都对才得分，已归位的不能换')
      }
      if(!pulse||typeof s.frontOnly!=='boolean')return null
      const limit=s.frontOnly?'只拿每列最下方，配错扣一颗心':'配错扣一颗心，原格确认可放回'
      return ask(s.selected==null?'先收哪对相同的摆件？':'哪件能和'+items[k]+'配对？',
        '分别选两件同款，按确认收起',limit)
    }
    case 'merge': {
      if(!board(s.board)||!has(s.board,s.cursor)||!list(s.selection)||s.selection.length||!word(s.wantedName)||
        !natural(s.moves)||!positive(s.limit)||s.moves>=s.limit)return null
      const left='还剩'+(s.limit-s.moves)+'步'
      if(swap){
        const k=s.board[s.cursor]
        if(!positive(k)||k>10)return null
        const adjacent=s.board.some((x,i)=>x===k&&Math.abs(Math.floor(i/s.cols)-Math.floor(s.cursor/s.cols))+Math.abs(i%s.cols-s.cursor%s.cols)===1)
        if(!adjacent)return ask('这枚旁边没有同级同款，换哪枚？','上下左右找同种同级果，分别确认',left)
        return ask('这枚'+(k>5?'二':'一')+'级果能跟谁合？','依次确认相邻的同种同级果','第二格升级，合皇冠得分，'+left)
      }
      if(pulse)return ask('哪串'+s.wantedName+'能连到三枚？','确认起点，方向连同种，再确认','只走上下左右，'+left)
      return ask('换哪两格能消掉'+s.wantedName+'？','先后确认相邻两格，横竖凑三枚','没凑成会退回，'+left)
    }
    case 'settle': {
      if(!board(s.tiles)||!has(s.tiles,s.cursor)||!list(s.options)||!natural(s.money)||s.tiles[s.cursor]!=='empty'||!s.costs)return null
      const names={water:'水塔',home:'住宅',park:'公园',tree:'花树',pond:'池塘',power:'风塔',mine:'矿场',mill:'工坊'}
      const rule=sweep?'住宅挨水塔才有人住':swap?'矿场和工坊要连上电网':'住宅左右种树或上下挖池塘'
      if(s.phase==='choose'){
        const p=s.preview
        if(!p?.changed||!natural(p.cost)||!s.options.includes(p.kind)||!Object.hasOwn(names,p.kind))return null
        if(!p.legal||s.money<p.cost)return null
        return ask('花'+p.cost+'份材料建'+names[p.kind]+'吗？','确认后余'+(s.money-p.cost)+'份材料',rule)
      }
      if(s.phase!=='map')return null
      const options=s.options.filter(k=>Object.hasOwn(names,k)&&positive(s.costs[k])&&s.costs[k]<=s.money)
      if(!options.length)return null
      const choice=options.map(k=>names[k]).join('、')
      return ask(options.length>1?choice+'，先建哪座？':'要建'+choice+'吗？','确认后上下选，再确认才花材料','现有'+s.money+'份，'+rule)
    }
    case 'logic': {
      if(!positive(s.cols)||!positive(s.rows)||!list(s.previews)||!positive(s.remaining)||s.motionFrames||s.resetHold)return null
      const canMove=s.previews.some(v=>v&&v.from===s.player&&typeof dir(v.key)==='string'&&!v.block&&positive(v.tiles))
      if(!canMove||s.minimumRemaining===-1||s.minimumRemaining>s.remaining)return null
      const limit='剩'+s.remaining+'步，走错可轻按撤销'
      if(sweep&&list(s.boxes)&&s.boxes.length)
        return ask('把箱子推进金圈，先往哪走？','走到箱子背后，按方向键推箱',limit)
      if(!natural(s.current)||!list(s.goals)||s.current!==s.goals[0])return null
      if(swap)return ask('怎么走到1号踏板？','方向键依次踩踏板，桥会交替开合',limit)
      if(!pulse)return null
      return ask('往哪滑能停在金圈上？','方向键滑到头才停，经过不算',limit)
    }
    case 'construct': {
      if(!board(s.grid)||!has(s.grid,s.selected)||!natural(s.stock)||!word(s.material)||s.armed>=0||
        s.pickup>=0||s.travel>0||!list(s.ready)||s.ready.length)return null
      const tile=s.grid[s.selected],left='还剩'+s.stock+'块'+s.material
      if(tile==='built')return ask('要拆回这块'+s.material+'吗？','原格确认，库存加一','拆除会改变已经搭好的形状')
      if(!s.stock||tile!=='sea')return null
      if(sweep)return ask('有'+s.stock+'块桥板，先往哪搭？','按「搭拆」铺一格，把邮局连到礼屋','同格再按可拆回，连通后还要送礼')
      if(!has(s.grid,s.pin)||s.grid[s.pin]!=='goal')return null
      if(swap&&list(s.shape)&&s.shape.length>1)return ask('图案共'+s.shape.length+'格，先铺哪边？','按「搭拆」铺草地，照图拼出形状',left+'，花心也算一格')
      if(pulse&&positive(s.quota))return ask('怎么围出'+s.quota+'格池水？','按「搭拆」放堤石，把花围在里面',left+'，花也算一格')
      return null
    }
    case 'expedition': {
      if(!s.atCamp||s.load!==0||!positive(s.capacity)||!list(s.sites)||!num(s.air)||s.air<=0)return null
      const sites=s.sites.filter(v=>v?.state==='ready'&&!v.shut&&positive(v.mass)&&v.mass<=s.capacity)
      const shallow=sites.find(v=>!v.deep)
      if(!shallow)return null
      if(sweep){
        const deep=sites.find(v=>v.deep)
        if(!deep||!positive(deep.value)||!positive(shallow.value)||!num(deep.cost)||deep.cost<=0)return null
        return ask('先取浅贝'+shallow.value+'珠，还是深贝'+deep.value+'珠？','游近按采集，回船停稳才入账','氧气'+s.air.toFixed(1)+'秒，深贝占'+deep.mass+'格且耗氧')
      }
      if(swap){
        const left=sites.find(v=>!v.deep&&v.side===-1)
        const right=sites.find(v=>!v.deep&&v.side===1)
        if(!left||!right||!['sun','moon'].every(k=>k===left.kind||k===right.kind))return null
        return ask(left.kind==='sun'?'先找左边日贝，还是右边月贝？':'先找左边月贝，还是右边日贝？','游近按采集，回船停稳卸货','日月各一枚配对，可分次带回')
      }
      if(![-1,1].includes(s.openSide)||s.openSide!==shallow.side||!positive(shallow.value))return null
      return ask('现在'+lr(s.openSide)+'边亮着，要去吗？','趁亮按采集值'+shallow.value+'珠，回船停稳','亮边会换，采暗贝少赚又耗氧')
    }
    case 'deduce': {
      const t=s.clue
      if(!t||s.phase!==0||!list(s.proof)||s.proof.some(i=>i!==-1)||!has(s.options,s.selected)||s.feedback)return null
      if(sweep&&int(t.correction)&&natural(t.wait)){
        const shift=t.correction?'站钟'+(t.correction>0?'慢':'快')+Math.abs(t.correction)+'分':'站钟准确'
        return ask(shift+'，哪班车不合适？','先校时，左右选车按「核对」划掉','早开或要等超过'+t.wait+'分都不行')
      }
      if(swap&&list(t.marks)&&t.marks.length&&t.marks.every(word)&&['except','either'].includes(t.shapeRule)){
        const rule=(t.shapeRule==='except'?'不能是':'要找')+t.marks.join('或')+'形扣'
        return ask(rule+'，划掉哪站？','左右选，按「核对」排除不符的站','这一步只看扣子，纹数留到下一步')
      }
      if(!pulse||!has(s.options,t.origin)||!list(t.route)||!t.route.length||typeof t.reverse!=='boolean')return null
      const town=s.options[t.origin]?.town,k=t.reverse?t.route.at(-1):t.route[0]
      if(!word(town)||![0,1].includes(k))return null
      const line=k?'海线':'山线'
      return ask(t.reverse?'哪站坐'+line+'到'+town+'？':'从'+town+'坐'+line+'到哪站？',
        '左右选站，按「核对」查这一段',t.reverse?'从终点倒着查，先看最后一段':'从起点出发，先核对第一段')
    }
    default:return null
  }
}

