// 离线导出时保留本文件整个闭包。除已确认的动作外，余额不随时间变化。
export function aftermathFor(config){
  const {engine,pattern,target=5}=config||{}
  if(![3,5,7].includes(target)||!['sweep','switch','pulse'].includes(pattern))return null
  let title,description,tip
  if(engine==='deck'){
    title='留牌换新'
    description='回收一张牌攒 1 格。打出费用至少 2 的重牌花 1 格，换掉旧牌花 2 格。'
    tip='↓ 回收，↑ 恢复出牌。选新牌时 ↓ 直接加牌免费，↑ 换牌。'
  }else if(engine==='workshop'&&pattern==='switch'){
    title='熟客与新炉'
    description='按 4 币成交攒 1 格。报 7 币花 1 格，客人拒绝也照扣。添炉花 2 格。'
    tip='↓ 报 4 币，↑ 报 7 币。想早添炉，第一位客人即使肯出高价也可让利。'
  }else if(engine==='tactics'&&pattern==='sweep'){
    title='铺地再开花'
    description='占下无花地或在种子上等一回合攒 1 格，摘花消耗 1 格。'
    tip='相邻两朵花都想摘，先铺一格。等候也会让红藤生长。'
  }else if(engine==='expedition'&&pattern==='sweep'){
    title='下一潜的行囊'
    description='浅贝每交一颗攒 1 格，碰到可用气泉也攒 1 格。采深贝花 1 格，丢货不退。'
    tip='浅贝带回船卸完才算。两侧的气泉绕路可取，仍要留够回程氧气。'
  }else return null
  return {key:engine+'.'+pattern,title,description,tip,initial:1,capacity:2,
    conditions:['完成原局 '+target+' 分目标','储备起始 1 格，最多 2 格。'+description]}
}

// 方向和确认同帧时，原棋盘先移光标再确认。长按跨格遵守原延迟和重复间隔。
function nextCell(s,input){
  const x=Number(!!input.right)-Number(!!input.left)
  const y=x?0:Number(!!input.down)-Number(!!input.up)
  const dir=x?(x>0?'right':'left'):y?(y>0?'down':'up'):''
  const n=s.dir===dir?s.held:0
  if(n&&(n<s.repeatDelay||(n-s.repeatDelay)%s.repeatEvery))return s.cursor
  const col=s.cursor%s.cols+x,row=Math.floor(s.cursor/s.cols)+y
  return col>=0&&col<s.cols&&row>=0&&row<s.rows?row*s.cols+col:s.cursor
}

