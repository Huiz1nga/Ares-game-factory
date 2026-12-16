// Optional, read-only gameplay cues. Public snapshots in, short words and
// monochrome symbols out. No route planning, input injection or scene access.
export function createSignalAid(config){
  const {engine,pattern}=config||{}
  if(!['deck','logic','merge','expedition','traverse','collect','tactics','circuit','survive'].includes(engine)||
    !['sweep','switch','pulse'].includes(pattern)||
    config.target!=null&&![3,5,7].includes(config.target)||
    config.difficulty!=null&&!['easy','normal','hard'].includes(config.difficulty)||
    config.world!=null&&!['ink','dusk','alpine','neon'].includes(config.world)||
    config.feel!=null&&!['snap','flow','weight'].includes(config.feel)||
    config.seed!=null&&(!Number.isInteger(config.seed)||config.seed<1||config.seed>9999))return null
  const sweep=pattern==='sweep',pair=pattern==='switch',pulse=pattern==='pulse'
  const finite=Number.isFinite,int=Number.isInteger,array=Array.isArray
  const index=(i,a)=>int(i)&&i>=0&&i<a.length
  const cell=(s,i)=>int(i)&&i>=0&&i<s.cols*s.rows
  const item=(symbol,label)=>({symbol,label})
  const match=s=>{
    if(s?.status!=='playing'||s.mode!=null&&s.mode!=='playing'||!int(s.score)||!int(s.target)||
      s.score<0||s.score>=s.target||![3,5,7].includes(s.target))return false
    if((s.pattern!=null||!['traverse','survive'].includes(engine))&&s.pattern!==pattern)return false
    for(const k of ['engine','target','seed','feel','world','difficulty'])
      if(s[k]!=null&&config[k]!=null&&s[k]!==config[k])return false
    return true
  }
  const names={cat:'小猫',lamp:'台灯',tea:'茶壶',plant:'盆栽',cake:'蛋糕',globe:'星球',books:'书本',mat:'软垫',chair:'扶椅',table:'茶桌'}
  const named=v=>Object.hasOwn(names,v)?names[v]:null
  function cards(s){
    const hand=s.phase==='draft'?s.offers:s.phase==='play'?s.hand:null
    if(!array(hand)||hand.length!==3||!index(s.selected,hand)||
      !hand.every(c=>int(c?.suit)&&c.suit>=0&&c.suit<=2&&
        (s.phase==='draft'||typeof c.playable==='boolean'&&typeof c.preview?.recycle==='boolean')))return
    return hand.map(c=>{
      // Order in the output is the physical left-to-right order, never the
      // winning sequence. A held or recycled card can still have a suit.
      const mode=s.phase==='draft'?'':c.playable===false?'锁':c.preview?.recycle?'回收':''
      if(!pulse)return mode?item(mode==='锁'?'lock':'turn',mode==='锁'?'锁定':mode):s.phase==='draft'?item('star',s.add||!c.replace?'加牌':'换牌'):item('done','能出')
      return item(['leaf','drop','flame'][c.suit],['绿','蓝','红'][c.suit]+(mode?' · '+mode:''))
    })
  }
  function puzzle(s){
    if(!array(s.goals)||!array(s.lit)||!array(s.boxes)||!array(s.gates)||!int(s.motionFrames)||
      s.lit.length!==s.score||s.goals.length!==s.target)return
    if(s.motionFrames>0)return
    if(sweep)return [item('box','方箱 '+s.boxes.length),item('goal','圆圈为终点')]
    if(!cell(s,s.current)||s.current!==s.goals[s.score])return
    if(pair)return [item('goal','下个 '+(s.score+1)+' 号'),item('cross','叉号桥关闭')]
    return [item('goal','停在星圈'),item('diamond','菱形未开')]
  }
  function orchard(s){
    if(!array(s.board)||s.board.length!==30||!index(s.cursor,s.board)||!array(s.selection)||
      !int(s.wanted)||s.animating!==false)return
    const fruit=v=>v===11?'皇冠':v===0?'空格':int(v)&&v>=1&&v<=10?
      ['桃子','柠檬','青梨','蓝莓','葡萄'][(v-1)%5]+(pair?(v>5?' 2':' 1'):''):null
    const focus=fruit(s.board[s.cursor]),req=fruit(s.wanted)
    if(!focus||!req||pair!==(s.wanted===11))return
    if(s.selection.length){
      const first=fruit(s.board[s.selection[0]])
      if(!first)return
      return pulse?[item('link',first+' ×'+s.selection.length),item('goal','收'+req)]:
        [item('pin','已选 '+first),item('focus','当前 '+focus)]
    }
    return [item('focus','当前 '+focus),item('goal',pair?'目标 皇冠':'收'+req)]
  }
  function shells(s){
    if(!finite(s.air)||!int(s.load)||!int(s.capacity)||s.capacity<1||s.load<0||s.load>s.capacity||!int(s.dock)||typeof s.atCamp!=='boolean'||!array(s.cargo)||!array(s.sites)||s.sites.length!==8||!s.sites.every(v=>v&&[-1,1].includes(v.side)&&typeof v.state==='string'))return
    if(!s.atCamp&&s.air<2.6)return [item('alert','氧气不足'),item('boat','回船补氧')]
    if(s.dock>0)return [item('boat','停靠卸货'),item('pause','等环合拢')]
    if(s.load===s.capacity&&!pair)return [item('bag','背包已满'),item('boat','回船卸货')]
    if(sweep){
      const f=s.capacity-s.load
      return [item('bag','空 '+f+' 格'),item('shell','深贝占 2 格')]
    }
    if(pair){
      if(!int(s.stock?.sun)||!int(s.stock?.moon)||s.cargo.some(v=>!['sun','moon'].includes(v?.kind)))return
      const day=s.cargo.filter(v=>v.kind==='sun').length
      return [item('bag','带 日'+day+' 月'+(s.cargo.length-day)),item('boat','存 日'+s.stock.sun+' 月'+s.stock.moon)]
    }
    if(![-1,1].includes(s.openSide))return
    return [-1,1].map(side=>{
      const open=s.openSide===side,active=s.sites.some(p=>p.side===side&&p.state==='ready')
      const which=side<0?'左':'右'
      return !active?item('dash',which+'侧已空'):open?item('shell',which+'开 · 2珠'):item('lock',which+'闭 · 1珠')
    })
  }
  function trail(s){
    const {next:n,score}=s
    if(!n||!array(s.springs)||typeof s.springs[score]!=='boolean'||
      ![s.x,s.z,n.spring?.x,n.near?.x,n.goal?.x,n.goal?.z,n.rock?.z,s.capture,s.charging].every(finite))return
    if(Math.hypot(s.x-n.goal.x,s.z-n.goal.z)<=s.capture)
      return [item('goal','营灯范围'),item('pause',s.charging>0?'正在点亮':'松开方向')]
    if(s.z>n.goal.z+.5)return [item('goal','已过营灯'),item('turn','回头找灯')]
    if(s.springs[score]||s.z>=n.rock.z+.3)return [
      s.springs[score]?item('drop','泉已用'):item('fork','已过路口'),item('goal','停步点灯')]
    // These are labels for the two sides of the fork, not steering advice.
    const a=n.spring.x<n.near.x
    return [item(a?'drop':'fast',a?'左岔 · 泉':'左岔 · 近路'),item(a?'fast':'drop',a?'右岔 · 近路':'右岔 · 泉')]
  }
  function cabinet(s){
    const {cursor:k,board,selected,available}=s
    if(!array(board)||!index(k,board)||!array(available)||!int(s.cols)||s.cols<=0)return
    if(sweep){
      const r=s.request
      if(!r||!index(r.at,board)||!named(r.kind)||!named(board[r.at]))return
      return [item('pin',(s.adjust!=null?'挪':'放')+named(r.kind)),item('goal','第'+(r.at%s.cols+1)+'列'+named(board[r.at]))]
    }
    const thing=named(board[k])
    if(selected!==null&&(!index(selected,board)||!named(board[selected])))return
    if(pair){
      const base=named(s.samples?.[k%s.cols])
      if(!base)return
      const held=selected===null?thing:named(board[selected])
      return [held?item(selected===null?'focus':'pin',(selected===null?'当前 ':'已选 ')+held):item('done','已收齐'),
        item('tray','底牌 '+base)]
    }
    const current=thing?item(available.includes(k)?'focus':'lock',available.includes(k)?'当前 '+thing:'被挡 '+thing):item('dash','空位')
    return [current,selected!==null?item('pin','已选 '+named(board[selected])):item('link',s.frontOnly?'下层先取':'配对同款')]
  }
  function garden(s){
    const k=s.cursor
    if(!cell(s,k)||!cell(s,s.waitCell)||!array(s.legal)||!array(s.foes)||
      !s.foes.every(f=>array(f?.next)))return
    const here=s.waitCell===k?item('pause','原地等待'):
      s.legal.includes(k)?item('dot',sweep?'可接地':pair?'可移动':'可布灯'):item('cross','此格不可选')
    const intent=sweep?s.intent===k:s.foes.some(f=>f.next.includes(k))
    return [here,intent?item('alert',sweep?'藤将到此':'影将到此'):item('aim',sweep?'圈标蔓延处':'圈标下一步')]
  }
  function lights(s){
    if(!array(s.tiles)||!index(s.cursor,s.tiles)||s.animating!==false)return
    const t=s.tiles[s.cursor]
    if(!t||!int(t.power)||!int(t.goal)||!s.tiles.every(p=>int(p?.power)&&int(p?.goal)))return
    const wrong=s.tiles.filter(p=>p.goal&&p.power&&!p.lit).length
    if(pulse){
      // A column is selected in this mode. Do not describe the colour of
      // one arbitrary tile as the state of the entire column.
      const count=n=>s.tiles.filter(v=>v.goal===n&&v.lit).length+'/'+s.tiles.filter(v=>v.goal===n).length
      return [item('star','星灯 '+count(1)),item('moon','月灯 '+count(2)),
        wrong?item('alert','错接 '+wrong+' 处'):item('link','同形相接')]
    }
    return [t.source?item('star','光源'):t.goal?item('goal',t.lit?'灯已亮':'灯未亮'):item(t.power?'star':'dash',t.power?'已通光':'未通光'),
      item('goal','亮灯 '+s.score+'/'+s.target)]
  }
  function chase(s){
    if(!array(s.cores)||s.cores.length!==2||!array(s.foes)||s.foes.some(v=>!v)||s.cores.some(v=>!v)||!int(s.hp)||!finite(s.cooldown))return
    const a=s.cores.find(x=>x.kind==='gold'),b=s.cores.find(x=>x.kind==='wind')
    if(!a||!b||![a.x,b.x,a.y,b.y].every(finite))return
    const vertical=Math.abs(a.y-b.y)>Math.abs(a.x-b.x)
    const first=vertical?a.y<b.y:a.x<b.x
    const words=vertical?['上','下']:['左','右']
    const states=words.map((w,i)=>first===(i===0)?item('shield',w+' · 护盾'):item('fast',w+' · 加速'))
    const warning=s.foes.some(x=>x.state==='aim')
    return [states[0],warning?item('alert','蓄势'):s.cooldown>0?item('pause','冷却'):item('done','可闪避'),states[1]]
  }
  const describe={deck:cards,logic:puzzle,merge:orchard,expedition:shells,traverse:trail,
    collect:cabinet,tactics:garden,circuit:lights,survive:chase}[engine]
  // Free-motion games have no permanently empty screen region. Only offer
  // the external strip there. Ordinary cards don't use suit order either.
  const inline=!['traverse','survive'].includes(engine)&&(engine!=='deck'||pulse)
  function read(s){
    if(!match(s))return null
    const items=describe(s)
    if(!items)return null
    const text=items.map((v,i)=>{
      const label=engine==='deck'?['左牌','中牌','右牌'][i]:''
      return label+v.label
    }).join('，')
    return {items,text,inline}
  }

  // Icons have a consistent 40-unit grid and a light silhouette on ink.
  // No glyph font dependency for shapes. Text works as a second channel.
  const glyphs={
    leaf:'M-14 13 Q-17 -13 16 -16 Q18 14 -10 14 L6 -6Z',
    drop:'M0 -18 C-9 -6 -15 0 -15 5 A15 14 0 0 0 15 5 Q15 0 0 -18 M-9 3 Q-8 13 3 13 Q-7 17 -9 3',
    flame:'M-2 -18 Q-4 -7 6 -4 L11 -12 C23 4 14 15 3 17 Q7 8 0 3 Q1 9 -5 17 Q-26 10 -2 -18Z',
    box:'M-16 -16 H16 V16 H-16Z M-10 -10 V10 H10 V-10Z M0 -7 L7 0 0 7 -7 0Z',
    goal:'M0 -18 A18 18 0 1 0 .01 -18 M0 -13 A13 13 0 1 1 -.01 -13 M0 -10 L3 -3 10 0 3 3 0 10 -3 3 -10 0 -3 -3Z',
    cross:'M-16 -10 L-10 -16 0 -6 10 -16 16 -10 6 0 16 10 10 16 0 6 -10 16 -16 10 -6 0Z',
    diamond:'M0 -18 L18 0 0 18 -18 0Z M0 -10 L-10 0 0 10 10 0Z',
    focus:'M-17 -4 V-16 H-5 V-11 H-12 V-4 Z M5 -16 H17 V-4 H12 V-11 H5Z M17 4 V16 H5 V11 H12 V4Z M-17 4 H-12 V11 H-5 V16 H-17Z M-5 -5 H5 V5 H-5Z',
    link:'M-14 -12 H-2 V-6 H-13 V6 H-2 V12 H-14 Q-20 12 -20 6 V-6 Q-20 -12 -14 -12 M2 -12 H14 Q20 -12 20 -6 V6 Q20 12 14 12 H2 V6 H13 V-6 H2Z M-8 -3 H8 V3 H-8Z',
    pin:'M0 18 L-13 -3 A14 14 0 1 1 13 -3 Z M0 -12 A6 6 0 1 0 .01 -12',
    alert:'M0 -19 L20 16 H-20Z M-3 -6 V5 H3 V-6Z M-3 8 V13 H3 V8Z',
    boat:'M-19 3 L19 3 10 15 H-10Z M-3 0 V-17 L-17 0Z M1 -19 L18 0 H1Z',
    pause:'M-13 -14 H-4 V14 H-13 Z M4 -14 H13 V14 H4Z',
    bag:'M-15 16 V-7 Q-15 -14 -8 -14 H-6 V-18 H6 V-14 H8 Q15 -14 15 -7 V16Z M-9 2 V10 H9 V2Z',
    shell:'M-7 16 L-19 -4 Q-15 -24 0 -11 Q15 -24 19 -4 L7 16Z M-8 -7 L-3 10 -5 -9Z M8 -7 L3 10 5 -9Z',
    dash:'M-14 -3 H14 V3 H-14Z',
    lock:'M-10 -3 V-8 A10 10 0 0 1 10 -8 V-3 H15 V15 H-15 V-3Z M-5 -3 H5 V-8 A5 5 0 0 0 -5 -8Z M-3 2 V10 H3 V2Z',
    turn:'M-16 -3 L-3 -16 V-8 H6 Q17 -8 17 4 V16 H10 V4 Q10 -1 4 -1 H-3 V8Z',
    fork:'M-3 17 V5 L-14 -6 -19 -1 V-16 H-4 L-10 -10 0 0 10 -10 4 -16 H19 V-1 L14 -6 3 5 V17Z',
    fast:'M-17 -14 H-8 L4 0 -8 14 H-17 L-6 0Z M0 -14 H9 L21 0 9 14 H0 L11 0Z',
    tray:'M-16 -15 H16 V6 H-16Z M-19 10 H19 V16 H-19Z',
    done:'M-19 0 L-13 -6 -4 3 13 -14 19 -8 -4 15Z',
    dot:'M-12 0 A12 12 0 1 0 12 0 A12 12 0 1 0 -12 0',
    aim:'M-3 -20 H3 V-15 A15 15 0 0 1 15 -3 H20 V3 H15 A15 15 0 0 1 3 15 V20 H-3 V15 A15 15 0 0 1 -15 3 H-20 V-3 H-15 A15 15 0 0 1 -3 -15Z M0 -10 A10 10 0 1 0 .01 -10',
    star:'M0 -19 L6 -6 19 0 6 6 0 19 -6 6 -19 0 -6 -6Z',
    moon:'M5 -18 A18 18 0 1 0 18 7 Q-7 12 5 -18Z',
    shield:'M-16 -11 L0 -18 16 -11 Q17 9 0 18 Q-17 9 -16 -11 M0 -10 V10 Q8 4 9 -6Z'
  }
  const paths=new Map()
  function paint(ctx,data,strip){
    const {canvas}=ctx||{}
    if(!canvas||canvas.width!==960||canvas.height!==(strip?80:540)||
      typeof Path2D!=='function'||!ctx.roundRect)return false
    const {items}=data
    const padding=18,maxW=items.length===3?186:216
    const centers=items.length===3?[199,480,761]:engine==='expedition'?[184,776]:[323,637]
    ctx.save()
    try{
      ctx.setTransform(1,0,0,1,0,0)
      ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
      ctx.shadowColor='transparent';ctx.filter='none'
      ctx.font='bold 33px "Microsoft YaHei UI", "PingFang SC", sans-serif'
      ctx.textAlign='left';ctx.textBaseline='middle'
      const y=strip?40:engine==='merge'||engine==='tactics'||engine==='circuit'?32:39
      for(const [i,{label,symbol}] of items.entries()){
        const width=Math.min(maxW,Math.ceil(ctx.measureText(label).width))
        const size=width+2*padding+50,x=Math.round(centers[i]-size/2)
        const high=['alert','cross'].includes(symbol)
        const chip=new Path2D()
        chip.roundRect(x,y-26,size,52,18)
        ctx.fillStyle=high?'#fffcf0':'#101926'
        ctx.fill(chip)
        ctx.strokeStyle=high?'#101926':'#e4edf2'
        ctx.lineWidth=2.5;ctx.stroke(chip)
        ctx.fillStyle=high?'#101926':'#fffcf0'
        if(!paths.has(symbol))paths.set(symbol,new Path2D(glyphs[symbol]))
        ctx.save()
        ctx.translate(x+padding+19,y)
        ctx.fill(paths.get(symbol),'evenodd')
        ctx.restore()
        ctx.fillText(label,x+padding+50,y+1,width)
      }
    }finally{ctx.restore()}
    return true
  }
  function draw(ctx,s){
    if(!inline)return false
    const data=read(s)
    return !!data&&paint(ctx,data,false)
  }
  // A separate canvas only. Use instead of draw(), never in the playfield.
  function drawStrip(ctx,s){
    if(ctx?.canvas?.width!==960||ctx.canvas.height!==80)return false
    const data=read(s)
    ctx.save()
    try{ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,960,80)}
    finally{ctx.restore()}
    return !!data&&paint(ctx,data,true)
  }
  return {read,draw,drawStrip,inline}
}
