// 《夜渡信局》  所有物件、故事与绘画都在场景实例内。每次按下只做一次决定。
export function createScene(config){
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  if(engine!=='story'||!['ink','dusk','alpine','neon'].includes(world)||
     !['flow','snap','weight'].includes(feel)||!['sweep','switch','pulse'].includes(pattern)||
     !['easy','normal','hard'].includes(difficulty)||!Number.isInteger(seed)||seed<1||seed>9999||
     ![3,5,7].includes(target))throw new TypeError('夜渡信局的配置不在范围内')
  const {sin,cos,PI,min,max,abs,round,floor}=Math
  const tau=2*PI, clamp=(v,a,b)=>max(a,min(b,v))
  const trust=pattern==='sweep',mystery=pattern==='switch',supply=pattern==='pulse'
  const route=trust?'同舟之约':mystery?'失踪的回信':'风帆补给'
  const level=['easy','normal','hard'].indexOf(difficulty)
  const [duration,brake,confirmWindow]={flow:[6,2,4],snap:[0,0,0],weight:[12,5,10]}[feel]
  const names=['阿柚','小砚'], gifts=['红丝带','铜哨子']
  const [place,weather,gate,marks,paths]={
    ink:['苇湾','江雾','石桥','荷印 竹印','渡口 茶亭'],
    alpine:['雪驿','飞雪','冰谷','松印 雪印','木屋 索站'],
    dusk:['沙港','风沙','沙丘','日印 月印','绿洲 古塔'],
    neon:['星城','夜雨','高架','星印 云印','天台 月台']
  }[world]
  const noise=n=>{
    let h=Math.imul(seed^Math.imul(n+17,0x45d9f3b),0x9e3779b1)
    h=Math.imul(h^(h>>>16),0x85ebca6b)
    return ((h^(h>>>13))>>>0)/4294967296
  }
  const coin=n=>Number(noise(n)>.5)
  // 中段章节可按种子换序，开场、信物和最后的选择有因果关系。
  const middle=[1,2,3,4,5].sort((a,b)=>noise(20+a)-noise(20+b))
  const chapter=i=>i===0?0:i===target-1?6:middle[i-1]
  const bonds=[
    [weather+'封路，只能先照一处。','照阿柚的信','照小砚的图','我认得娘的笔迹！','我找到了回家的路。'],
    ['船舱漏水，先护住什么？','护邮袋','收星图','信封一角也没湿。','星星又回到纸上了。'],
    ['风里有哭声，谁去看看？','让阿柚靠岸','让小砚探路','原来是只小水鸟。','我带它找到了家。'],
    ['只剩一个暖手炉，给谁？','暖阿柚的手','暖小砚的翅','手暖了，字就写得稳。','这下能飞远一点了。'],
    ['旧收音机只够播一首歌。','放阿柚的曲','放小砚的歌','我小时候就听这首。','听，岸上也在跟着唱。'],
    ['靠近'+gate+'，先听谁的？','听阿柚靠左','听小砚靠右','我就说这边风小！','避过最急的乱流了。'],
    [place+'到了，谁来点起归灯？','阿柚送信','小砚引航','第一盏灯亮在信窗前。','灯光一直铺到岸边。']
  ]
  // 两个地点和两个印记一一对应。终局的辨别条件取自开场实际带走的印记。
  const puzzles=[
    [paths,marks,'去','取信'],
    ['白船 青船','木铃 铜铃','登','换船'],
    ['东窗 西窗','白羽 金羽','敲','问路'],
    ['前舱 后舱','圆锁 方锁','进','找箱'],
    ['左塔 右塔','红旗 蓝旗','上','点灯'],
    ['长桥 短桥','石狮 木狮','过','靠岸'],
    ['甲箱 乙箱',marks,'开','交信']
  ]
  const voyage=[
    [weather+'压过来，换哪种补给？','点灯找绳','放绳捞油','捞到了缆绳！','油罐还密封着。'],
    ['断桅漂过来了，怎么救？','照亮绳结','拖回油箱','结下果然藏着新绳。','补给船朝我们鸣笛。'],
    ['遇上夜市，拿什么交换？','用油换绳','用绳换油','这根绳够绕船两周。','这瓶油闻着像松香。'],
    ['风筝挂上帆，怎么解开？','借灯拆线','送绳换油','风筝线也能当绳使。','船主送了一罐灯油。'],
    ['半路靠站，帮谁干活？','照明领绳','系船领油','绳匠还教了我打法。','油坊又能开工啦。'],
    [gate+'那边，补给箱卡住了。','点灯取绳','拉绳取油','一卷新绳正好补帆。','油壶上还贴着邮票。'],
    [place+'在眼前，怎么送信？','点灯引渡','搭起绳桥','万家灯火接住了信。','孩子们沿着绳桥跑来。']
  ]
  // 上一站的选择会在下一站成为台词，避免中段只有重复的收支提示。
  const echoes=trust?[
    ['信角写着「等你回家」','航线尽头，画着一扇窗'],
    ['干燥的家书还留着桂花香','星图上多出了一条近路'],
    ['那只水鸟一路跟着阿柚','水鸟往家的方向飞走了'],
    ['阿柚在暖炉旁补好了信封','小砚张开翅膀替你挡风'],
    ['阿柚记起了第二段歌词','小砚还在跟着老歌打拍子'],
    ['阿柚绕开了暗礁','小砚领你穿过了急流']
  ]:[
    ['新绳勾住了船头','油壶上刻着一只小船'],
    ['绳结里藏着一张旧邮票','补给船还在远处鸣笛'],
    ['夜市的绳子格外结实','松香盖住了船舱的潮味'],
    ['风筝线还牵着半片云','沿岸人家也跟着亮了灯'],
    ['阿柚学会了双套结','油坊的灯成了路标'],
    ['刚补好的帆兜满了风','小砚把那枚邮票收好了']
  ]
  const delta=(oil=0,rope=0,fox=0,owl=0)=>({oil,rope,fox,owl})
  function changes(d){
    return [['fox','柚'],['owl','砚'],['oil','油'],['rope','绳']]
      .filter(([k])=>d[k]).map(([k,n])=>n+(d[k]>0?'+':'−')+abs(d[k])).join('  ')
  }
  function apply(a,d){
    return {fox:a.fox+d.fox,owl:a.owl+d.owl,oil:a.oil+d.oil,rope:a.rope+d.rope}
  }
  function danger(a){
    return a.fox<=0?'阿柚收起了邮袋':a.owl<=0?'小砚独自飞走了':
      a.oil<0?'灯油不够，船停了':a.rope<0?'绳不够，风帆散了':''
  }
  let s
  function reset(){
    const reserve=trust?[2,2,1][level]:mystery?[2,1,1][level]:[4,3,2][level]
    const heart=level===0?3:2
    s={phase:'choice',status:'playing',score:0,serial:0,time:0,age:0,input:0,
      intent:null,confirmTicks:0,cancelled:0,selected:0,dial:0,origin:0,travel:0,span:0,turns:0,revisions:[2,1,1][level],
      stock:{oil:reserve,rope:supply?reserve:0,fox:heart,owl:heart},memory:null,
      journal:[],pending:null,ending:null,clues:0,chapter:null}
    s.chapter=issue()
  }
  function issue(){
    // 同一航程各自守住一边，翻页不会替玩家轮换消耗。
    const i=s.score,row=chapter(i),last=i===target-1,reverse=coin(203+(supply?0:i))
    const memory=s.memory
    if(mystery){
      const [places,stamps,act,goal]=puzzles[row]
      const objects=places.split(' '),sigils=stamps.split(' ')
      if(coin(85+i))sigils.reverse()
      const mark=last?memory.item:sigils[coin(49+i)]
      const reversed=!last&&i>0&&level>0&&(level===2||i%2===1)
      const negative=!!coin(92+i)
      const pairs=objects.map((object,j)=>({object,mark:sigils[j]}))
      const context=pairs.map(p=>p.object+'挂'+p.mark).join('，')
      const prompt=last?'首封是'+mark+'，找'+(negative?'不同':'相同')+'印记。':
        reversed?'纸条写「'+(negative?'避开':'跟随')+mark+'」，要反着走。':
        goal+'去'+(negative?'没挂':'挂着')+mark+'的那边。'
      const options=objects.map((o,j)=>({actor:j,label:act+o,object:o,detail:names[j]+'带路'}))
      return {context,prompt,clue:{pairs,mark,negative,reversed},options:reverse?options.reverse():options}
    }
    const book=trust?bonds[row]:voyage[row]
    let context=trust?'送信去'+place+'，两颗心都要保住':'把信送到'+place+'，油和绳别透支'
    if(i>0)context=last?memory.item+'派上用场，'+names[memory.actor]+'来帮忙':
      echoes[chapter(i-1)][s.journal.at(-1).actor]
    const price=coin(109+i)
    // 中途一家驿船接受等量交易。困难局储备较少，缩小批量，仍可挑另一条路。
    const bulk=supply&&!last&&i>0&&i%2===0
    const lot=level===2?2+coin(74+i):4
    if(bulk)context='逆风 · '+(price?'用绳换油':'用油换绳')+'可整批换，'+lot+' 换 '+lot
    if(supply&&last)context=memory.item+'帮你省一份'+(memory.actor?'绳':'油')+'，也可换路送信'
    const options=names.map((_,j)=>{
      const aided=last&&j===memory.actor
      let d
      if(trust){
        // 照亮一边须花油，另一边能回收灯油却会冷落同伴。信物可说服另一人。
        d=delta(j===price?-1:1)
        d[j?'owl':'fox']=1
        if(aided)d[j?'fox':'owl']=j===price?1:0
        else if(j!==price)d[j?'fox':'owl']=-1
      }else{
        const cargo=bulk&&price===j
        const cost=last?3-Number(aided):cargo?lot:i%2?1:2
        const expert=s.stock[j?'owl':'fox']>=(level===0?5:4)
        const gain=last?0:(cargo?lot:i%2?2:1)+Number(expert)
        d=j?delta(gain,-cost):delta(-cost,gain)
        d[j?'owl':'fox']=1
      }
      return {actor:j,label:book[j+1],detail:changes(d),delta:d,warning:danger(apply(s.stock,d)),aided}
    })
    return {context,prompt:book[0],options:reverse?options.reverse():options}
  }

  function endingFor(choice,stock,clues,memory){
    const why=danger(stock)
    if(why)return {id:stock.fox<=0?'fox-left':stock.owl<=0?'owl-left':stock.oil<0?'dry':'adrift',
      title:why,line:stock.fox<=0||stock.owl<=0?'家书还在，伙伴却少了一位。':mystery?'走错了路，最后一滴油也用完了。':'家书停在离岸不远的地方。',won:false}
    if(s.score!==target-1)return null
    if(trust){
      if(abs(stock.fox-stock.owl)<=1)return {id:'together',title:'两盏灯，一条船',line:'阿柚拆信，小砚替她读完最后一行。',won:true}
      return stock.fox>stock.owl?{id:'window',title:'阿柚的家书',line:'窗里多了一张椅子，给明年回来的你。',won:true}:
        {id:'map',title:'小砚的星图',line:'他把你的名字写进了回家的航线。',won:true}
    }
    if(mystery){
      if(clues<target)return {id:'late',title:'迟到的回信',line:'绕路去的那一站，也有人在等信。',won:true}
      return memory.actor?{id:'seal-owl',title:'星图背面的信',line:'寄信人是小砚，收信人是你。',won:true}:
        {id:'seal-fox',title:'藏在信封里的春天',line:'阿柚画了全船人的笑脸，送给你。',won:true}
    }
    return choice.actor?{id:'bridge',title:'绳桥上的邮差',line:place+'的孩子接过绳，跑来接你。',won:true}:
      {id:'beacon',title:'灯火送归人',line:place+'的每一扇窗都亮了起来。',won:true}
  }
  function answer(choice){
    const j=choice.actor, ch=s.chapter
    let d=choice.delta, correct=null, item=gifts[j], response
    if(mystery){
      const mark=ch.clue.pairs.find(p=>p.object===choice.object).mark
      const follows=(mark===ch.clue.mark)!==ch.clue.negative
      correct=ch.clue.reversed?!follows:follows
      item=mark
      d=delta(correct?0:level===2?-2:-1)
      d[j?'owl':'fox']=correct?1:-1
      response=correct?choice.object+'的'+mark+'对上了。':choice.object+'挂的是'+mark+'，走错了。'
    }else{
      response=(trust?bonds:voyage)[chapter(s.score)][3+j]
    }
    const stock=apply(s.stock,d)
    const memory=s.memory||{actor:j,item}
    const clues=s.clues+Number(correct===true)
    const ending=endingFor(choice,stock,clues,memory)
    let context=names[j]+'  ·  '+response
    let prompt=s.score===0?(mystery?'记住首封的'+item+'，到岸要用。':names[j]+'把'+item+'交给了你。'):
      mystery?(correct?'找到第'+clues+'条线索，继续追信。':'绕路费油，下次看清两个印记。'):
      trust&&d[j?'fox':'owl']<0?names[1-j]+'没说话，转过身去了。':place+'又近了一点。'
    if(supply&&!ending){
      const past=s.stock
      const transfer='油 '+past.oil+'→'+stock.oil+'，绳 '+past.rope+'→'+stock.rope
      const extra=past[j?'owl':'fox']>=(level===0?5:4)?' · 熟手多得一份':''
      prompt=transfer+(s.score===0?' · '+item+'省一份'+(j?'绳':'油'):extra)
    }
    if(ending){
      context=ending.title
      prompt=ending.line
      if(supply&&!ending.won){
        const need=stock.oil<0?'油还差 '+(-stock.oil):'绳还差 '+(-stock.rope)
        const alternate=s.chapter.options.find(o=>o.actor!==j)
        prompt=need+' 份'+(s.revisions&&!alternate.warning?'，选左改口可换「'+alternate.label+'」。':'，确认后本次航程结束。')
      }
    }
    return {actor:j,label:choice.label,delta:d,stock,clues,memory,correct,ending,context,prompt}
  }
  function settle(index){
    s.selected=index;s.dial=index;s.origin=index;s.span=0;s.travel=0
  }
  function replyMenu(){
    const ending=s.pending.ending
    return [
      {label:s.revisions?'改口':'不能改口',detail:s.revisions?'还可改 '+s.revisions+' 次':'次数用完',disabled:!s.revisions},
      {label:ending?'收下结局':'继续送信',detail:changes(s.pending.delta)}
    ]
  }
  function confirm(){
    if(s.phase==='choice'){
      s.pending=answer(s.chapter.options[s.selected])
      s.phase='reply'
      settle(1)
    }else if(s.selected===0){
      if(!s.revisions)return
      s.revisions--
      const other=s.chapter.options.findIndex(o=>o.actor!==s.pending.actor)
      s.pending=null
      s.phase='choice'
      settle(other)
    }else{
      const p=s.pending
      s.stock=p.stock;s.memory=p.memory;s.clues=p.clues;s.ending=p.ending
      s.journal.push({actor:p.actor,label:p.label,delta:p.delta,correct:p.correct})
      s.pending=null
      if(!s.ending||s.ending.won)s.score++
      if(s.ending){
        s.status=s.ending.won?'won':'lost'
        s.phase='end'
      }else{
        s.phase='choice'
        s.chapter=issue()
      }
      settle(0)
    }
    s.serial++
    s.age=0
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    dt=min(.05,dt)
    s.time+=dt;s.age+=dt
    const left=!!(input.left||input.up),right=!!(input.right||input.down)
    const held=Number(left)+Number(right)*2+Number(!!input.action)*4
    const pressed=held&~s.input
    s.input=held
    const waiting=s.intent!==null
    s.cancelled=max(0,s.cancelled-dt*60)
    if(left!==right&&(pressed&3)){
      const dest=Number(right)
      if(dest!==s.selected){
        // 已按下的动作只属于原选项。改向撤销待确认事件，不能把它转交给新选项。
        if(waiting){s.intent=null;s.confirmTicks=0;s.cancelled=44}
        s.span=duration+(s.travel>0?brake:0)
        s.travel=s.span;s.origin=s.dial;s.selected=dest;s.turns++
        if(!s.span)settle(dest)
      }
    }
    if(s.travel>0){
      s.travel=max(0,s.travel-dt*60)
      const t=1-s.travel/s.span
      s.dial=s.origin+(s.selected-s.origin)*(feel==='weight'?t*t*(3-2*t):1-(1-t)**3)
    }
    if(waiting){
      if(s.intent!==null){
        s.confirmTicks=max(0,s.confirmTicks-dt*60)
        if(!s.confirmTicks){
          const allowed=s.intent===s.selected
          s.intent=null
          if(allowed)confirm()
        }
      }
      return // 连点合并，不能将第二次动作带到下一页
    }
    if((pressed&4)&&!(s.phase==='reply'&&s.selected===0&&!s.revisions)){
      s.cancelled=0
      if(confirmWindow){s.intent=s.selected;s.confirmTicks=confirmWindow}
      else confirm()
    }
  }
  const getStock=()=>s.pending?.stock||s.stock
  function display(){
    if(s.phase==='end')return {context:s.ending.title,prompt:s.ending.line,options:[]}
    if(s.pending)return {context:s.pending.context,prompt:s.pending.prompt,options:replyMenu()}
    return s.chapter
  }
  function snapshot(){
    const view=display(),p=s.pending
    const hint=s.ending?s.ending.title:s.intent!==null?'改向可撤回':s.cancelled?'已撤回，请再确认':p?(supply&&p.ending&&!p.ending.won&&s.revisions?'左改口，右收下结局':s.revisions?'左右选择，再确认':s.selected===0?'次数用完，向右继续':'确认继续'):
      trust?'左右选，心别归零':mystery?'左右选，错路费油':'左右选，物资别透支'
    const visible={status:s.status,score:s.score,target,hint,route,phase:s.phase,selected:s.selected,
      context:view.context,prompt:view.prompt,options:view.options,clue:view.clue||null,
      stock:getStock(),committed:s.stock,people:names,memory:p?.memory||s.memory,
      clues:p?.clues??s.clues,verdict:p?.correct??null,revisions:s.revisions,
      history:s.journal,ending:p?.ending||s.ending,actor:p?.actor??null,
      serial:s.serial,time:s.time,age:s.age,selectionPosition:s.dial,settling:s.travel,
      turns:s.turns,held:s.input,confirmWindow,confirmTicks:s.confirmTicks,
      confirming:s.intent!==null,pendingSelection:s.intent,cancelled:s.cancelled>0}
    // 返回小型记录的副本，审片器或输入脚本不能通过快照修改人物、选项和记忆。
    return JSON.parse(JSON.stringify(visible))
  }
  reset()

  // 画面分为远岸、纸船、两名同行者和手中信笺。使用画布局部变换，单位为逻辑像素。
  const ink=world==='ink',ice=world==='alpine',sand=world==='dusk',city=world==='neon'
  const navy='#171e34',gold='#ffc661',cream='#fff3d4'
  let g,backdrop
  const pathsCache=new Map()
  function local(x,y,kx,ky,angle,fn){
    g.save();g.translate(x,y);g.rotate(angle);g.scale(kx,ky);fn();g.restore()
  }
  function gradient(x,y,u,v,...colors){
    const z=g.createLinearGradient(x,y,u,v)
    colors.forEach((col,i)=>z.addColorStop(i/(colors.length-1),col))
    return z
  }
  const sky=(a,b,...v)=>gradient(0,a,0,b,...v)
  function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
  function finish(col,edge,w=1,path){
    if(col){g.fillStyle=col;if(path)g.fill(path);else g.fill()}
    if(edge){g.strokeStyle=edge;g.lineWidth=w;if(path)g.stroke(path);else g.stroke()}
  }
  function art(d,col,edge,w){
    if(!pathsCache.has(d))pathsCache.set(d,new Path2D(d))
    finish(col,edge,w,pathsCache.get(d))
  }
  function oval(x,y,a,b,col,edge,w,angle=0){
    g.beginPath();g.ellipse(x,y,a,b,angle,0,tau);finish(col,edge,w)
  }
  const dot=(x,y,r,col,edge,w)=>oval(x,y,r,r,col,edge,w)
  function glow(x,y,size,col){
    const z=g.createRadialGradient(x,y,0,x,y,size)
    z.addColorStop(0,col);z.addColorStop(1,col.slice(0,7)+'00')
    rect(x-size,y-size,size*2,size*2,z)
  }
  function line(col,w,...p){
    g.beginPath();g.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
    finish(null,col,w)
  }
  function poly(col,...p){
    g.beginPath();g.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
    g.closePath();finish(col)
  }
  function plate(x,y,w,h,r,col,edge,lw=1){
    g.beginPath()
    g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r)
    g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()
    finish(col,edge,lw)
  }
  function glint(x,y,r,col){
    poly(col,x,y-r,x+r*.22,y-r*.22,x+r*.82,y,x+r*.22,y+r*.22,x,y+r,x-r*.22,y+r*.22,x-r*.82,y,x-r*.22,y-r*.22)
  }
  function tree(x,y,size,snow){
    local(x,y,size,size,0,()=>{
      if(snow){
        rect(-.025,-.7,.05,.7,'#344864')
        art('M0 -1 L.18 -.55 L.11 -.56 L.32 -.20 L.19 -.23 L.36 -.06 L-.36 -.06 L-.19 -.23 L-.32 -.20 L-.11 -.56 L-.18 -.55 Z','#2a4d69')
        art('M0 -1 L.18 -.55 L.04 -.63 L.30 -.22 L-.04 -.42 L-.22 -.3 L-.07 -.59 L-.18 -.55 Z','#eaf6ff')
      }else{
        art('M0 0 Q.05 -.36 -.2 -.48 L-.03 -.66 L-.08 -.84 M-.1 -.43 L.24 -.58 M-.14 -.53 L-.46 -.66',null,'#2d4846',.055)
        for(const [tx,ty] of [[0,-.88],[-.41,-.69],[.32,-.61],[-.13,-.59]]){
          oval(tx,ty,.29,.078,'#244d4c')
          oval(tx+.04,ty-.05,.21,.069,'#40645b')
        }
      }
    })
  }
  function mountains(){
    for(let band=0;band<3;band++){
      for(let j=-1;j<10;j++){
        const n=band*11+j
        const x=j*135+noise(n+143)*36,y=250
        const h=band===0?92+noise(n+38)*116:band===1?73+noise(n+281)*109:43+noise(n+274)*68
        const w=ink?68+noise(n+398)*85:121+noise(n+377)*82
        local(x,y,w,h,0,()=>{
          if(ice){
            art('M-1 0 L-.58 -.46 L-.46 -.53 L-.13 -.91 L0 -1 L.14 -.87 L.31 -.55 L.4 -.56 L.75 -.27 L1 0 Z',
              ['#bfdaea','#7296c0','#456b93'][band])
            art('M-1 0 L-.58 -.46 L-.46 -.53 L-.13 -.91 L0 -1 L-.09 -.80 L.02 -.72 L-.22 -.44 L-.16 -.53 L-.37 -.42 L-.51 -.19 Z','#eff8ff')
            art('M0 -1 L.14 -.87 L.31 -.55 L.4 -.56 L.7 -.32 L.4 -.48 L.51 -.29 L.28 -.52 L.22 -.46 L.07 -.79 L-.01 -.65 L-.13 -.60 L-.06 -.80 Z','#b5d7ed')
          }else{
            art('M-1 0 Q-.55 -.24 -.49 -.63 L-.34 -.69 L-.24 -.89 L-.08 -.98 L.08 -.95 L.13 -1 L.29 -.91 L.35 -.64 L.48 -.57 Q.55 -.22 .96 0 Z',
              sky(-1,0,...[['#72948d','#dce1c4'],['#3c6e68','#a1c2ab'],['#244c51','#6c9d87']][band]))
            for(let k=0;k<8;k++){
              const a=.01+noise(60+k)*.32
              line('#102e382b',.024,a,-.79-noise(73+k)*.09,a+.06,-.29-noise(75+k)*.36)
            }
            art('M-.51 -.52 L-.34 -.69 L-.24 -.89 L-.08 -.98 L.07 -.95 L-.14 -.84 L-.25 -.55 L-.32 -.57 L-.5 -.20 Z','#faf6d528')
          }
        })
      }
      rect(0,114+band*30,960,160-band*30,sky(114+band*30,251,'#fff9e900',ice?'#daeeffd0':'#f4edcec9'))
    }
  }
  function paintFar(){
    rect(0,0,960,350,sky(0,229,...(city?['#171944','#693b8e','#ff89a0']:ice?['#4379b8','#98d7ed','#fff4d2']:
      sand?['#9b435b','#f58351','#ffcf7b']:['#639b9d','#eccfa1','#ffedc6'])))
    const sx=city?567:ink?553:sand?402:585
    glow(sx,94,157,city?'#ffd9ff89':'#ffee98ce')
    dot(sx,94,city?39:sand?61:38,ink?'#da5937':city?'#fffff4':'#fff2b2')
    if(!city)for(let j=0;j<20;j++){
      const x=noise(784+j)*1000,y=23+noise(718+j)*127
      oval(x,y,35+noise(874+j)*94,1+noise(432+j)*3,'#fff7d656')
    }
    if(ink||ice){
      mountains()
      if(ink){
        local(633,229,1,1,0,()=>{
          for(let i=0;i<4;i++){
            const w=13+i*4,y=-84+i*19
            rect(-w,y,w*2,24,'#423f3e')
            for(let j=-1;j<=1;j++)rect(j*w*.6-2,y+5,4,8,'#ffbe67')
            poly('#203f40',-w-13,y-4,-w-7,y-1,0,y-15,w+8,y-1,w+14,y-4,w+6,y+4,-w-6,y+4)
          }
          line('#203f40',2,0,-112,0,-86)
          dot(0,-110,3,'#de7141')
        })
        art('M0 191 Q210 248 304 211 T466 226 Q570 244 619 208 Q696 191 960 209 V262 H0 Z','#446b60')
        for(let i=0;i<18;i++)tree(i*58,225+noise(i)*15,14+noise(i+301)*41,false)
        art('M173 244 Q332 130 469 243 L435 248 Q331 169 204 249 Z','#204442')
        art('M181 230 Q331 120 456 233',null,'#9e4735',4)
        for(let i=1;i<13;i++)line('#713d32',3,186+i*20,229-52*sin(i/13*PI),186+i*20,244-52*sin(i/13*PI))
      }else{
        for(let i=0;i<44;i++)tree(i*24,254,18+noise(i+23)*61,true)
        for(const [x,y] of [[348,228],[602,241],[573,225],[300,246]]){
          rect(x-16,y-19,32,22,'#70494b')
          poly('#474358',x-23,y-18,x,y-37,x+23,y-18)
          line('#fff',5,x-23,y-18,x,y-37,x+23,y-18)
          rect(x-8,y-14,6,9,'#ffca63');rect(x+4,y-14,7,8,'#ffd26e')
        }
        line('#32455a',2,-15,16,985,174)
        line('#32455a',1,-15,20,985,178)
      }
    }else if(sand){
      for(let j=0;j<10;j++){
        const x=j*112-46,h=62+noise(82+j)*89
        local(x,242,84,h,0,()=>{
          art('M-1 0 L-.67 -.3 L-.58 -.84 L-.52 -.88 L-.44 -.97 L.1 -1 L.19 -.91 L.39 -.9 L.51 -.28 L1 0 Z','#bf5050')
          art('M-.67 -.3 L-.58 -.84 L-.52 -.88 L-.44 -.97 L.1 -1 L.19 -.91 L-.28 -.89 L-.36 -.56 L-.46 -.60 L-.47 -.38 Z','#f48b50')
          art('M.17 -.83 L.39 -.89 L.51 -.28 L.02 -.05 L.25 -.35 Z','#9b4352')
          line('#e37853',.033,-.54,-.72,.39,-.77)
        })
      }
      art('M0 229 Q164 163 356 209 T751 199 L960 178 V269 H0Z','#ea7a3c')
      art('M0 220 Q297 136 444 231 Q588 177 802 212 L960 219 V270 H0Z','#ffc064')
      art('M445 231 Q586 180 768 209 Q618 202 562 240 Z','#d06538')
      for(let j=0;j<6;j++){
        const x=290+j*20,y=218+j*1.65
        poly('#6a3943',x-9,y,x-7,y-8,x-4,y-7,x,y-13,x+5,y-8,x+9,y-9,x+8,y,x+5,y,x+5,y+5,x+3,y+5,x+2,y,x-5,y,x-6,y+5,x-8,y+5)
      }
      art('M552 227 L567 189 L589 143 L606 137 L655 141 L694 173 L710 219 L682 218 Q633 111 580 218 Z','#883d45')
      art('M552 227 L567 189 L589 143 L606 137 L655 141 L650 149 L596 151 L580 193 Z','#c65c36')
    }else{
      dot(sx,94,52,null,'#ff8bd7a3',1.5)
      for(let j=0;j<61;j++)dot(noise(900+j)*960,noise(997+j)*132,noise(889+j)+.3,'#e9dcffb8')
      for(let band=0;band<2;band++)for(let i=0;i<33;i++){
        const x=i*32,h=(band?37:60)+noise(i+band*39)*123,y=253-h
        const neon=i%2?'#58ebff':'#ff6aa2'
        rect(x,y,36,h,band?'#1c204d':'#4b3783')
        rect(x+23,y,12,h,'#16193388')
        rect(x+2,y+2,19,2,neon)
        if(i%3===1){line('#59447d',1,x+17,y,x+17,y-19);dot(x+17,y-19,2,neon)}
        for(let k=0;k<4;k++)for(let b=0;b<h-14;b+=9)
          if(noise(k*7+b+i*43)>.47)rect(x+k*7+3,y+b+10,4,3,k%2?'#706fc0':'#ffbc9f')
        if(band&&i%4===2){
          rect(x+2,y+12,14,42,'#1e1235')
          for(let k=0;k<3;k++)line(neon,2,x+4,y+20+k*11,x+9,y+16+k*11,x+13,y+20+k*11)
          glow(x+9,y+29,25,neon+'60')
        }
      }
      for(const x of [357,627]){
        const y=x===357?72:114
        rect(x-7,y,14,132,'#1d1f51')
        line('#5ef9f7',2,x,y+11,x,197)
        line('#95fefd',2,x,y,x,y-19)
        oval(x,y+9,35,9,'#272a66','#ff62cc',3)
        oval(x,y+5,21,5,'#9ff4ff')
      }
      rect(0,213,960,10,'#211a43');rect(0,211,960,3,'#a6ecff')
    }
    rect(0,241,960,97,sky(241,333,...(city?['#57418c','#212041']:ice?['#dff9ff','#6d94bc']:
      ink?['#f7e6ad','#376763']:['#ffd590','#b05644'])))
    for(let j=0;j<108;j++)rect(noise(505+j)*960,242+noise(j+660)*67,noise(j+776)*73+2,1+noise(j+127),j%2?'#fff9d94d':'#18243325')
  }

  function landscape(){
    if(!backdrop&&typeof OffscreenCanvas==='function'){
      const layer=new OffscreenCanvas(960,340)
      const ctx=layer.getContext('2d',{willReadFrequently:true})
      if(ctx){
        const main=g;g=ctx
        try{g.lineCap='round';g.lineJoin='round';paintFar();backdrop=layer}finally{g=main}
      }
    }
    if(backdrop)g.drawImage(backdrop,0,0)
    else paintFar()
    const t=s.time
    if(ice){
      for(let j=0;j<3;j++){
        const x=(t*24+294+j*346)%1040-40,y=18+(x+15)*.158
        local(x,y,1,1,.03*sin(t*2),()=>{
          line('#273d5b',3,0,0,0,15)
          plate(-19,10,38,30,7,'#cd4537','#263451',2)
          plate(-16,13,32,15,4,'#253b61')
          rect(-1,13,2,16,'#c1effa');rect(-16,32,32,3,'#fcbb62')
          line('#c7edf4',1,-13,24,-6,16)
        })
      }
    }else if(city){
      const x=1200-(t*93+431)%1460
      for(let j=0;j<4;j++){
        const xx=x+j*71
        plate(xx,193,70,17,4,'#b378bd','#25204e',2)
        rect(xx+6,197,59,7,'#57eefa')
        for(let i=0;i<5;i++)rect(xx+11+i*13,196,4,10,'#291c57')
        rect(xx+3,205,63,2,'#ffddad')
      }
      glow(x,201,24,'#a2faffd9')
    }else if(sand){
      local(571+sin(t*.29)*42,98+sin(t*.8)*8,.8,.8,.06*sin(t*.7),()=>{
        art('M-6 24 C-41 -15 -17 -33 0 -33 C25 -33 36 -9 7 24 Z','#a94042','#733242',2)
        art('M-3 24 C-20 -6 -12 -31 0 -33 C16 -23 18 -1 3 24 Z','#ffb95f')
        line('#714142',1,-5,23,-3,32,3,32,6,23)
        rect(-5,30,10,6,'#6a333c')
      })
    }else for(let i=0;i<7;i++){
      const x=312+i*18+sin(t*.4)*58,y=108-sin(i*.81)*17+cos(i*t*.4)*2
      const a=sin(t*3+i)*4-2
      line('#273e42',1.6,x-6,y+a,x,y,x+6,y+a)
    }
    const n=ice?109:city?65:31
    for(let i=0;i<n;i++){
      const x=(noise(424+i)*1000+t*(ice?11:city?970:21))%1000-20
      const y=(noise(509+i)*355+t*(city?188:ice?23:9))%355-18
      if(city)line('#c7e9ff5b',1,x,y,x-4,y+14)
      else if(ice)dot(x,y,noise(832+i)*2+.83,'#ffffffc7')
      else oval(x,y,noise(972+i)*4+1,1.44,ink?'#cd6655ad':'#ffefb991',null,1,t+i)
    }
    rect(0,0,960,94,sky(0,94,'#18132659','#18132600'))
  }
  function boat(){
    const t=s.time,oil=getStock().oil
    const lift=sin(2*t)*2.2,hot=oil>=0
    local(480,206+lift,1,1,.033*sin(t*1.72),()=>{
      const m=s.pending?.memory??s.memory
      if(m&&!mystery){
        if(!m.actor)local(-50,-28,1,1,sin(t*4)*.09,()=>{
          art('M0 1 Q-29 -28 -43 -13 T-91 -10 L-81 -6 L-92 0 Q-48 6 -39 -4 Q-25 -12 -1 9Z','#c13d32','#7d3439',2)
          line('#ff8761',3,-42,-9,-75,-5)
        })
        else local(57,-29,1,1,sin(t*3)*.11,()=>{
          line('#6b3733',2,0,1,29,-9,30,12)
          art('M24 8 L35 7 L46 17 L38 31 L22 25Z','#ea9649','#7e4541',2)
          dot(34,18,4,'#643238')
        })
      }
      oval(0,43,80,5,'#25162c36')
      for(let j=0;j<6;j++)oval(sin(t*2+j)*17,40+j*4,41-j*5+sin(t*3+j)*5,1.3,'#ffefbb99')
      if(hot)glow(0,-29,95,'#ffb33bba')
      line('#674344',3,-58,17,-53,-31,0,-64,56,-26,61,16)
      line('#493432',3,0,-70,0,22)
      for(const j of [-1,1]){
        oval(j*54,-18,10,14,'#ff6a36','#863735',2)
        rect(j*54-5,-34,10,5,'#3e292f')
        line('#ffe497',2,j*54,-27,j*54,-10)
        if(hot)glow(j*54,-17,24,'#ffbd5bbc')
        line('#aa4e38',2,j*54,-5,j*55,5)
      }
      // 倾斜的邮戳、翻折信封与星灯。首封的印记保留到靠岸。
      local(0,-20,1,1,-.09+.04*sin(t*1.9),()=>{
        plate(-37,-25,74,48,5,'#ffce83','#693738',2.8)
        art('M-36 -22 L0 5 L36 -22 L36 -24 H-36 Z','#fff1ba','#ca8b5b',2)
        art('M-36 21 L-12 0 M36 21 L13 0',null,'#ce8a4f',2)
        dot(0,3,9,'#c04837','#742e27',2)
        glint(0,3,6,'#ffde8a')
      })
      art('M-95 -6 L-40 10 L9 4 L93 -6 L55 36 L-43 36 Z','#ef9762','#663638',3)
      art('M-94 -5 L-31 8 L1 34 L-44 34 Z','#fff0bc')
      art('M-43 36 L-16 6 L93 -6 L53 36 Z','#fbb55b')
      art('M-42 35 L0 20 L93 -6 L54 35 Z','#fff0c2')
      line('#9d4939',2,-43,36,0,20,-15,7)
      art('M-6 -65 Q-25 -76 0 -100 Q0 -90 8 -88 Q20 -77 6 -65 Z',hot?'#ff792f':'#887688','#aa542f',2)
      if(hot){
        glow(0,-78,47,'#ffe683e6')
        glint(0,-78,12+2*sin(5*t),'#fff8bd')
        for(let j=0;j<5;j++)glint(30*sin(2*t+j),-76-((t*28+j*13)%57),2+noise(j)*3,'#fff3aa')
      }
      dot(0,-62,4,'#9a4f34')
    })
  }
  // 两位邮差共用眨眼、视线和受挫反馈，各自的骨架、面纹与服装单独绘制。
  function mood(j){
    if(s.ending)return s.ending.won?'happy':'sad'
    const p=s.pending,key=j?'owl':'fox'
    if(p?.ending)return p.ending.won?'happy':'sad'
    if(p?.delta[key]>0)return 'happy'
    if(p?.delta[key]<0||getStock()[key]===1)return 'sad'
    return 'calm'
  }
  function eye(x,y,k,color,emotion,dir,owl){
    const t=s.time
    const phase=(t+(owl?1.65:.22))%3.8
    const open=phase<.17?abs(phase-.085)/.085:1
    local(x,y,k,k,0,()=>{
      if(emotion==='happy'){
        art('M-15 3 Q-1 -16 14 2',null,'#271c2c',6)
        line('#fffbee',2,-12,7,-6,3)
      }else local(0,0,1,max(.08,open),0,()=>{
        oval(0,0,16,22,'#fff8de','#35243b',3)
        oval(owl?-2:2,1,14,20,'#2a1f39')
        oval(owl?-2:2,5,12,15,color)
        oval(owl?-2:2,-2,9,15,'#1c1b30')
        dot(-5,-9,5.5,'#fffef4');dot(7,6,2.2,'#fff7d7')
        art('M-16 -6 Q-13 -27 7 -22 Q15 -20 18 -8',null,'#402634',3.5)
      })
      if(emotion==='sad'){
        line('#382337',4,-12,-27-5*dir,12,-27+5*dir)
        if(dir===1){
          art('M11 13 Q22 30 11 31 Q2 30 11 13','#8acfe4','#44627f',1.3)
          dot(10,26,2,'#e8ffff')
        }
      }else if(!owl)art('M-10 -32 Q0 -40 11 -32',null,'#923a2c',4)
    })
  }
  function fox(emotion){
    const fur=sky(-100,77,'#ffc347','#ff852e','#c93f2d'),border='#562635'
    const t=s.time
    // 绿披风和褶皱，风向延续至丝带。
    local(-63,65,1,1,.08*sin(t*2.7),()=>{
      art('M9 -14 Q-50 -42 -69 -17 T-129 -7 L-105 7 L-120 17 Q-76 24 -57 9 Q-28 -5 8 12 Z','#096b76',border,3)
      art('M-9 -13 Q-41 -27 -72 -10 Q-89 2 -122 -5',null,'#53cbc4',5)
    })
    art('M-91 153 Q-93 69 -52 56 L49 58 Q101 84 87 153Z','#0a5562',border,5)
    art('M-68 99 Q-99 81 -67 51 L54 44 Q90 65 66 91 L16 123 Z','#34b5a8',border,4)
    art('M-63 63 Q-5 74 67 57 Q52 95 -32 96 Z','#0b7b85')
    line('#aaf1d1',4,-71,68,-48,85,-19,92)
    for(const j of [-1,1])local(j*61,-49,j,1,j*(emotion==='sad'?.32:.034*sin(t*2+j)),()=>{
      art('M-47 -2 Q20 -85 37 -84 Q49 -77 37 20Z',fur,border,4.4)
      art('M-26 -18 Q1 -55 31 -70 Q36 -35 25 0 Z','#7c2a3a')
      art('M-5 -24 L10 -45 L13 -35 L26 -57 L21 -21 Z','#ffb58b')
      art('M12 -66 L32 -80 L39 -75 L39 -50 L31 -55 L27 -49 Z','#5b2a3a')
      line('#ffe899',3,-26,-27,-4,-50,13,-64)
    })
    art('M-85 -25 Q-77 -81 -18 -84 Q-20 -91 -29 -94 Q-6 -97 6 -86 L19 -98 Q24 -87 21 -81 Q79 -81 89 -19 L103 6 L92 6 L108 25 L93 24 Q71 70 14 80 Q-49 81 -88 39 L-108 35 L-98 21 L-112 11 L-93 7 Z',fur,border,4)
    art('M-86 -28 Q-66 -77 -13 -79 Q-40 -65 -45 -41 Q-66 -53 -86 -28 Z','#ffd163')
    art('M-84 -10 Q-42 -12 -1 37 Q29 -21 83 -15 L87 3 L99 17 L85 15 L89 27 Q53 70 9 77 Q-68 71 -92 32 L-103 31 L-88 18 L-97 12 L-81 9 Z','#ffdf9d')
    art('M-76 0 Q-26 -4 0 44 Q32 -5 79 -4 Q82 53 12 75 Q-61 68 -76 0 Z','#fff1cf')
    art('M-61 -42 Q-31 -60 -7 -35 Q-47 -48 -61 -24 Z M19 -39 Q52 -62 69 -33 L69 -21 Q46 -48 19 -39 Z','#ea5f2e')
    for(const j of [-1,1]){
      oval(j*62+6,24,17,8,'#fa9586a6')
      for(let k=-1;k<=1;k++)line('#dc6564',2.2,j*62+5+k*8,26,j*62+8+k*8,20)
      eye(j*38+7,1,.97,'#279e9e',emotion,j,false)
    }
    art('M-5 23 Q8 19 21 23 Q19 34 8 35 Q-3 33 -5 23 Z','#432334')
    oval(5,25,5,1.7,'#a76864')
    if(emotion==='sad')art('M-4 48 Q7 40 20 48',null,border,3.5)
    else if(emotion==='happy')art('M-8 39 Q9 45 24 39 Q14 64 4 56 Q-4 54 -8 39Z','#bc4f51',border,3)
    else art('M-8 38 Q-1 47 8 36 Q15 46 26 37',null,border,3)
    // 斜戴的邮务帽、搪瓷信徽。
    local(-27,-82,1,1,-.20,()=>{
      art('M-41 1 Q-53 -33 -19 -43 Q8 -54 44 -34 Q53 -26 49 -6 Z','#17888c','#422a33',4)
      art('M-39 -8 Q-32 -40 23 -39',null,'#77d9b3',4)
      art('M-42 -6 Q8 -24 54 -13 L63 -2 Q22 2 -41 16 Z','#163752','#492638',3)
      line('#eead51',3,-38,0,21,-10,53,-8)
      art('M-4 7 Q50 -13 82 -4 Q72 13 39 13 Z','#275962',border,3)
      dot(6,-18,17,'#d78636','#592c2e',2)
      dot(6,-18,13,'#ffe6a0')
      rect(-4,-23,20,12,'#ec6835')
      line('#fff4c4',2,-4,-23,6,-17,16,-23)
    })
    dot(-85,43,9,'#f29e37',border,2)
    glint(-86,42,7,'#fffac4')
  }

  function owl(emotion){
    const t=s.time,edge='#1c2139'
    const indigo=sky(-116,75,'#506da2','#324875','#172746')
    art('M-94 157 Q-107 70 -48 51 L47 52 Q110 64 100 157 Z',indigo,edge,4)
    art('M-46 145 L-32 85 L39 62 L58 139Z','#e4bb83')
    local(72,64,1,1,sin(t*2.3)*.075,()=>{
      art('M-13 -4 Q47 -42 77 -21 Q112 2 134 -18 L127 7 L143 10 Q103 34 71 12 T0 33Z','#bd3f45','#462039',4)
      art('M13 -11 Q48 -35 82 -13 Q102 3 126 -4',null,'#ff8f4f',5)
    })
    art('M-68 49 L56 47 Q88 65 76 92 L22 119 L-73 89 Q-91 70 -68 49 Z','#e0503c','#4b2939',4)
    art('M-66 75 Q-25 96 75 71 L65 93 L21 109 L-64 86Z','#952e47')
    line('#ffc560',4,-69,69,-54,77,-26,84)
    art('M-99 -42 Q-114 -62 -104 -104 Q-72 -89 -58 -83 Q-34 -97 -14 -94 L-19 -112 Q-3 -109 8 -92 Q23 -105 33 -105 L26 -90 L61 -81 Q90 -87 104 -105 Q113 -58 93 -39 Q116 14 85 46 L93 50 Q47 85 -10 78 Q-66 77 -100 39 L-90 39 Q-108 5 -99 -42 Z',indigo,edge,4.7)
    art('M-102 -96 L-66 -76 L-92 -50 L-86 -68 L-97 -60 Z M68 -74 L101 -95 L93 -62 L87 -69 L83 -51 Z','#81acbd')
    art('M-94 -13 Q-73 -73 -4 -43 Q47 -64 85 -24 Q107 32 41 64 L4 76 Q-95 67 -94 -13Z','#dfb27e')
    art('M-94 -9 Q-83 -74 -12 -39 Q42 -67 81 -26 Q94 24 31 61 L0 69 Q-87 56 -94 -9Z','#fff0cf')
    for(const j of [-1,1]){
      local(j*43-6,0,j,1,.06*j,()=>{
        dot(0,0,39,'#eab581')
        dot(0,-2,36,'#fffae4')
        for(let k=0;k<3;k++)line('#9a613f',2.6,34,22+k*4,41,19+k*4)
        oval(16,27,12,5,'#ff9b81aa')
      })
      eye(j*41-8,-1,1.1,'#d87921',emotion,j,true)
    }
    art('M-83 -48 Q-32 -54 -9 -35 Q11 -60 76 -48 Q23 -42 -8 -10 Q-44 -41 -83 -48 Z','#46628f')
    art('M-23 17 Q-9 0 6 16 L-10 41 Z','#f39321','#5c3434',3)
    poly('#ffe384',-19,16,-10,10,-11,31)
    if(emotion==='happy')art('M-22 21 L-9 44 L5 21 L-9 27Z','#9a4947','#583341',2)
    for(let j=0;j<4;j++){
      const x=-30+j*16
      line('#bf814b',2.5,x,47,x+4,52,x+8,47)
    }
    local(-8,-72,1,1,.07,()=>{
      line('#162545',14,-90,-6,-61,-16,39,-21,96,-8)
      line('#a97143',3,-87,-6,-59,-15,42,-20,93,-10)
      line('#c57a3c',10,-17,-14,19,-14)
      for(const j of [-1,1]){
        const x=35*j
        dot(x,-11,30,'#864b38',edge,3.2)
        dot(x,-14,29,'#ebab45','#ffdf82',2)
        dot(x,-14,23,'#142d4d','#613244',2.8)
        dot(x,-14,19,sky(-31,7,'#4697aa','#15375a','#3d6284'))
        line('#b8f7ee',4,x-15,-15,x-9,-25,x-3,-28)
        line('#83d7d7',2,x+6,1,x+14,-6)
        glint(x-18,-34,7,'#fff4ac')
      }
    })
  }
  function portrait(j){
    const feeling=mood(j),t=s.time,d=j?1:-1
    const chosen=(s.pending?.actor??s.chapter.options[s.selected]?.actor)===j
    const bob=sin(t*2.45+j)*1.55
    const burst=chosen&&s.pending?max(0,1-s.age*2):0
    const x=480+302*d,y=190+bob-abs(sin(burst*PI))*10
    glow(x,y,172,chosen?'#ffcc73aa':'#2e203440')
    local(x,y,1.085,1.085,d*(.035*sin(t*1.6+j)+(feeling==='sad'?.11:chosen?.045:0)),()=>{
      if(j)owl(feeling)
      else fox(feeling)
    })
    if(chosen&&feeling==='happy'){
      for(let h=0;h<3;h++)glint(x-d*(105+h*12),y-49-h*27+sin(t*2+h)*6,7+sin(t*4+h)*3,'#fff4a5')
    }
  }
  function text(str,x,y,size,col,width,weight=700){
    g.font=weight+' '+size+'px "Microsoft YaHei UI","PingFang SC","Noto Sans CJK SC",sans-serif'
    g.textAlign='center';g.textBaseline='middle';g.fillStyle=col
    g.fillText(str,x,y,width)
  }
  function heart(x,y,a,color){
    local(x,y,a,a,0,()=>art('M0 14 Q-24 -1 -13 -11 Q-5 -16 0 -8 Q7 -17 14 -10 Q24 -1 0 14Z',color))
  }
  function badge(j){
    const a=getStock(),v=j?a.owl:a.fox
    const x=j?779:181,y=283
    const hi=mood(j)==='sad',color=hi?'#ff9588':j?'#b0eced':'#ffe19a'
    plate(x-108,y-27,216,54,26,'#0d192deb',color,2.6)
    text(names[j],x-43,y,33,'#fff6d9',91)
    heart(x+28,y,1,'#ff8285')
    text(String(v),x+67,y,34,color,43)
  }
  function stores(){
    const a=getStock(),w=trust?197:308
    plate(480-w/2,256,w,54,27,'#101b31ef','#f1cd88',2.8)
    const x=trust?470:405
    local(x-41,283,1,1,0,()=>{
      art('M0 -20 Q-17 -2 -14 6 Q-9 21 5 16 Q25 9 0 -20 Z','#ffbf4a')
      art('M-8 2 Q-9 9 -2 11',null,'#fff5ad',3)
    })
    text((a.oil<0?'缺油':'油 ')+abs(a.oil),x+23,282,33,a.oil<0?'#ff9890':cream,91)
    if(!trust){
      line('#8e8273',1.7,478,267,478,298)
      const c=s.pending?.clues??s.clues
      text(mystery?'线索 '+c:(a.rope<0?'缺绳':'绳 ')+abs(a.rope),548,282,32,supply&&a.rope<0?'#ff9681':'#bce9e3',125)
    }
  }
  function letter(){
    const v=display(),p=s.pending
    const ending=s.ending||p?.ending
    const accent=ending&&!ending.won?'#ffac98':gold
    rect(0,315,960,225,sky(315,540,'#172840','#101b30','#091425'))
    line('#8f7865',1,0,315,960,315)
    const shade=p?'#fee3a0':'#abdad9'
    text(v.context,480,343,ending?36:31,ending?accent:shade,895)
    text(v.prompt,480,387,38,'#fff8e9',904)
    if(s.phase==='end'){
      line('#987d58',2,106,471,299,471,318,478)
      line('#987d58',2,854,471,661,471,642,478)
      text(ending.won?'家书已送达':'来日再渡',480,472,41,accent,304)
      return
    }
    for(let j=0;j<2;j++){
      const choice=v.options[j],x=j?491:25,center=x+222
      const weight=j?s.dial:1-s.dial,active=j===s.selected
      const y=420-weight*6
      const warn=!!choice.warning
      const edge=warn?'#ff907d':gold
      const base=active?(warn?'#ffbdab':'#ffe5a3'):'#203551'
      const tone=active?'#182239':'#fff4d9'
      const note=active?(warn?'#872c2e':'#674827'):(warn?'#ffad99':'#add5dd')
      const bounce=s.age<.3?sin(s.age*PI/.3)*1.7:0
      local(center,y+57+bounce,1,1,0,()=>{
        if(choice.disabled)g.globalAlpha=.42
        plate(-222,-54,444,113,22,'#070d19')
        plate(-222,-56,444,110,22,active?sky(-58,57,base,warn?'#ff9882':'#ffcb70'):base,active?edge:'#496380',active?3:2)
        if(active)plate(-215,-49,430,96,16,null,'#fff6c99c',2)
        if(s.intent===j){
          const width=370*(1-s.confirmTicks/confirmWindow)
          line('#fff2c9',6,-185,44,185,44)
          line('#297577',6,-185,44,-185+width,44)
        }
        const sign=j?1:-1
        local(181*sign,-22,sign,1,0,()=>{
          line(active?'#7d4726':'#8bb3cc',4,-4,-10,6,0,-4,10)
        })
        text(choice.label,0,-23,36,tone,311)
        text((warn?'不足  ':'')+choice.detail,0,20,31,note,409)
      })
    }
    const x=247+466*s.dial
    poly('#fff2b4',x-14,411,x,404,x+14,411,x,422)
  }
  function draw(ctx){
    g=ctx;g.save()
    try{
      g.beginPath();g.rect(0,0,960,540);g.clip()
      g.lineJoin='round';g.lineCap='round'
      landscape();boat();portrait(0);portrait(1)
      badge(0);badge(1);stores();letter()
    }finally{g.restore();g=null}
  }
  return {step,draw,reset,snapshot}
}