export function wrapAftermath(factory){
  return function createAftermath(config){
    if(config?.challenge!=='aftermath')return factory(config)
    const rule=aftermathFor(config)
    if(!rule)throw new RangeError('此玩法没有留一手规则')
    const {challenge,...core}=config
    const scene=factory(core),deck=core.engine==='deck',shop=core.engine==='workshop',
      board=core.engine==='tactics',dive=core.engine==='expedition'
    const header=deck?'回收 +1　重牌 −1　换牌 −2':shop?'卖 4 +1　报 7 −1　添炉 −2':
      board?'铺地或等候 +1　摘花 −1':'交浅贝或碰气泉 +1　采深贝 −1'
    let balance,earned,spent,waste,blocked,last,flash,frame
    let held,up,down,mute,dir,repeat,queue
    const journal=[]
    function init(){
      balance=rule.initial
      earned=spent=waste=blocked=flash=frame=dir=repeat=0
      held=up=down=mute=false
      journal.length=0;queue=-1
      last=null
    }
    init()
    function reset(){scene.reset();init()}
    function settle(name,amount){
      const change=Math.min(rule.capacity-balance,amount)
      if(change<0){
        if(balance+change<0)throw new Error('储备动作与公开快照不一致')
        spent-=change
      }else{
        earned+=change
        waste+=amount-change
      }
      balance+=change
      last={frame,name,delta:change,denied:false,balance}
      flash=40
    }
    function deny(name,cost,help){
      blocked++
      last={frame,name,cost,delta:0,denied:true,balance,help}
      flash=78
    }
    function costly(s,slot,recycle){
      const c=s.hand[slot]
      return c.playable&&!recycle&&c.cost>=2&&s.energy>=c.cost
    }
    // 不接管工位与手牌的确认队列。只在落位的这一帧检查实际选中的操作。
    function confirm(s,input,tap,dt){
      const axis=Number(!!input.right)-Number(!!input.left)
      if(axis!==dir){dir=axis;repeat=0}
      const delay=deck?s.initialDelay:s.repeatDelay,gap=deck?s.repeat:s.repeatGap
      const n=axis?repeat++:0
      const moving=axis&&(!n||n>=delay&&(n-delay)%gap===0)
      if(!(s.pending||tap)||moving||s.move>1||s.remaining<=dt+1e-8)return true
      const change=!!input.up!==!!input.down&&(!deck||input.down&&!down||input.up&&!up)
      const i=s.selected
      if(deck){
        const draft=s.phase==='draft'
        const alt=change?!!input.down:draft?s.add:s.recycle
        if(draft&&!alt&&s.offers[i].replace&&balance<2){
          deny('换牌',2,'按 ↓ 改为加牌，不花储备')
          return false
        }
        if(!draft&&!balance&&costly(s,i,alt)){
          deny('出重牌',1,'按 ↓ 回收一张，或出低费牌')
          return false
        }
      }else if(s.available[i]){
        if(i===2&&!balance&&(change?!!input.up:s.order.premium)){
          deny('报 7 币',1,'按 ↓ 改报 4 币，卖出再攒')
          return false
        }
        if(i===3&&balance<2){
          deny('添炉',2,'先按 4 币卖蛋糕，攒满再来')
          return false
        }
      }
      return true
    }
    // 仅限有收市时间的两个组件。预约落位时若被拒，去掉未结算的确认，
    // 再用本局公开按键重建，不改变方向、模式切换或实际经过的帧数。
    function cancelQueue(){
      scene.reset()
      for(let i=0;i<journal.length;i+=2){
        if(i>=queue)journal[i]&=15
        const m=journal[i]
        scene.step(journal[i+1],{left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)})
      }
      queue=-1
    }
    function step(dt,input={}){
      if(!(dt>0&&Number.isFinite(dt)))return
      const s=scene.snapshot()
      if(s.status!=='playing')return
      frame++
      if(flash)flash--
      if(last?.denied&&(input.left||input.right||input.up||input.down)&&!input.action)flash=0
      const tap=!!input.action&&!held
      if(!input.action)mute=false
      let fire=!!input.action&&!mute,blockedDepth=false
      if(deck||shop){
        if(!confirm(s,input,tap,dt)){
          if(s.pending)cancelQueue()
          fire=false
        }
        journal.push((input.left?1:0)|(input.right?2:0)|(input.up?4:0)|(input.down?8:0)|(fire?16:0),dt)
      }
      else if(board&&tap&&!balance){
        const cell=nextCell(s,input)
        if(s.legal.includes(cell)&&s.buds.includes(cell)){
          fire=false
          deny('摘花',1,'改铺空地，或在种子上等一回合')
        }
      }else if(dive&&tap&&!balance&&s.load+2<=s.capacity){
        // 潜湾先移动再采集。深浅贝的采集区互不相交，岸礁位移至多再加一个步长。
        // 仅在深贝可能触及的区域拦键，用实际移动后的 near 确定是否有拦截。
        blockedDepth=s.sites.some(p=>p.deep&&p.state==='ready'&&Math.hypot(p.x-s.x,p.y-s.y)<=s.reach+s.speed/30)
        if(blockedDepth)fire=false
      }
      held=!!input.action;up=!!input.up;down=!!input.down;mute=held&&!fire
      scene.step(dt,{...input,action:fire})
      const t=scene.snapshot()
      if(deck||shop){
        if(t.pending&&queue<0)queue=journal.length-2
        if(!t.pending)queue=-1
      }
      if(deck&&s.serial!==t.serial){
        if(t.event==='recycle')settle('回收',1)
        else if(t.event==='swap')settle('换牌',-2)
        else if(t.last?.cost>=2)settle('出重牌',-1)
      }else if(shop&&t.serial!==s.serial){
        if(t.event==='sold'){
          if(t.amount-2*t.level===4)settle('平价成交',1)
          else settle('高价成交',-1)
        }else if(t.event==='rejected')settle('报价被拒',-1)
        else if(t.event==='expanded')settle('添炉',-2)
      }else if(board&&t.turn!==s.turn){
        if(t.last.earned)settle('摘花',-1)
        else settle(t.last.kind==='wait'?'等待':'铺地',1)
      }else if(dive){
        if(blockedDepth&&t.sites[t.near]?.deep)deny('采深贝',1,'先交浅贝，或游去两侧气泉')
        if(t.returns>s.returns&&s.cargo.some(c=>c.kind==='pearl'))
          settle('交浅贝',s.cargo.filter(c=>c.kind==='pearl').length)
        if(t.bubbles>s.bubbles)settle('气泉',1)
        // 当帧缺氧获救时，采集已扣过额外氧气，货物直接落回原位。
        if(t.cargo.length>s.cargo.length&&t.cargo.at(-1).kind==='amber'||
           t.rescues>s.rescues&&t.dropped-s.dropped>s.cargo.length&&t.airUsed-s.airUsed>.5)
          settle('采深贝',-1)
      }
    }
    function locks(s){
      if(deck){
        if(s.phase==='draft')return balance<2?s.offers.flatMap((o,i)=>o.replace?[i]:[]):[]
        return balance?[]:s.hand.flatMap((_,i)=>costly(s,i,false)?[i]:[])
      }
      if(shop)return [...(!balance?[2]:[]),...(balance<2&&!s.level?[3]:[])]
      if(board)return balance?[]:s.legal.filter(k=>s.buds.includes(k))
      return balance?[]:s.sites.filter(p=>p.deep&&p.state==='ready').map(p=>p.id)
    }
    function explain(s,locked){
      if(s.status!=='playing')return header
      if(last?.denied&&flash)return last.name+'还差 '+(last.cost-balance)+' 格 · '+last.help
      if(deck){
        if(s.phase==='draft')return s.add||!s.offers[s.selected].replace?'加牌免费 · 有旧牌时可按 ↑ 换牌，需 2 格':
          locked.includes(s.selected)?'换牌需 2 格 · 按 ↓ 加牌免费':'换牌 −2 · 按 ↓ 可改为免费加牌'
        if(s.hand[s.selected].playable&&s.hand[s.selected].preview.recycle)return '回收 +1 · 这张牌不再出牌点灯'
        if(!balance)return '重牌暂锁 · 按 ↓ 回收一张，攒 1 格'
      }
      if(shop&&s.selected===3&&!s.level)return '添炉需 2 格和 6 币 · 按 4 币卖出攒 1 格'
      if(shop&&s.selected===2)return balance?'↓ 卖 4 币攒 1 格 · ↑ 报 7 币花 1 格，被拒也扣':'报 7 暂锁 · 按 ↓ 卖 4 币攒 1 格'
      if(board&&!balance)return '摘花暂锁 · 铺空地或在种子上等一回合'
      if(dive&&!balance)return '深贝暂锁 · 浅贝回船卸货或碰气泉攒 1 格'
      return header
    }
    function snapshot(){
      const s=scene.snapshot(),locked=locks(s),hint=explain(s,locked)
      const info={title:rule.title,balance,capacity:rule.capacity,earned,spent,waste,blocked,
        last:last&&{...last},locked,pending:!!s.pending,notice:hint,baseHint:s.hint}
      const progress='储备 '+balance+'/'+rule.capacity
      const goal={summary:rule.title,progress,complete:s.status==='won',baseStatus:s.status}
      const denied=flash&&last?.denied&&s.status==='playing'
      return {...s,hint:denied?hint:s.hint,aftermath:info,goal}
    }
    function draw(c){
      scene.draw(c)
      const s=snapshot(),info=s.aftermath
      const alert=flash&&last?.denied&&s.status==='playing'
      const tone=alert?'#ffc08e':balance?'#72f6d4':'#ffe19a'
      c.save()
      try{
        c.globalAlpha=1
        c.fillStyle=alert?'#451d27f5':'#0b1c31f3'
        c.beginPath()
        if(c.roundRect)c.roundRect(125,12,710,50,16)
        else c.rect(125,12,710,50)
        c.fill()
        c.lineWidth=2;c.strokeStyle=tone;c.stroke()
        c.fillStyle=tone;c.font='bold 22px system-ui, sans-serif'
        c.textBaseline='middle';c.textAlign='left'
        c.fillText('储备',144,37)
        for(let i=0;i<2;i++){
          const x=213+i*31
          c.beginPath();c.moveTo(x,22);c.lineTo(x+12,37);c.lineTo(x,52);c.lineTo(x-12,37);c.closePath()
          if(i<balance){c.fillStyle=tone;c.fill()}else c.stroke()
        }
        c.fillStyle=alert?'#fff2e8':'#fffbee'
        c.fillText(info.notice,274,37,544)
        // 仅标记被限制的动作，回收、加牌和低价交易仍保留。
        if((board||dive)&&s.status==='playing'){
          for(const id of info.locked){
            const x=board?480+(id%s.cols-3)*(92+1.8*Math.floor(id/s.cols)):s.sites[id].x
            const y=board?132+Math.floor(id/s.cols)*78:s.sites[id].y
            c.fillStyle='#461c28';c.strokeStyle='#ffce75';c.lineWidth=2
            c.beginPath();c.arc(x+21,y-17,12,0,Math.PI*2);c.fill();c.stroke()
            c.lineWidth=3;c.beginPath();c.moveTo(x+15,y-17);c.lineTo(x+27,y-17);c.stroke()
          }
        }
      }finally{c.restore()}
    }
    return {...scene,step,snapshot,reset,draw}
  }
}
