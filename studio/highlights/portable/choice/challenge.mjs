// A file contains a closed goal ID, never a predicate, personal message, grade,
// result or solution. Both ends reconstruct the goal from checked live inputs.
export function challengeKit(){
  const allowed=new Set(['next','clean','oil','guard','shot','ticket','star','fruit','shine','cash','stock','stop','coast','rush','gate','reserve','wire','armor','balance','bend','ring','ledge','return','beat','leftover','income','bright','save','defend','shadow','clue','grow','link','note','align','budget','lamp','wind','sixth','post','line'])
  function clean(t,kit,c,point){
    if(!t||Object.keys(t).sort().join('|')!=='code|from|key|v'||t.v!==1||!allowed.has(t.key))return null
    if(t.code!==kit.tag(c)||t.from!==(point?.end||'start'))return null
    return {v:1,code:t.code,from:t.from,key:t.key}
  }
  const action=m=>!!(m&&(m.left||m.right||m.up||m.down||m.action))
  // A result is latched at the first sufficient tick. Repaints, scene resets,
  // suggestions, an empty handoff and the *other* branch can never earn it.
  function judge(goal){
    let moved=false,result='ready',tick=0
    return {step(s,input){
      if(result==='won'||result==='miss')return result
      tick++
      moved||=action(input)
      result=s.status==='lost'?'miss':moved&&goal.met(s)?'won':s.status==='won'||goal.miss?.(s)?'miss':'playing'
      return result
    },read:()=>({result,tick,moved})}
  }
  function candidates(c,b,id){
    const out=[],n=b.score+1
    const add=(key,title,hint,met,miss)=>out.push({key,title,hint,met,miss})
    const hearts=s=>s.hp??s.hearts??s.lives
    const life=hearts(b)
    // These short assignments depend on a verified editorial origin. Nothing
    // about label text, seed or game title by itself grants that origin.
    switch(id){
      case 'clip-113':
        add('sixth','第六拍接上，别断连','下一枚箭头进左圈时，点一下 ←。',s=>s.combo>b.combo&&s.misses===b.misses,s=>s.misses>b.misses);break
      case 'clip-114':
        add('post','三颗心送到第一封信','先上两格，再往右走到金色信箱，点投信。',s=>s.score>b.score&&s.lives===b.lives,s=>s.lives<b.lives);break
      case 'clip-115':
        add('line','打穿右边空当，拿第三分','脚下变绿，按住 → 的同时点回击，打直线。',s=>s.score>b.score&&s.last?.reply===1,s=>s.hp<b.hp);break
      case 'clip-110':
        add('budget','卖掉第二块蛋糕，别被退单','看预算，点一下 ↓ 报四币，再点确认。',s=>s.score>b.score&&s.rejected===b.rejected,s=>s.rejected>b.rejected);break
      case 'clip-111':
        add('lamp','先点金灯，别先回蓝泉','先按左约一秒，再按上，进金圈就松手站稳。',s=>s.score>b.score&&s.visited===b.visited,s=>s.visited>b.visited);break
      case 'clip-112':
        add('wind','下一枚拿提速，别掉心','按住上，吃到青色双箭头就松手。',s=>s.wind>b.wind&&s.hp===b.hp,s=>s.gold>b.gold||s.hp<b.hp);break
      case 'clip-101':
        add('oil','见到结局，至少留一份油','先暖手或暖翼，再选一位引航。',s=>!!s.ending&&s.stock.oil>=1,s=>!!s.ending&&s.stock.oil<1);break
      case 'clip-102':
        add('guard','下一手守住家，再得两分','只剩一颗心。留意旧灯的照明范围。',s=>s.score>=b.score+2&&s.hp>0,s=>s.turn>b.turn&&s.score<b.score+2);break
      case 'clip-103':
        add('shot','下一张就拍中三号星','先移准星，对准三号再按拍摄。',s=>s.score>=n&&s.misses===b.misses,s=>s.misses>b.misses);break
      case 'clip-104':
        add('ticket','查出寄件站，保住两颗心','看海线的箭头，倒着找金谷的上一站。',s=>s.score>=n&&s.lives===b.lives,s=>s.lives<b.lives);break
      case 'clip-105':
        add('star','这一段摘下两颗星','看搭档的跳跃能力。向右跑，遇到标记就起跳。',s=>s.stars>=b.stars+2,s=>s.score>b.score||s.fruits>b.fruits)
        add('fruit','连吃两枚果子，补满体力','选耐力好的搭档，沿途在果子下方起跳。',s=>s.fruits>=b.fruits+2&&s.stamina===s.maxStamina,s=>s.score>b.score||s.stars>b.stars);break
      case 'clip-106':
        add('shine','下一张点亮灯，还剩两格能量','算上回能，再比较两张牌的花费。',s=>s.score>=n&&s.energy>=2,s=>s.energy<b.energy||s.score>=n);break
      case 'clip-107':
        add('bend','留在路面上，穿过第一道绿门','入弯先往右带半秒，回正再加速。',s=>s.score>=1&&!s.offRoad,s=>s.offRoad);break
      case 'clip-108':
        add('ring','连过两环，一环不漏','把机头压低一点，看到金环变青就松手。',s=>s.score>=2&&s.misses===0,s=>s.misses>0);break
      case 'clip-109':
        add('ledge','回头捡起漏掉的星','左移一小步，碰到星就松手。',s=>s.score>=1&&s.platform===b.platform,s=>s.platform!==b.platform);break
      case 'workshop':
        add('stock','交完第一单，留一瓶现货','用上下键比较订单用量，选好再确认。',s=>s.score===n&&s.goods>=1,s=>s.score>=n)
        add('balance','交完两单，至少有 22 币和一瓶果汁','第一笔大单比第二笔多给一币。中途回果树补货，榨好再卖。',s=>s.score===2&&s.coins>=22&&s.goods>=1,s=>s.score>=2);break
      case 'traverse':
        add('stop','停稳，点亮第一盏营灯','向右靠近金灯，提前松手，站稳片刻。',s=>s.score>=n)
        add('reserve','点亮第二盏时，灯油超过 50','点亮第一盏后往右上方走，经过蓝泉，再折回金灯。',s=>s.score===2&&s.fuel>50,s=>s.score>=2);break
      case 'survive':
        add('rush','再捡一枚提速','认准青色双箭头。先拿了盾也可以再找提速。',s=>s.score>=n&&s.wind>b.wind)
        add('armor','拿到第三枚时，满心并留一面盾','先往下拿盾，贴着底边绕开影兽，再斜着回来。',s=>s.score===3&&s.hp===s.maxHp&&s.shield>=1,s=>s.score>=3||s.hp<b.hp);break
    }
    if(out.length)return out
    const title=({
      drive:'穿过下一道旗门',traverse:'停稳点亮下一盏营灯',fly:'穿过下一道航门',jump:'再拿一分，别跌落',
      survive:'收集下一枚能量',workshop:'交出下一单',promise:'再送达一封信',quest:'再完成一项委托',
      collect:c.pattern==='sweep'?'摆对一件家具':c.pattern==='switch'?'整理好一列摆件':'配对两件相同的摆件',stealth:'到金色信箱投一封信',
      tactics:'守住家，再拿一分',deduce:'正确查出下一站',duel:'回弹得一分',merge:'让果子合成或消除得分',
      idle:'攒够材料，再盖一层',sport:c.pattern==='switch'?'成功回击一次':'在绿区松手得一分',
      logic:'再点亮一个机关',construct:c.pattern==='sweep'?'给下一座礼屋送达':'搭好并交付下一处造景',
      dispatch:'派艇完成下一笔任务',expedition:'带上收获返回船边结算',circuit:'接通灯路，再得一分',
      story:'选一封信，确认你的选择',settle:c.pattern==='sweep'?'让新居民入住':c.pattern==='switch'?'让镇里的产出提高':'新添一户或连起一条街',
      aim:'对准目标拍一张',roster:'拿下下一轮',pulse:'踩中下一拍',deck:'再点亮一盏灯'
    })[c.engine]||'让进度达到 '+n+' / '+b.target
    if(c.engine==='construct'&&c.pattern==='sweep'){
      add('link','架一条新桥，让礼屋亮起来','从邮局或已送达的礼屋向外搭桥，沿途不要断开。',s=>s.ready.some(i=>!b.ready.includes(i)))
    }
    if(c.engine==='pulse'){
      add('note','接住下一枚音符，不漏拍','瞄准光圈，留意长音和左右轨的提示。',s=>s.hits>b.hits&&s.misses===b.misses,s=>s.misses>b.misses)
    }
    if(c.engine==='collect'&&c.pattern==='switch'){
      add('align','交换一次，放对摆件且不丢心','看底牌，再换到匹配的那一列。一整列都放对才计分。',s=>s.turn>b.turn&&s.event==='swap'&&s.hp===b.hp,s=>s.hp<b.hp)
    }
    if(c.engine==='duel'&&b.phase==='cue'){
      add('return','守住心，完成下一次回弹','先跳到亮台，再等两个圈重合。',s=>s.score>=n&&s.hp>=life,s=>s.hp<life)
      add('beat','下一次回弹拿到完美','落到亮台后看箭头，等光圈到拍心。',s=>s.perfects>b.perfects,s=>s.hp<life||s.score>=n)
    }
    if(c.engine==='workshop'&&b.goods===0){
      const product={pulse:'果汁',sweep:'木板',switch:'蛋糕'}[c.pattern]
      add('leftover','交单时再留一份'+product,'先备两份成品，交单前看清订单用量。',s=>s.score===n&&s.goods>0,s=>s.score>=n)
      add('income','交完下一单，钱比接单前多','确认每份的成本和报价，再决定接哪一单。',s=>s.score===n&&s.coins>b.coins,s=>s.score>=n)
    }
    if(c.engine==='deck'&&b.phase==='play'){
      const unchanged=s=>s.plays===b.plays+1
      add('bright','一张牌产出至少三点灯光','算一算卡上的灯光和连锁奖励。',s=>unchanged(s)&&s.generated>=b.generated+3,s=>s.plays>b.plays)
      add('save','出一张牌，产出两点灯光并留一格能量','看右上角消耗，先算还剩多少能量。',s=>unchanged(s)&&s.generated>=b.generated+2&&s.energy>=1,s=>s.plays>b.plays)
    }
    if(c.engine==='tactics'&&c.pattern==='switch'){
      add('defend','两回合内离开起点，守住种子','看红圈和预告路线，移动后留住所有心。',s=>s.turn===b.turn+2&&s.unit!==b.unit&&s.lost===b.lost,s=>s.lost>b.lost||s.turn>=b.turn+2)
    }
    if(c.engine==='stealth'&&b.x<4){
      add('shadow','不丢心，潜到屋顶中线','趁灯暗穿到从左数第五列，停在格子里。',s=>s.x>=4&&!s.moving&&s.lives===life,s=>s.lives<life)
    }
    if(c.engine==='deduce'&&b.phase===0){
      add('clue','第一条线索就排除正确的车站','先看第一条线索，划掉与第一条线索不符的那个。',s=>s.phase===1&&s.errors===b.errors,s=>s.errors>b.errors)
    }
    if(c.engine==='merge'&&c.pattern==='switch'){
      add('grow','合成一颗升级果实','挑相同的果子，再确认合成。',s=>s.productive>b.productive)
    }
    if(Number.isInteger(life)&&life>0)add('clean',title+'，不丢心','守住现在的 '+life+' 颗心。',s=>s.score>=n&&hearts(s)>=life,s=>hearts(s)<life)
    if(c.engine==='fly'||c.engine==='aim'||c.engine==='pulse'){
      add('gate',title+'，不能失误','看准再动，失误后可以回到原处。',s=>s.score>=n&&s.misses===b.misses,s=>s.misses>b.misses)
    }
    if(c.engine==='traverse')add('coast','不用冲刺，点亮下一盏灯','经过近路，靠近灯时先松手。',s=>s.score>=n&&s.dashes===b.dashes,s=>s.dashes>b.dashes)
    if(c.engine==='workshop'&&Number.isInteger(b.revenue))add('cash','下一笔至少卖出 10 币','先看报价和库存。',s=>s.score===n&&s.revenue-b.revenue>=10,s=>s.score>=n)
    if(c.engine==='quest'){
      add('star','再摘一颗星','带上合适的搭档，在星星前起跳。',s=>s.stars>b.stars)
      add('fruit','再吃一枚果子','靠近果子前留意起跳位置。',s=>s.fruits>b.fruits)
    }
    if(c.engine==='circuit'){
      const on=s=>s.tiles.filter(t=>!t.source&&t.power).length
      add('wire','让更多格子通电','转动与电源相接的那一格。',s=>on(s)>on(b))
    }
    const clue={
      drive:'先朝旗门调方向，再加速。',jump:'用左右键找落点，长按可以跳得更高。',
      story:'看清预览的后果。再按一次确认才算选定。',idle:'攒材料和金币，凑够后选建造。',
      settle:'先选地块，再看建造预览里哪些数字会变。',deduce:'按笔记里的线索逐项比对。',
      circuit:c.pattern==='pulse'?'先对齐金蓝两条线，再移动整列。':'从电源附近开始，沿着亮线接下去。',
      collect:'确认一次拿起，再在目标格确认放下。',logic:'留意移动的方向，卡住了可以撤销。',
      sport:c.pattern==='switch'?'移到圆圈里，亮绿时回击。':'对准后按住蓄力，指针到了绿区就松手。'
    }
    add('next',title,clue[c.engine]||'进度从 '+b.score+' 到 '+n+' 就算过关，还可以接着玩整局。',s=>s.score>=n)
    return out
  }
  // Some choices change inventory or lane before they can score. On a pair of
  // disposable scenes, finish the first decision. Never set state, use an
  // incoming solution, read a test driver or attach the trial to the export.
  function follow(create,c,fork,saved=false){
    const tapes=[]
    if(!['duel','workshop','quest','collect'].includes(c.engine))return tapes
    const modes=c.engine==='quest'||(saved&&c.engine==='workshop')?[false,true]:[true]
    for(const jump of modes){
      const scene=create({...c}),frames=[],initial=scene.snapshot().score
      const send=(mask,n)=>{
        const buttons=fork.frame(mask)
        for(let i=0;i<n&&frames.length<480;i++){
          scene.step(1/60,buttons);frames.push(mask)
        }
      }
      const tap=(mask,n=24)=>{send(mask,3);send(0,n)}
      send(0,18)
      if(c.engine==='collect'){
        const b=scene.snapshot(),w=b.cols
        if(!Array.isArray(b.available)||!Number.isInteger(w)||!['switch','pulse'].includes(c.pattern))continue
        const pair=b.available.flatMap(i=>b.available.map(j=>[i,j])).find(([i,j])=>
          i!==j&&b.board[i]===(c.pattern==='pulse'?b.board[j]:b.samples[j%w]))
        if(!pair)continue
        for(const cell of pair){
          for(let z=0;z<12&&frames.length<450;z++){
            const s=scene.snapshot()
            if(s.cursor===cell){tap(16,37);break}
            const column=cell%w-s.cursor%w
            tap(column?(column<0?1:2):(cell<s.cursor?4:8),13)
          }
        }
      }else if(c.engine==='workshop'){
        for(let j=0;j<18&&frames.length<445;j++){
          const s=scene.snapshot()
          if(s.score!==initial||s.status!=='playing')break
          if(s.pending||s.move||s.regrow>0&&s.selected===0&&!s.raw){send(0,18);continue}
          const to=s.goods>=(jump?2:1)?2:s.raw>=s.recipe?1:0
          if(to!==s.selected)tap(to>s.selected?2:1)
          else if(to===2&&s.order?.premium)tap(8)
          else tap(16)
        }
      }else{
        for(let j=0;j<360;j++){
          const s=scene.snapshot()
          if(s.score!==initial||s.status!=='playing')break
          if(c.engine==='duel'){
            if(s.phase==='cue'&&s.phaseTick>=15&&!s.airborne&&s.lane!==s.goal)send(s.goal<s.lane?1:2,1)
            else if(s.phase==='flight'&&s.phaseTick>=15&&s.aim!==s.requiredAim)send(s.requiredAim<0?1:2,1)
            else send(s.canReturn&&!s.actionHeld&&s.ticksToBeat===0?16:0,1)
          }else if(s.phase==='run'){
            const d=s.next?.x-s.x
            send(jump&&s.grounded&&d<103&&d>40?18:2,1)
            if(s.stars||s.fruits)break
          }else if(s.phaseTick>22)tap(16,25)
          else send(0,1)
        }
      }
      tapes.push(fork.pack(frames))
    }
    return tapes
  }
  // All suggested goals require a witness. Play the *entire* prefix for
  // fresh starts. A hint that starts somewhere else cannot prove a saved goal.
  function list({create,c,kit,fork,turn,point,extra={}}){
    // A saved shop can be several steps away from the nearest editorial fork.
    // Prove a real next sale at that point, never at a substitute fresh start.
    const savedShop=c.engine==='workshop'&&point
    if(savedShop&&(!turn||!turn.here)){
      const resumed=kit.open(create,c,point)
      if(!resumed)return []
      turn={initial:resumed.s,point:resumed.point,here:true,at:()=>kit.open(create,c,point).scene,tape:[[],[],[]]}
    }
    if(!turn||point&&!turn.here)return []
    if(point&&(!turn.point||turn.point.end!==point.end||JSON.stringify(point.runs)!==JSON.stringify(turn.point.runs)))return []
    const base=point?turn.initial:create({...c}).snapshot()
    const make=()=>point?turn.at():create({...c})
    const preset=point&&turn.kind==='example'?turn.id:null
    const options=candidates(c,base,preset).filter(g=>!g.met(base)&&!g.miss?.(base))
    if(!options.length)return []
    const lead=point?[]:turn.tape[0]
    const more=options.map(o=>preset&&extra[o.key]).filter(Boolean)
    if(!point)more.push(...follow(create,c,fork))
    else if(savedShop)more.push(...follow(make,c,fork,true))
    const length=Math.max(fork.count(lead)+Math.max(fork.count(turn.tape[1]),fork.count(turn.tape[2])),...more.map(fork.count))
    function prove(runs,neutral=false){
      const trial=make(),judges=options.map(judge),hits=new Set()
      for(const [mask,ticks] of runs){
        const input=fork.frame(mask)
        for(let i=0;i<ticks;i++){
          trial.step(1/60,input)
          const snapshot=trial.snapshot()
          for(let n=0;n<options.length;n++){
            const result=neutral?options[n].met(snapshot):judges[n].step(snapshot,input)==='won'
            if(result)hits.add(n)
          }
          if(snapshot.status!=='playing'||hits.size===options.length)return hits
        }
      }
      return hits
    }
    const idle=prove([[0,length+24]],true)
    const hitA=prove(lead.concat(turn.tape[1])),hitB=prove(lead.concat(turn.tape[2]))
    const extended=more.map(runs=>prove(runs))
    const verified=options.filter((_,i)=>!idle.has(i)&&(hitA.has(i)||hitB.has(i)||extended.some(set=>set.has(i))))
    return verified.slice(0,2).map(g=>({...g,ticket:{v:1,code:kit.tag(c),from:point?.end||'start',key:g.key}}))
  }
  return {judge,clean,list,candidates,follow}
}
