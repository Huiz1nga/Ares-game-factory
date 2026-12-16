// 仅供本地试片。原场景函数直接取自对应交付版本，未重写玩法。
const rescueGames={story:function createScene(config){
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
},
dispatch:function createScene(config){
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  const tier=['easy','normal','hard'].indexOf(difficulty),touch=['snap','flow','weight'].indexOf(feel)
  if(engine!=='dispatch'||!['alpine','dusk','ink','neon'].includes(world)||
     !['sweep','switch','pulse'].includes(pattern)||tier<0||touch<0||
     ![3,5,7].includes(target)||!Number.isInteger(seed)||seed<1||seed>9999)throw new TypeError('云集日配置有误')
  const rush=pattern==='sweep',craft=pattern==='switch',wind=pattern==='pulse'
  const {PI,min,max,round,abs,floor,ceil,cos,sin,sqrt}=Math,tau=PI*2
  const mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t)
  const moveTicks=[4,8,13][touch],delay=[16,24,31][touch],repeat=[9,13,18][touch]
  const trip=[41,56,72][touch],back=[28,36,48][touch],jump=[50,67,80][touch]
  const spacing=[322,307,303][tier],lead=[475,389,354][tier],maxLives=craft?0:[3,2,2][tier]
  const period=[320,265,225][tier],seconds=craft?ceil(9+target*[13,11,9][tier]):0
  const names=craft?['果园','纸坊','装箱']:['西港','云桥','东港']
  const centers=[157,480,803],top=[224,206,224]
  const atHome=id=>({x:418+124*id,y:397})
  const atLine=(i,id)=>({x:centers[i]+(id?48:-48),y:top[i]+121})
  function rand(i){
    let n=seed^Math.imul(0x9e3779b9,i+33)
    n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b)
    return ((n^(n>>>16))>>>0)/4294967296
  }
  const order=[0,1,2].sort((a,b)=>rand(a+2)-rand(b+2))
  const kind=floor(rand(18)*2)
  const cargo=n=>n===0?[1,1]:((n+floor(rand(360+floor((n-1)/2))*2))%2?[1,2]:[2,1])
  const windTime=n=>period+floor(rand(70+n)*43)+(n===0?80:0)
  const windNeed=n=>1+(n+kind)%2
  function newMail(lane,n){
    const rank=(order.indexOf(lane)+2*n)%3,i=3*n+rank
    const release=n?null:0
    const due=lead+rank*spacing+floor(rand(120+i)*38)
    const load=rank===0?2:1
    const cost=load===2?202+floor(rand(230+i)*39):[160,190,211][floor(rand(250+i)*3)]+tier*5
    return {id:lane,n,due,release,work:0,cost,load}
  }
  function windowAt(n,due){
    return {id:order[n%3],n,due,need:windNeed(n)}
  }
  let s
  function reset(){
    const opening=windTime(0)
    s={status:'playing',tick:0,score:0,held:0,key:0,hold:0,selected:1,from:1,move:0,commands:[],
      crew:[0,1].map(id=>({id,line:-1,eta:0,total:0,...atHome(id),origin:atHome(id),destination:atHome(id)})),
      lanes:[0,1,2].map(id=>rush?newMail(id,0):{id,work:0,cost:craft?[106,111,129][id]+tier*5+floor(rand(450+id)*16):0}),
      stock:[0,0],harvest:[0,0],used:[0,0],lives:maxLives,misses:0,
      window:windowAt(0,opening),upcoming:windowAt(1,opening+windTime(1)),since:0,
      dispatches:0,recalls:0,transfers:0,assistTicks:0,parallelTicks:0,
      event:'ready',message:'',eventLine:null,last:-200,serial:0,flash:[],history:[],closed:[]}
  }
  reset()
  const ready=p=>p.line<0&&p.eta===0
  const docked=(id)=>s.crew.filter(p=>p.line===id&&p.eta===0).length
  const assigned=(id)=>s.crew.filter(p=>p.line===id).length
  const available=id=>!rush||(s.lanes[id].release!==null&&s.lanes[id].release<=s.tick)
  const enough=()=>cargo(s.score).every((count,i)=>s.stock[i]>=count)
  // 单艇逐件装、交完留岗。料齐时两艇共同接单，按本单件数并行快装、一起返港。
  // 合装可按上撤回一艇，已做进度不丢。双果单用单艇冷箱，拥堵或缺料时可直接调走。
  const batch=n=>{const [fruit,paper]=cargo(n);return fruit+paper}
  const slots=n=>cargo(n)[0]===2?1:2
  const doubleBooked=()=>craft&&s.status==='playing'&&assigned(2)===2
  const express=()=>doubleBooked()&&slots(s.score)===2&&enough()
  const crowdedBox=()=>doubleBooked()&&slots(s.score)===1
  const clock=()=>craft?max(0,seconds-s.tick/60):null
  const duration=kind=>kind==='recall'?back:kind==='transfer'?jump:trip
  function feedback(event,message,eventLine=null){
    s.eventLine=eventLine;s.event=event;s.message=message;s.last=s.tick;s.serial++
  }
  function spark(id,good,amount){
    s.flash.push({id,good,amount,tick:s.tick})
  }
  function mark(id,kind,total){
    s.history.push({line:id,tick:s.tick,kind,total,score:s.score})
  }
  function send(p,id,mode){
    p.origin={x:p.x,y:p.y}
    p.destination=id<0?atHome(p.id):atLine(id,p.id)
    p.line=id
    p.total=p.eta=duration(mode)
  }
  function shiftLine(key){
    const dest=(s.selected+key+3)%3
    s.move=moveTicks;s.from=s.selected;s.selected=dest
  }
  // 优先借出多余的一艘，合成线优先调库存富余的工位。
  function donor(dest){
    if(express())return null
    const surplus=id=>{
      if(assigned(id)>1)return 20
      if(craft)return id===2?(enough()?-5:0):s.stock[id]-cargo(s.score)[id]
      if(wind)return id===s.window.id?-4:id===s.upcoming.id?-2:1
      return (s.lanes[id].due-s.tick)/60
    }
    return s.crew.filter(p=>p.line>=0&&p.line!==dest)
      .sort((a,b)=>surplus(b.line)-surplus(a.line)||b.eta-a.eta||b.id-a.id)[0]
  }
  function issue(cmd,id){
    if(cmd==='recall'){
      const p=s.crew.filter(p=>p.line===id).sort((a,b)=>b.eta-a.eta||b.id-a.id)[0]
      if(!p){feedback('empty',names[id]+'没有可召回的艇',id);return}
      send(p,-1,'recall');s.recalls++
      feedback('recall',names[id]+'撤回一艇，返港后可再派')
      return
    }
    if(!available(id)){feedback('closed',names[id]+'正在补单，先去别处',id);return}
    if(express()){
      feedback('busy','两艇已接单，选装箱按 ↑ 可撤一艇',id);return
    }
    if(cmd==='transfer'){
      const p=donor(id)
      if(!p){feedback('empty',s.crew.some(ready)?'还有闲艇，确认派艇':assigned(id)?'别线没有艇，按上可召回':'正在返港，请稍等',id);return}
      const old=p.line
      send(p,id,'transfer');s.transfers++
      feedback('transfer',names[old]+' → '+names[id]+'　改派中')
      return
    }
    const p=s.crew.find(ready)
    if(!p){
      feedback('busy',s.crew.some(p=>p.line<0)?'正在返港，请稍等':donor(id)?'闲艇已派完，按下从别线调来':'两艇都在本岛，按上可召回',id)
      return
    }
    const more=assigned(id)>0
    send(p,id,'send');s.dispatches++
    feedback('dispatch',names[id]+(more?'增援出发':'信使出发'))
  }
  function controls(input){
    const held=(input.left?1:0)|(input.right?2:0)|(input.up?4:0)|(input.down?8:0)|(input.action?16:0)
    const tap=held&~s.held;s.held=held
    const dir=Number(!!input.right)-Number(!!input.left)
    s.hold=dir&&dir===s.key?s.hold+1:0;s.key=dir
    if(s.move>0)s.move--
    if(dir&&(tap&3||s.hold>=delay&&(s.hold-delay)%repeat===0))shiftLine(dir)
    const cmd=tap&4?'recall':tap&8?'transfer':tap&16?'send':''
    // 按下时锁定目的岛和到期帧。新切岛只启动新动画，不延长已确认指令的等待。
    // 同一帧到期的指令每帧发一条，按执行时的闲艇与工位状态判定。
    if(cmd)s.commands.push({cmd,id:s.selected,at:s.tick+s.move})
    if(s.commands.length&&s.commands[0].at<=s.tick){
      const job=s.commands.shift()
      issue(job.cmd,job.id)
    }
  }
  function travel(p){
    if(!p.eta)return
    const t=1-(--p.eta)/p.total
    const f=touch===0?1-(1-t)**2:touch===1?smooth(t):t*t*(2-t)
    p.x=mix(p.origin.x,p.destination.x,f)
    p.y=mix(p.origin.y,p.destination.y,f)-sin(t*PI)*(p.line===-1?12:25)
  }
  function deliver(id,kind,total){
    s.score++
    mark(id,kind,total);spark(id,true,'+1')
    feedback('delivered',craft&&total===2&&s.score<target?'快装送达，两艇返港后重新派遣':
      names[id]+(craft?'礼盒已送达':wind?'顺风起航':'急件送达'))
    if(s.score>=target)s.status='won'
  }
  function missed(id,reason){
    s.lives--;s.misses++
    mark(id,reason,docked(id));spark(id,false,'−1')
    const text={late:'急件超时',short:'艇没到齐',over:'挤满了，艇太多'}
    feedback('miss',names[id]+text[reason]+'，少一颗心')
    if(!s.lives)s.status='lost'
  }
  function mail(l,n){
    if(!available(l.id))return
    // 单艇泊位发生拥堵时保留已做进度，调走多余信使即可续工。
    if(n===l.load)l.work+=n===2?1.82:n
    if(l.work<l.cost&&l.due>s.tick)return
    if(l.work>=l.cost)deliver(l.id,'mail',n)
    else missed(l.id,'late')
    for(const p of s.crew)if(p.line===l.id)send(p,-1,'recall')
    s.lanes[l.id]=newMail(l.id,l.n+1)
    // 三岛都结清后开放下一轮，不让提前完工的人原地等到原时限。
    if(s.lanes.every(x=>x.n===l.n+1)){
      for(const x of s.lanes){x.release=s.tick+58;x.due+=x.release}
    }
  }
  function craftGoods(l,n){
    const id=l.id
    if(!n||(id===2?!enough():s.stock[id]===3))return
    if(id===2&&(crowdedBox()||n===1&&express()))return
    l.work+=n===1?1:id===2?batch(s.score):1.65
    if(l.work<l.cost)return
    l.work=0
    if(id<2){
      s.stock[id]++;s.harvest[id]++
      spark(id,true,'+1')
      feedback('made',names[id]+(id?'制好一张纸':'收好一份果'))
    }else{
      const bill=cargo(s.score)
      for(let j=0;j<2;j++){s.stock[j]-=bill[j];s.used[j]+=bill[j]}
      deliver(id,'gift',n)
      if(n===2&&s.status==='playing')for(const p of s.crew)send(p,-1,'recall')
    }
  }
  function sail(){
    if(s.tick<s.window.due)return
    const {id,n,need}=s.window,count=docked(id)
    if(count===need)deliver(id,'wind',count)
    else missed(id,count>need?'over':'short')
    s.closed.push({id,need,count,tick:s.tick})
    s.since=s.tick;s.window=s.upcoming;s.upcoming=windowAt(n+2,s.window.due+windTime(n+2))
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!(dt>0)||!Number.isFinite(dt))return
    s.tick++
    controls(input)
    for(const p of s.crew)travel(p)
    const counts=[0,1,2].map(docked)
    if(counts.filter(Boolean).length>1)s.parallelTicks++
    if(counts.includes(2))s.assistTicks++
    if(wind)sail()
    else for(const l of s.lanes){
      if(s.status!=='playing')break
      if(craft)craftGoods(l,counts[l.id])
      else mail(l,counts[l.id])
    }
    if(craft&&s.status==='playing'&&s.tick>=seconds*60){
      s.status='lost';feedback('timeout','市集打烊了')
    }
    s.flash=s.flash.filter(v=>s.tick-v.tick<=53)
  }
  function brief(id){
    const l=s.lanes[id],n=docked(id),assignedHere=assigned(id)
    const w=wind?(id===s.window.id?s.window:id===s.upcoming.id?s.upcoming:null):null
    const due=rush?(l.release===null?null:l.due):w?.due??null
    const waiting=rush&&!available(id)
    const full=craft&&id<2&&s.stock[id]===3
    const blocked=craft&&id===2&&!enough()
    const pair=id===2&&express()
    const stage=wind?(w===s.window?'now':w?'next':'later'):waiting?'reload':rush&&n>l.load?'crowded':
      full?'full':id===2&&crowdedBox()?'crowded':blocked?'needs':pair&&n<2?'rally':n?'work':'idle'
    return {id,name:names[id],stage,assigned:assignedHere,workers:n,incoming:assignedHere-n,
      ready:available(id),reload:l.release===null?null:waiting?(l.release-s.tick)/60:0,due,remaining:due==null?null:(due-s.tick)/60,
      work:l.work,cost:l.cost,workSeconds:wind?null:(l.cost-l.work)/(60*(rush&&l.load===2?1.82:pair?batch(s.score):craft&&id<2&&n===2?1.65:1)),
      progress:wind?(stage==='now'?(s.tick-s.since)/(s.window.due-s.since):0):l.work/l.cost,
      need:craft?(id===2?null:cargo(s.score)[id]):wind?w?.need??null:l.load,
      stock:craft&&id<2?s.stock[id]:null}
  }
  function hint(){
    if(s.status==='won')return '三岛收工，任务达成'
    if(s.status==='lost')return craft?'打烊了，重开再试':'错过太多班，重开再试'
    if(rush&&s.lanes.every(l=>!available(l.id)))return '本轮收单，下一轮即将开港'
    if(s.tick-s.last<=52&&(s.event==='miss'||s.eventLine===s.selected))return s.message
    if(wind)return names[s.window.id]+'开窗时要正好'+s.window.need+'艇'
    if(craft){
      if(crowdedBox())return '鲜果冷箱只容一艇，请调走一艇'
      if(express())return docked(2)===2?'双艇快装，交完一起返港':'两艇到齐后开始快装'
      if(s.crew.every(p=>p.line<0&&p.eta))return '返港后按确认重新派艇'
      if(enough())return assigned(2)?docked(2)?'单艇留岗，可提前补原料':'信使正赶去装箱':'料齐了，调艇去装箱'
      if(!s.dispatches)return '先派到果园和纸坊'
      const q=cargo(s.score)
      return '本单要'+q[0]+'果、'+q[1]+'纸，齐了装箱'
    }
    const jam=s.lanes.find(l=>available(l.id)&&assigned(l.id)>l.load)
    if(jam)return names[jam.id]+'只停一艇，请调走一艇'
    const lift=s.lanes.find(l=>l.load===2&&available(l.id)&&assigned(l.id)<2)
    if(lift)return names[lift.id]+'重件要两艇合抬'
    if(!s.crew.some(ready)&&s.crew.every(p=>p.line<0))return '信使返港，靠岸后再派艇'
    if(s.lanes.every(l=>!available(l.id)||assigned(l.id)===l.load))return '人手已到位，等候交件'
    return '轻件分头送，越早到越好'
  }
  function guide(){
    if(s.status!=='playing'||rush&&s.lanes.every(l=>!available(l.id)))return hint()
    const id=s.selected,p=donor(id),free=s.crew.some(ready)
    if(s.commands.length){
      const job=s.commands[0],label={send:'派艇',transfer:'改派',recall:'召回'}
      return names[job.id]+' · 等待'+label[job.cmd]+(s.commands.length>1?'　排队 '+s.commands.length+' 条':'')
    }
    if(crowdedBox())return id===2?'冷箱拥堵　按 ↑ 撤一艇或选原料岛改派':'按 ↓ 调一艇到'+names[id]+'，腾出冷箱'
    if(express())return id===2?'双艇快装后返港　按 ↑ 可撤一艇改单装':'双艇已接单　选装箱按 ↑ 可撤一艇'
    if(s.tick-s.last<60&&(s.event==='miss'||s.eventLine===id))return s.message
    if(s.tick-s.last<35&&s.event==='delivered')return s.message
    if(!s.dispatches)return craft?'左右选岛　确认派艇　果园、纸坊各一艇':'左右选岛　确认派艇'
    if(craft&&enough()&&!assigned(2)&&(free||p)){
      if(id!==2)return '原料齐了　选装箱'+(free?'按确认派艇':'按 ↓ 调艇')
      return free?'确认派一艇去装箱':'↓ 从'+names[p.line]+'调一艇装箱'
    }
    if(craft&&id===2&&slots(s.score)===1&&assigned(id)===1)return '冷箱已派齐　另一艇可备料'
    if(craft&&id===2&&enough()&&assigned(id)===1&&(free||p))
      return free?'确认加派快装　或让单艇留岗':'↓ 借'+names[p.line]+'一艇快装　或让它备料'
    if(craft&&id===2&&!enough()&&assigned(id)===2)return '还缺原料　选果园或纸坊按 ↓ 调艇'
    if(wind&&s.window.id===id&&assigned(id)>s.window.need)return '本岛艇太多，按 ↑ 召回一艘'
    if(rush&&!available(id))return '本岛已收单，左右选别岛'
    if(rush&&assigned(id)>s.lanes[id].load)return '单艇港拥堵　↑ 召回或选别岛按 ↓'
    if(rush&&free&&assigned(id)===1&&s.lanes[id].load===1)return s.lanes.some(l=>available(l.id)&&assigned(l.id)<l.load)?'本岛单艇已够，左右选别岛派艇':'已派齐，等候交件'
    if(free)return assigned(id)?'确认增援　↑ 召回本岛艇':p?'确认派闲艇　↓ 从'+names[p.line]+'调来一艇':'确认派闲艇'
    if(s.crew.some(p=>p.line<0))return '信使返港中，稍后确认再派'
    if(p)return '↓ 从'+names[p.line]+'调来一艇'+(assigned(id)?'　↑ 召回本岛艇':'')
    return '↑ 召回一艇　或左右选别岛按 ↓ 改派'
  }
  function snapshot(){
    const {status,score,tick,selected,held,move,commands,misses,lives,dispatches,recalls,transfers,assistTicks,parallelTicks,serial,event,message}=s
    const w=p=>({id:p.id,need:p.need,due:p.due,remaining:(p.due-tick)/60})
    return {status,score,target,hint:hint(),engine,pattern,world,seed,difficulty,feel,
      time:tick/60,tick,selected,move,held,pending:commands[0]?.cmd||'',commands:commands.map(c=>({...c})),travel:moveTicks,repeatDelay:delay,repeatGap:repeat,
      flight:trip,transferFlight:jump,returnFlight:back,available:s.crew.filter(ready).length,
      transferFrom:donor(selected)?.line??null,control:guide(),remaining:clock(),seconds,lives,maxLives,misses,
      dispatches,recalls,transfers,assistTicks,parallelTicks,serial,event,message,age:(tick-s.last)/60,
      lanes:[0,1,2].map(brief),crew:s.crew.map(({id,line,eta,x,y})=>({id,line,eta,x,y,mode:line<0?(eta?'return':'idle'):eta?'flight':'docked'})),
      stock:s.stock.slice(),capacity:3,harvest:s.harvest.slice(),used:s.used.slice(),
      order:craft?cargo(score):null,nextOrder:craft&&score+1<target?cargo(score+1):null,
      express:express(),expressRate:craft&&score<target&&slots(score)===2?batch(score):null,
      packSlots:craft&&score<target?slots(score):null,nextSlots:craft&&score+1<target?slots(score+1):null,
      window:wind?w(s.window):null,upcoming:wind?w(s.upcoming):null,closed:s.closed.map(x=>({...x})),
      history:s.history.map(x=>({...x}))}
  }



  // 云海、灯塔和屋顶均由本组件绘制。所有装饰仅看帧号，绘制不改变调度状态。
  const ice=world==='alpine',city=world==='neon',sand=world==='dusk',east=world==='ink'
  const navy='#172c46',milk='#fff8dc',honey='#ffd668',mint='#89f5ca'
  const palette={
    alpine:['#378bd6','#a5e7f2','#d9f5ee','#69aec9','#385f91','#f2fcff','#e94236','#55aeb3'],
    dusk:['#e57262','#ffbb72','#ffe6ac','#e2a175','#965572','#ffe3a2','#129794','#bf6655'],
    neon:['#141833','#513777','#db6d92','#4b5485','#263154','#8ef4fc','#ff529a','#5c60ba'],
    ink:['#97c1bf','#ede6c7','#f8efda','#92bcb6','#315467','#e8e9c9','#c9453b','#4b8684']
  }[world]
  let g,t
  const local=(x,y,k,fn,angle=0)=>{
    g.save();g.translate(x,y);g.rotate(angle);g.scale(k,k);fn();g.restore()
  }
  function fill(color,stroke,width=2){
    if(color){g.fillStyle=color;g.fill()}
    if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}
  }
  function linear(x1,y1,x2,y2,...colors){
    const grad=g.createLinearGradient(x1,y1,x2,y2)
    colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c))
    return grad
  }
  function haze(x,y,r,a,b){
    const q=g.createRadialGradient(x,y,0,x,y,r)
    q.addColorStop(0,a);q.addColorStop(1,b)
    return q
  }
  function oval(x,y,rx,ry,c,b,w=2,a=0){
    g.beginPath();g.ellipse(x,y,rx,ry,a,0,tau);fill(c,b,w)
  }
  function box(x,y,w,h,r,c,b,l=2){
    g.beginPath();g.roundRect(x,y,w,h,r);fill(c,b,l)
  }
  function path(pts,c,b,w=2){
    g.beginPath();g.moveTo(pts[0],pts[1])
    for(let j=2;j<pts.length;j+=2)g.lineTo(pts[j],pts[j+1])
    if(c)g.closePath()
    fill(c,b,w)
  }
  function line(pts,c,w=2){path(pts,null,c,w)}
  function arc(x,y,midX,midY,toX,toY,c,w){
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(midX,midY,toX,toY);fill(null,c,w)
  }
  function text(value,x,y,size,color,width=280){
    g.fillStyle=color;g.textAlign='center';g.textBaseline='middle'
    g.font='900 '+size+'px "Microsoft YaHei UI","Microsoft YaHei","PingFang SC",sans-serif'
    g.fillText(value,x,y,width)
  }
  function star(x,y,r,color){
    path([x,y-r,x+r*.25,y-r*.24,x+r*.85,y,x+r*.25,y+r*.25,x,y+r,x-r*.25,y+r*.25,x-r*.85,y,x-r*.25,y-r*.24],color)
  }
  function cloud(x,y,k,c){
    local(x,y,k,()=>{
      g.beginPath()
      g.moveTo(-114,4)
      g.bezierCurveTo(-103,-20,-79,-15,-72,-16)
      g.bezierCurveTo(-69,-42,-40,-46,-22,-34)
      g.bezierCurveTo(1,-88,56,-63,60,-29)
      g.bezierCurveTo(86,-37,105,-21,102,-8)
      g.bezierCurveTo(126,-12,142,-4,149,5)
      g.bezierCurveTo(144,18,-94,26,-114,4);fill(c)
    })
  }
  function peak(x,y,w,h,front){
    const base=front?'#537da5':'#7fabcc',lit=front?'#95c1d1':'#b2daeb'
    path([x-w,y+h,x-w*.4,y+h*.37,x,y,x+w*.41,y+h*.47,x+w,y+h],base)
    path([x-w,y+h,x-w*.4,y+h*.37,x,y,x-w*.1,y+h*.43,x-w*.24,y+h*.69,x-w*.19,y+h*.66,x-w*.54,y+h],lit)
    path([x-w*.59,y+h*.57,x-w*.4,y+h*.37,x,y,x+w*.54,y+h*.59,x+w*.28,y+h*.42,x+w*.22,y+h*.55,x+w*.12,y+h*.39,x+w*.05,y+h*.44,x-w*.08,y+h*.29,x-w*.32,y+h*.56,x-w*.29,y+h*.4],front?'#f7ffff':'#d8f1fa')
    path([x,y,x+w*.54,y+h*.59,x+w*.28,y+h*.42,x+w*.22,y+h*.55,x+w*.12,y+h*.39,x+w*.05,y+h*.44,x-w*.08,y+h*.29],front?'#c1ddeb':'#cae3ef')
  }
  function tree(x,y,k){
    local(x,y,k,()=>{
      if(ice){
        box(-2,-29,5,32,2,'#604355')
        for(let i=0;i<3;i++){
          const w=17-i*3,h=-i*13
          path([-w,h,0,h-31,w,h,0,h-4],['#1c555f','#267476','#38978d'][i])
          path([-w*.77,h-6,0,h-31,w*.77,h-6,w*.28,h-12,0,h-9,-w*.27,h-14],'#e2f9ff')
        }
      }else if(sand){
        arc(0,2,-9,-27,4,-49,'#83454c',6)
        for(let i=0;i<6;i++){
          const d=i%2?1:-1,w=30-floor(i/2)*5,h=-40-floor(i/2)*12
          g.beginPath();g.moveTo(4,-47);g.quadraticCurveTo(4+w*d*.76,h-20,d*w,h)
          g.quadraticCurveTo(d*w*.6,h-7,4,-45);fill(i%3?'#157b77':'#194e5e')
        }
      }else if(east){
        line([0,3,-9,-19,-4,-38,-13,-54],'#334953',5)
        line([-6,-16,10,-24,24,-24],'#334953',3)
        for(let i=0;i<3;i++){
          const x=[13,-14,-10][i],y=-27-i*14
          oval(x,y,20-i*2,6,'#244d55')
          oval(x-6,y-4,13,5,'#467968')
          oval(x+7,y-7,9,4,'#608761')
        }
      }else{
        box(-3,-48,6,48,1,navy)
        box(-5,-51,10,31,4,'#6cfbfc')
        box(-2,-47,4,19,2,milk)
        oval(0,-35,23,33,haze(0,-35,28,'#57edff88','#5dfdff00'))
      }
    })
  }
  function roof(x,y,w,h,color,trim){
    g.beginPath();g.moveTo(x-w,y)
    g.quadraticCurveTo(x-w*.58,y+4,x,y-h)
    g.quadraticCurveTo(x+w*.58,y+4,x+w,y)
    g.lineTo(x+w*.84,y+6);g.lineTo(x-w*.84,y+6);g.closePath();fill(color)
    arc(x-w,y,x,y+8,x+w,y,trim,2)
  }
  function skyline(){
    const [a,b,c,d,e]=palette
    box(0,0,960,540,0,linear(0,0,0,540,a,b,c,d))
    const sunX=city?660:sand?335:east?621:303,sunY=city?113:sand?125:east?98:112
    const sun=city?'#ffc8a2':east?'#ed7054':sand?'#fff3ba':'#ffffec'
    oval(sunX,sunY,171,171,haze(sunX,sunY,171,city?'#ff72883c':east?'#ffe9bf62':'#fff2bb94','#ffffff00'))
    oval(sunX,sunY,city?62:sand?59:41,city?62:sand?59:41,sun)
    if(city){
      for(let i=0;i<48;i++)oval(rand(713+i)*960,rand(821+i)*115,1.2,1.2,'#fffdee92')
      for(let i=0;i<7;i++)box(sunX-66,sunY+i*9,132,i*.8+1,0,'#955388')
      for(let row=0;row<3;row++){
        const width=28+row*14
        for(let i=0;i<960/width+1;i++){
          const x=i*width-row*8,y=78+row*65+rand(582+i+row*70)*113
          const paint=['#714477','#4a426e','#28395e'][row]
          box(x,y,width-2,395-y,1,paint)
          box(x+4,y-11,width*.6,13,0,paint)
          if(i%3===0)line([x+7,y,x+7,y-28],'#624573',2)
          box(x+3,y+5,3,49,1,i%2?'#64ccdd':'#ed80af')
          for(let j=0;j<10;j++)if(rand(i*41+j*8)>.33)box(x+10,y+7+j*10,width*.36,3,1,j%2?'#ffb57b9e':'#84e1ef96')
        }
      }
      for(const x of [36,331,916]){
        const y=x===331?70:105
        line([x,y-32,x,y+70],'#342b56',6)
        box(x-13,y,26,270,5,'#2d2a57')
        for(let i=0;i<3;i++)oval(x,y+28+i*17,26-i*4,6,'#372957',i===1?'#5efffb':'#fc6db2',3)
        star(x,y-31,6,'#efb275')
      }
      line([0,355,960,301],'#213056',13)
      line([0,355,960,301],'#52e1ee',2)
      for(let i=0;i<5;i++){
        const x=1140-(t*100)%1380+51*i,y=346-x*.056
        box(x,y-14,49,18,4,'#d7cdf8')
        box(x+3,y-11,43,8,2,'#795293')
      }
    }else if(ice){
      for(let i=0;i<8;i++)peak(i*151-29,49+rand(720+i)*84,158,208,false)
      for(const [x,y,w] of [[-23,97,163],[333,136,186],[671,75,220],[1000,125,180]])peak(x,y,w,246,true)
      for(let i=0;i<55;i++)tree(i*19,325+22*sin(i*.35),.5+rand(930+i)*.49)
      arc(-5,94,226,200,396,119,'#416580',2)
      for(let i=0;i<3;i++){
        const f=(t*.032+i/3)%1,x=-5*(1-f)**2+452*f*(1-f)+396*f*f,y=94*(1-f)**2+400*f*(1-f)+119*f*f
        line([x,y,x,y+10],'#324868')
        box(x-10,y+8,20,15,4,'#e15644','#3c425e')
        box(x-7,y+10,14,6,2,'#a4dfed')
      }
    }else if(sand){
      for(let i=0;i<8;i++){
        const x=i*145-42,y=128+rand(i+712)*97
        path([x-31,355,x+5,y+67,x+21,y+56,x+26,y,x+86,y-4,x+92,y+47,x+111,y+72,x+121,y+153,x+160,355],i%2?'#db8866':'#cc7062')
        path([x+26,y,x+86,y-4,x+92,y+47,x+78,y+40,x+61,y+45,x+53,y+11,x+26,y+12],'#ec9e65')
      }
      g.beginPath()
      g.moveTo(486,327);g.lineTo(511,237);g.bezierCurveTo(558,168,572,72,657,83)
      g.quadraticCurveTo(727,90,761,224);g.lineTo(821,333);g.lineTo(709,336)
      g.bezierCurveTo(701,82,600,79,577,325);fill('#a84d52')
      arc(556,193,646,1,728,195,'#ffbe76',9)
      for(let i=0;i<3;i++){
        g.beginPath();g.moveTo(-20,260+i*45)
        g.bezierCurveTo(280,186+i*48,671,389-i*28,980,214+i*52)
        g.lineTo(980,460);g.lineTo(-20,460);fill(['#ffc778','#e4925b','#ae5255'][i])
      }
    }else{
      for(let j=0;j<2;j++)for(let i=0;i<8;i++){
        const x=i*150-16-j*62,y=44+rand(907+i+j*8)*116+j*69,w=75+rand(i+412)*63
        const paint=j?'#3f7478':'#80a79f'
        g.beginPath();g.moveTo(x-w,375)
        g.bezierCurveTo(x-w*.34,271,x-w*.4,y+60,x-17,y+17)
        g.quadraticCurveTo(x+10,y-34,x+23,y+37)
        g.bezierCurveTo(x+w*.48,y+118,x+w*.22,285,x+w,375)
        fill(linear(x,y,x,375,paint,'#cddecf'))
        for(let k=0;k<4;k++)arc(x+12+k*4,y+41+k*11,x+w*.19,211+k*11,x+w*.36,275+k*15,'#deead838',4)
        if(j)tree(x,y+18,.45)
      }
      for(let i=0;i<4;i++){
        const y=105+i*23
        box(310-i*2,y,26+i*4,27,1,'#815347')
        roof(323,y,25+i*4,20,'#385064','#c4a16f')
      }
      line([323,70,323,89],'#4b5958',3)
      for(let i=0;i<5;i++){
        const x=680+30*i-t%85,y=51+sin(i+2)*13
        arc(x-11,y-5,x-4,y-7,x,y,'#284955',2)
        arc(x,y,x+4,y-6,x+12,y-7,'#284955',2)
      }
    }
    box(0,235,960,305,0,linear(0,235,0,540,'#93c4ee00',city?'#3035658a':east?'#e8efe1bb':'#fff8ce55',city?'#1d2048':palette[3]))
    for(let j=0;j<2;j++)for(let i=0;i<6;i++){
      const x=(i*228+j*124+t*(6+j*4))%1368-200
      cloud(x,338+j*115+27*sin(i*2+j*3),1.2+j*.45,city?'#8661ae45':east?'#f9f5e3b0':sand?'#ffdda07a':'#f6ffffaf')
    }
    if(!city)for(let i=0;i<4;i++)cloud((t*5+i*329)%1316-150,53+41*rand(i+824),.67,east?'#fff9e960':'#ffffed66')
  }

  function parcel(x,y,k,resource){
    local(x,y,k,()=>{
      if(resource===0){
        line([0,2,1,-15],navy,3)
        oval(5,-12,7,3,'#66ab4f',null,1,-.65)
        oval(-5,0,8,10,'#ff8250',navy,2)
        oval(4,0,8,10,'#f45a42',navy,2)
        oval(-5,0,8,8,'#ff7855')
        oval(-7,-4,3,2,milk)
      }else if(resource===1){
        for(let i=0;i<3;i++)box(-13+i,-3-i*4,26,12,2,'#fff7da',navy,1.7)
        line([-4,-7,9,-7],'#b17a53')
      }else{
        box(-13,-10,26,21,2,'#f4ad54',navy,2)
        box(-15,-12,30,7,2,honey,navy,2)
        box(-3,-13,6,23,1,'#ce453e')
        arc(-1,-12,-17,-23,-9,-12,'#dc5044',4)
        arc(1,-12,17,-23,9,-12,'#dc5044',4)
      }
    })
  }
  function traveler(x,y,i){
    local(x,y+sin(t*3.4+i*2)*1.25,.85,()=>{
      const color=['#cf5044','#13a196','#dd8a36'][i%3]
      box(-8,-12,16,14,5,color,navy,2)
      oval(0,-19,10,10,'#ffcf97',navy,2)
      box(-11,-29,22,11,6,color,navy,2)
      box(-13,-23,25,5,2,milk)
      for(const d of [-1,1])oval(4*d,-16,1.5,2,navy)
      line([-4,0,-4,3],navy,3);line([5,0,5,3],navy,3)
    })
  }
  function building(id,n){
    const hot=palette[6],wall=city?'#453d77':sand?'#ffcf86':east?'#ffefcb':'#fff5ca'
    const dark=city?'#272954':east?'#794238':sand?'#934044':'#a44b37'
    const color=(id===0?'#e96047':id===1?'#0e9293':'#dc7637')
    box(-56,-57,112,54,3,wall,navy,3)
    box(34,-56,20,51,2,city?'#312e5d':'#62485437')
    if(ice){
      box(28,-100,15,41,2,'#9f5243',navy,3)
      box(25,-102,21,9,3,milk,navy)
      for(let j=0;j<3;j++){
        const q=(t*.5+j/3)%1
        oval(35+q*13,-107-q*26,4+6*q,5+5*q,'#ffffff87')
      }
      path([-71,-53,-27,-92,26,-92,69,-53],color,navy,3)
      path([-66,-53,-29,-92,23,-92,61,-58,48,-59,32,-70,10,-78,-32,-72],palette[5])
      path([-49,-53,-17,-86,15,-53],wall,navy,3)
      line([-55,-50,-17,-90,18,-51],navy,9)
      line([-54,-55,-17,-93,16,-56],palette[5],7)
    }else if(sand){
      box(-53,-67,106,17,3,'#ffb969',navy)
      for(let j=0;j<6;j++)box(-53+j*18,-72,13,12,2,'#ffe0a1',navy)
      line([0,-113,0,-77],navy,3)
      g.beginPath();g.moveTo(-35,-67)
      g.bezierCurveTo(-38,-91,-10,-87,0,-107)
      g.bezierCurveTo(6,-92,39,-93,35,-67)
      fill(linear(-36,0,33,0,'#ffea91','#11b3a6','#126274'),navy,3)
      oval(0,-108,5,5,honey,navy,2)
      for(const d of [-1,1])box(d*46-6,-52,12,44,4,'#ffdf9a',dark,2)
    }else if(city){
      box(-47,-91,90,36,6,'#2b244d',navy,3)
      box(-42,-85,81,17,3,id===1?'#5efde6':'#fe6aba')
      for(let i=0;i<6;i++)line([-34+13*i,-83,-38+13*i,-72],'#523466',4)
      box(-63,-63,126,15,4,'#796bb0',navy,4)
      line([-57,-55,57,-55],palette[5],5)
      box(-56,-47,9,35,3,hot)
      line([34,-113,34,-92],navy,3)
      star(34,-111,7,milk)
    }else{
      for(let i=0;i<2;i++){
        const y=-54-i*29
        if(i)box(-36,y,72,24,2,wall,navy)
        roof(0,y,72-i*19,30-i*6,navy,'#99bdb5')
        line([-53+i*15,y+6,53-i*15,y+6],dark,4)
      }
      for(const x of [-52,-23,23,52])line([x,-46,x,-4],dark,6)
      for(const x of [-46,46]){
        line([x,-50,x,-25],navy,2)
        oval(x,-35,8,11,hot,navy,1.5)
        line([x,-26,x,-20],hot,3)
      }
    }
    for(const x of [-30,30]){
      box(x-8,-40,16,19,5,city?'#75ebef':'#ffbd5e',navy,2)
      line([x,-39,x,-22],navy,2)
    }
    box(-13,-33,26,30,9,dark,navy,3)
    box(-9,-29,18,27,7,n?'#fff3a1':'#453245')
    box(-58,-7,116,8,2,'#c17e54',navy)
    if(!east&&!city){
      for(let i=0;i<8;i++)box(-49+i*12,-52,13,11,4,i%2?milk:color,navy,1)
    }
    if(craft){
      oval(0,-57,21,21,milk,navy,3)
      parcel(0,-55,.98,id)
    }else if(wind){
      line([20,-51,20,-104],navy,3)
      const end=sin(t*6+id)*6
      path([20,-103,54,-99+end,41,-90+end,52,-81+end,20,-84],s.window.id===id?honey:milk,navy,2)
    }else{
      local(-2,-54,1,()=>{
        box(-19,-13,38,26,4,milk,navy,3)
        line([-18,-11,0,3,18,-11],color,3)
        oval(0,3,4,4,color)
      })
    }
  }
  function island(l){
    const id=l.id,x=centers[id],y=top[id]
    const selected=id===s.selected
    local(x,y,1,()=>{
      const cap=ice?'#f0fff8':sand?'#ffe19a':east?'#accc82':'#94bbe9'
      const base=palette[4]
      path([-129,-8,-118,28,-87,41,-51,78,-19,68,14,92,72,61,101,39,119,29,129,-8],linear(0,8,0,90,base,city?'#141535':navy),navy,3)
      for(let i=0;i<6;i++){
        const x=-98+i*38,h=12+34*rand(402+id*37+i)
        if(city){
          box(x-7,14,21,h+11,3,'#423a73',navy,2)
          box(x-4,h+18,15,5,1,mint)
          path([x-5,h+23,x+1,h+47+4*sin(t*9+i),x+11,h+23],linear(0,h+20,0,h+54,mint,'#76edff00'))
        }else{
          path([x-25,10,x+3,33+h,x+20,19],i%2?palette[7]:palette[4])
          path([x-25,10,x+3,33+h,x-5,31],ice?'#a1d5ee':sand?'#efa464':'#719a7c')
          if(ice)path([x-10,17,x+2,54+h,x+9,21],'#caf5ff')
        }
      }
      if(east){
        box(-83,20,19,112,7,linear(0,45,0,132,'#b9f8e9','#caf2fb00'))
        for(let i=0;i<3;i++){
          const y=33+(i*27+t*70)%74
          line([-80+i*6,y,-80+i*6,y+19],'#edf9eb99')
        }
      }
      oval(0,-9,133,31,navy)
      oval(0,-12,130,30,cap,selected?honey:navy,selected?6:2)
      oval(0,-15,123,24,ice?'#bce3ef':sand?'#eeb166':city?'#574f87':'#7ca474')
      oval(-11,-14,86,14,'#1b293850')
      tree(-88,-19,1.35)
      tree(-110,-12,.72)
      tree(88,-28,.99)
      local(-9,-15,1,()=>building(id,l.workers))
      if(craft&&id<2){
        for(let j=0;j<3;j++){
          const x=56+j*20
          if(j<s.stock[id])parcel(x,-12,.85,id)
          else oval(x,-9,9,5,'#333f5e69',milk,1.6)
        }
      }else if(wind){
        for(let j=0;j<(l.need||0);j++)traveler(66+j*26,-8,id+j)
      }else{
        const num=craft?1:l.ready?l.need:0
        for(let j=0;j<num;j++)parcel(62+j*25,-14,.9,2)
        if(!craft&&l.ready)traveler(-64,-3,id)
      }
      if(l.workers){
        for(let i=0;i<3;i++)star(46+23*i,-34-(t*43+i*13)%38,4+sin(t*7+i)*2,honey)
      }
      if(selected){
        const y=-134+sin(t*4)*4
        path([-21,y,-14,y-6,14,y-6,21,y,0,y+18],honey,navy,4)
      }
    })
  }
  function lanesBelow(){
    for(let i=0;i<3;i++){
      const x=centers[i],y=top[i]+61
      const active=assigned(i)>0,selected=s.selected===i
      g.setLineDash([5,12]);g.lineDashOffset=-(t*22)%17
      arc(480,457,x,435,x,y,selected||active?'#244060b0':'#21385762',7)
      arc(480,457,x,435,x,y,selected?honey:active?mint:'#ffffffc9',3)
      g.setLineDash([]);g.lineDashOffset=0
    }
    path([300,457,660,457,635,498,575,513,407,513,325,493],palette[4],navy,4)
    for(let i=0;i<8;i++)box(334+i*40,463,18,15,4,i%2?milk:honey,navy,2)
    oval(480,455,183,21,'#75465b',navy,4)
    oval(480,449,182,20,linear(0,430,0,476,'#ffed9c','#bb6952'),navy,3)
    for(let i=-4;i<=4;i++){
      const x=480+i*33
      line([x,439,x+9*i,457],'#61324b5c',2)
    }
    for(let x of [418,542])oval(x,448,52,10,'#69394566',milk,2)
    for(let x of [318,642]){
      box(x-5,414,10,42,3,navy)
      oval(x,412,9,10,honey,navy,3)
      oval(x-2,409,4,4,milk)
    }
  }
  // 两只信使气球共用吊篮结构。球囊有裁片、反光、尾翼、悬索和随速度倾斜的耳朵。
  function balloon(p){
    const fox=!p.id,f=p.eta?p.eta/p.total:0
    const swing=sin(t*3.2+p.id*2),lean=p.eta?.17*sin(f*PI)*Math.sign(p.destination.x-p.origin.x):.04*swing
    const y=p.y+swing*3
    const body=fox?'#ff7544':'#1bd0bd',edge=fox?'#b83535':'#166992',shine=fox?'#ffdc79':'#aaffde'
    const k=p.line<0&&!p.eta?1:.81
    if(p.eta){
      for(let j=1;j<=4;j++){
        const x=p.x+(p.origin.x-p.x)*j*.065
        oval(x,y+34+j*1.2,7-j,3,'#fff9deae')
      }
    }
    local(p.x,y,k,()=>{
      const flap=sin(t*(p.eta?17:5)+p.id)
      for(const d of [-1,1]){
        local(d*31,7,1,()=>{
          g.scale(d,1)
          for(let i=0;i<3;i++){
            oval(13-i*2,i*7-5,16-i*2,5.5,i===2?shine:milk,navy,2,-.51+i*.22)
          }
        },d*flap*.22)
        line([d*26,16,d*17,36],navy,3)
      }
      path([-23,35,23,35,17,52,-17,52],linear(-20,0,20,0,'#d27b38','#ffcc67','#aa4831'),navy,3)
      box(-25,32,50,7,3,'#ffdb7c',navy,2)
      for(let i=-1;i<2;i++)line([i*10,39,i*9,51],navy,1.5)
      local(0,-4,1,()=>{
        for(const d of [-1,1]){
          if(fox){
            path([d*5,-34,d*32,-51,d*35,-18],body,navy,4)
            path([d*15,-30,d*29,-43,d*30,-24],milk)
          }else{
            oval(d*17,-39,10,21,body,navy,3,d*.22)
            oval(d*17,-42,4,13,milk,null,1,d*.22)
          }
        }
        oval(0,-3,40,37,linear(-23,-33,13,31,shine,body,edge),navy,4)
        arc(-10,-38,-41,-16,-20,24,'#fff9d175',2)
        arc(14,-36,36,-13,22,18,'#6e405457',2)
        oval(-14,-26,11,4,'#fffde7be',null,1,-.54)
        oval(-11,7,20,15,milk);oval(11,7,20,15,milk)
        oval(0,15,21,11,milk)
        const blink=(s.tick+p.id*83)%223>216
        for(const d of [-1,1]){
          oval(d*13,2,4.4,blink?.75:6,navy)
          if(!blink)oval(d*13-1,0,1.7,2,milk)
          oval(d*21,11,6,3,'#ff967f')
        }
        oval(0,9,4,3,navy)
        arc(-6,14,-2,18,0,13,navy,1.8);arc(0,13,2,18,6,14,navy,1.8)
        box(-13,27,26,6,3,edge,navy,2)
      },lean)
      if(p.line>=0&&!p.eta&&craft&&p.line<2)parcel(0,42,.7,p.line)
    },lean*.65)
  }

  function sign(l){
    const i=l.id,x=centers[i],y=top[i]+27
    const chosen=i===s.selected,now=wind&&l.stage==='now'
    const wait=rush&&!l.ready
    const critical=l.remaining!==null&&l.remaining<2.1&&!wait
    const ok=wind&&l.need&&l.workers===l.need
    const crowded=l.stage==='crowded'
    const base=crowded||critical&&!ok?'#882e3c':chosen?'#19344b':wait?'#395064':'#1b2a40'
    const rim=chosen?honey:now?'#f79747':l.workers?mint:'#e3f5f0'
    const left=x-136
    const stroke=chosen?6:3
    box(left,y-28,272,60,19,'#0a19264d')
    box(left,y-33,272,61,18,base,rim,stroke)
    let name=l.name,value='',progress=l.progress
    if(rush){
      name+=wait?'':crowded?'·拥堵':l.need===2?'·双艇':'·单艇'
      value=wait?'待下轮':Math.max(0,l.remaining).toFixed(1)+'秒'
    }else if(craft){
      value=l.id<2?l.stock+' / '+l.need:crowded?'拥堵':l.stage==='needs'?'等料':l.stage==='rally'?'等双艇':l.workers===2?'快装中':l.workers?'打包中':'料齐'
    }else{
      value=now?l.need+'艇 '+max(0,l.remaining).toFixed(1)+'秒':l.need?'下轮 '+l.need+'艇':'候风'
    }
    const split=rush&&!wait?157:wind?84:116
    text(name,left+10+split*.5,y-6,rush?28:32,chosen?honey:milk,split-3)
    text(value,left+split+132-split/2+2,y-6,wind?30:34,wait?'#e0e9ec':ok?mint:now?honey:milk,251-split)
    box(x-113,y+14,226,8,4,'#0a1627')
    if(progress>0&&(!craft||i===2))box(x-113,y+14,226*min(1,progress),8,4,wind?ok?mint:honey:mint)
    if(craft&&i<2){
      for(let j=0;j<3;j++)box(x-112+j*76,y+14,70,8,4,j<l.stock?mint:j<l.need?'#ff9b61':'#43546e')
      if(l.stock<3&&progress>0)box(x-112+l.stock*76,y+14,70*progress,8,4,milk)
    }
    if(chosen){
      const u=1-s.move/moveTicks
      const w=sin(u*PI)*9
      for(const d of [-1,1]){
        const a=x+(144+w)*d
        path([a+10*d,y-14,a-3*d,y,a+10*d,y+14],honey,navy,2)
      }
    }
  }
  function ledger(){
    const free=s.crew.filter(ready).length
    box(27,407,221,62,25,'#132c45ec','#ffefa8',3)
    if(craft){
      if(s.status==='playing'){
        const next=s.score+1<target?cargo(s.score+1):null
        const cold=slots(s.score)===1,accent=cold||express()?honey:mint
        const label=cold?'双果单 · 冷箱只容一艇':'单艇留岗　双艇'+batch(s.score)+'倍速后返港'
        box(126,12,708,54,22,crowdedBox()?'#882e3c':'#132c45f2',accent,3)
        text(label,339,39,31,accent,398)
        line([554,24,554,54],'#fff8dc77',2)
        text(next?'下一单 '+next[0]+'果 '+next[1]+'纸':'最后一单',694,39,31,milk,248)
      }
      const v=clock()
      oval(68,438,18,18,null,v<10?'#ff8c72':milk,4)
      line([68,427,68,439,77,444],milk,3)
      text(ceil(v)+' 秒',157,438,35,milk,132)
    }else{
      for(let j=0;j<maxLives;j++){
        local(137+(j-(maxLives-1)/2)*55,442,1,()=>{
          g.beginPath();g.moveTo(0,14)
          g.bezierCurveTo(-52,-15,-5,-38,0,-17)
          g.bezierCurveTo(5,-38,52,-15,0,14)
          fill(j<s.lives?'#ff7164':'#2d4254',j<s.lives?'#ffe3b5':'#627788',3)
          if(j<s.lives)oval(-10,-15,5,3,'#fff9cc',null,1,-.64)
        })
      }
    }
    box(712,407,221,62,25,'#132c45ec',mint,3)
    text('闲艇 '+free+' / 2',822,438,33,free?mint:milk,192)
    const danger=s.event==='miss'&&s.tick-s.last<60
    box(82,482,796,51,20,danger?'#8c3948':'#142b42f7',danger?'#ffb793':milk,3)
    text(guide(),480,507,32,milk,752)
    for(const fx of s.flash){
      const u=(s.tick-fx.tick)/54,x=centers[fx.id],y=top[fx.id]
      g.save()
      g.globalAlpha=1-u*u
      for(let i=0;i<9;i++){
        const r=(i+.45)*tau/9
        star(x+cos(r)*(32+75*u),y-87+sin(r)*(21+46*u)-36*u,7*(1-u)+2,fx.good?honey:'#ff6f55')
      }
      oval(x,y-91-u*33,34,23,fx.good?'#1b5149':'#a03242',milk,3)
      text(fx.amount,x,y-92-u*33,33,milk,55);g.restore()
    }
  }
  function draw(ctx){
    g=ctx;t=s.tick/60;g.save()
    try{
      g.lineJoin='round';g.lineCap='round'
      skyline()
      lanesBelow()
      const lanes=[0,1,2].map(brief)
      for(const l of lanes)island(l)
      for(const p of s.crew.slice().sort((a,b)=>a.y-b.y))balloon(p)
      for(const l of lanes)sign(l)
      ledger()
    }finally{g.restore();g=null}
  }
  return {step,draw,snapshot,reset}
},
settle:function createScene(config){
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  if(engine!=='settle'||!['alpine','ink','dusk','neon'].includes(world)||
    !['flow','snap','weight'].includes(feel)||!['sweep','switch','pulse'].includes(pattern)||
    !['easy','normal','hard'].includes(difficulty)||![3,5,7].includes(target)||
    !Number.isInteger(seed)||seed<1||seed>9999)throw new TypeError('营造配置有误')
  const {PI,min,max,abs,sin,cos,ceil,floor}=Math,tau=2*PI
  const city=pattern==='sweep',base=pattern==='switch',street=pattern==='pulse'
  const [travel,delay,repeat]={snap:[4,15,8],flow:[9,23,14],weight:[15,31,20]}[feel]
  const [rocks,extra,seconds]={easy:[1,6,45+19*target],normal:[2,3,30+14*target],hard:[3,0,15+11*target]}[difficulty]
  const funds=2*target+(base?5*ceil(target/4):6)+extra
  const cols=5,rows=3,area=cols*rows
  const kinds=city?['water','home','park']:base?['power','mine','mill']:['tree','home','pond']
  const names={water:'水塔',home:'住宅',park:'公园',power:'风塔',mine:'矿场',mill:'工坊',tree:'花树',pond:'池塘',empty:'空地',rock:'山岩',remove:'拆除'}
  const costs={water:2,home:2,park:1,power:3,mine:2,mill:2,tree:1,pond:1,empty:0,rock:0,remove:0}
  const col=i=>i%cols,row=i=>floor(i/cols)
  const near=Array.from({length:area},(_,i)=>[i-1,i+1,i-cols,i+cols].filter(
    j=>j>=0&&j<area&&abs(col(j)-col(i))+abs(row(j)-row(i))===1))
  function hash(i){
    let x=seed+Math.imul(i+1,0x9e3779b9)
    x=Math.imul(x^(x>>>16),0x7feb352d)
    x=Math.imul(x^(x>>>15),0x846ca68b)
    return (x^(x>>>16))>>>0
  }
  const stone=[0,1,3,4,10,11,13,14].sort((a,b)=>hash(a)-hash(b)).slice(0,rocks)
  function evaluate(tiles){
    const cells=tiles.map((kind,id)=>({id,kind,people:0,active:false,net:-1,water:false,park:false,blossom:false,pool:false}))
    const links=[],networks=[]
    let population=0,output=0,homes=0,streets=0,power=0,ore=0
    const connect=(from,to,type)=>links.push({from,to,type})
    if(base){
      // 仅共享边界的建筑交换电力与矿石。每个独立电网先供矿场，再按落点编号供工坊。
      const built=i=>tiles[i]!=='rock'&&tiles[i]!=='empty'
      for(let id=0;id<area;id++){
        if(!built(id)||cells[id].net>=0)continue
        const ids=[id],net=networks.length
        cells[id].net=net
        for(const i of ids)for(const j of near[i]){
          if(!built(j))continue
          if(i<j)connect(i,j,'grid')
          if(cells[j].net<0){cells[j].net=net;ids.push(j)}
        }
        ids.sort((a,b)=>a-b)
        const of=type=>ids.filter(i=>tiles[i]===type)
        const towers=of('power'),mines=of('mine'),mills=of('mill')
        const supply=towers.length*5,miners=min(supply,mines.length)
        const working=min(mills.length,supply-miners,miners*4)
        for(const i of towers)cells[i].active=true
        for(const i of mines.slice(0,miners)){cells[i].active=true;cells[i].people=1}
        for(const i of mills.slice(0,working)){cells[i].active=true;cells[i].people=2}
        const free=supply-miners-working,stock=miners*4-working
        networks.push({ids,supply,miners,working,free,stock,unpowered:mines.length-miners,waiting:mills.length-working})
        output+=working;power+=free;ore+=stock;population+=miners+2*working
      }
    }else{
      for(const a of cells)if(a.kind==='home'){
        const i=a.id
        for(const j of near[i]){
          const k=tiles[j]
          if(city&&k==='water')a.water=true
          else if(city&&k==='park')a.park=true
          else if(street&&k==='tree'&&row(j)===row(i))a.blossom=true
          else if(street&&k==='pond'&&col(j)===col(i))a.pool=true
          else continue
          connect(j,i,k);cells[j].active=true
        }
        a.people=city?(a.water?1+Number(a.park):0):Number(a.blossom)+Number(a.pool)
        a.active=a.people>0
        if(a.active)homes++
        population+=a.people
      }
      if(street)for(const a of cells)if(a.kind==='home'&&a.active){
        for(const j of near[a.id])if(j>a.id&&cells[j].kind==='home'&&cells[j].active){
          streets++;connect(a.id,j,'street')
        }
      }
    }
    const value=city?population:base?output:homes+streets
    return {cells,links,networks,population,output,power,ore,homes,streets,value,score:min(target,value)}
  }
  let s
  function reset(){
    const tiles=Array.from({length:area},(_,i)=>stone.includes(i)?'rock':'empty')
    s={tiles,town:evaluate(tiles),time:0,remaining:seconds,status:'playing',mode:'map',money:funds,
      cursor:7,x:2,y:1,fromX:2,fromY:1,move:0,held:0,axis:0,press:false,pending:false,
      tool:0,prior:0,serial:0,event:'',message:'',age:9,last:null,placed:0,replaced:0,removed:0,
      builtAt:Array(area).fill(-10),goods:0,progress:0,preview:null}
  }
  reset()
  const occupied=()=>!['empty','rock'].includes(s.tiles[s.cursor])
  const choice=()=>s.tool===3?'remove':kinds[s.tool]
  function project(){
    if(s.mode!=='choose'){s.preview=null;return}
    const i=s.cursor,kind=choice(),old=s.tiles[i],cost=costs[kind]-costs[old]
    const tiles=s.tiles.slice()
    tiles[i]=kind==='remove'?'empty':kind
    const town=evaluate(tiles)
    const affected=town.cells.filter((a,id)=>a.active!==s.town.cells[id].active||a.people!==s.town.cells[id].people).map(a=>a.id)
    s.preview={kind,cost,legal:cost<=s.money,changed:kind!==old,town,affected,
      delta:town.value-s.town.value,people:town.population-s.town.population}
  }
  function note(event,msg=''){
    s.event=event;s.serial++;s.age=0;s.message=msg
  }
  function activate(){
    const i=s.cursor,old=s.tiles[i]
    if(s.mode==='map'){
      if(old==='rock'){note('blocked','山岩不能建造，请换地');return}
      s.mode='choose';s.tool=occupied()?kinds.indexOf(old):s.prior
      note('open');project();return
    }
    const p=s.preview
    if(!p.legal){note('blocked','缺'+(p.cost-s.money)+'份材料，可改建或拆除');return}
    if(!p.changed){s.mode='map';note('cancel','保留原建筑');project();return}
    const id=p.kind==='remove'?'empty':p.kind
    const event=id==='empty'?'remove':occupied()?'replace':'place'
    s.money-=p.cost
    if(event==='place')s.placed++
    if(event==='replace')s.replaced++
    if(event==='remove')s.removed++
    if(s.tool<3)s.prior=s.tool
    s.last={id:i,before:old,after:id,delta:p.delta,people:p.people,cost:p.cost,affected:p.affected.slice()}
    s.tiles[i]=id;s.town=p.town;s.builtAt[i]=s.time
    s.mode='map';s.preview=null
    note(event)
    if(s.town.score>=target)s.status='won'
  }
  function move(dir){
    if(s.mode==='choose'){
      if(dir===-1){
        s.mode='map';note('cancel');project()
      }else{
        const n=occupied()?4:3
        s.tool=(s.tool+(dir===-cols?-1:1)+n)%n
        note('select');project()
      }
      return
    }
    const to=s.cursor+dir
    if(!near[s.cursor].includes(to))return
    s.fromX=s.x;s.fromY=s.y;s.cursor=to;s.move=travel
    s.pending=false;s.message=''
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    s.time+=dt;s.age+=dt
    s.remaining=max(0,seconds-s.time)
    if(s.remaining<1e-8){
      s.remaining=0;s.status='lost';s.pending=false;note('closed');return
    }
    if(base&&s.town.output){
      s.progress+=dt*s.town.output
      const delivered=floor(s.progress+1e-8)
      s.goods+=delivered;s.progress=max(0,s.progress-delivered)
    }
    const dx=Number(!!input.right)-Number(!!input.left)
    const dy=Number(!!input.down)-Number(!!input.up)
    const dir=dy*cols||dx
    if(dir!==s.axis){s.held=0;s.axis=dir}
    if(dir){
      const n=s.held++
      if(n===0||n>=delay&&(n-delay)%repeat===0)move(dir)
    }
    if(s.move>0){
      s.move--
      const t=1-s.move/travel,k=feel==='weight'?t*t*(3-2*t):1-(1-t)**2
      s.x=s.fromX+(col(s.cursor)-s.fromX)*k
      s.y=s.fromY+(row(s.cursor)-s.fromY)*k
    }
    if(input.action&&!s.press)s.pending=true
    s.press=!!input.action
    if(s.pending&&!s.move){s.pending=false;activate()}
  }
  function hint(){
    if(s.status==='won')return '小城建成了'
    if(s.status==='lost')return '工期结束，还差'+(target-s.town.score)
    if(s.message&&s.age<1.3)return s.message
    if(s.mode==='choose'){
      const p=s.preview
      if(!p.legal)return '材料不足，换一座或返回'
      if(!p.changed)return '↑↓改建，选拆除可退材料'
      if(p.kind==='remove')return '拆除退回'+(-p.cost)+'份材料'
      if(p.delta>0)return '确认建'+names[p.kind]+'，'+(base?'开工':city?'入住':'街景')+'+'+p.delta
      if(p.delta<0)return '改建会减'+(-p.delta)+'分，←取消'
      return '确认建'+names[p.kind]+' · '+({water:'邻格供水',home:city?'需紧邻水塔':'需紧邻景观',park:'有水再住1人',
        power:'提供5电',mine:'耗1电产4矿',mill:'需同网1电1矿',tree:'美化左右',pond:'美化上下'})[p.kind]
    }
    if(s.tiles[s.cursor]==='rock')return '山岩不能建，方向键换地'
    if(s.last&&s.age<1.1&&s.last.id===s.cursor){
      if(s.last.people>0)return '新增'+s.last.people+'人，方向键换地'
      if(s.last.people<0)return '迁出'+(-s.last.people)+'人，可再改建'
    }
    if(!s.placed)return '方向键选地，确认挑建筑'
    if(occupied()){
      const cell=s.town.cells[s.cursor]
      if(cell.kind==='home'&&!cell.active)return city?'空房，紧邻水塔才有人住':'空房，左右添花树或上下添池塘'
      if(base&&!cell.active)return s.town.networks[cell.net].free?'缺矿，请紧邻建矿场':'缺电，请紧邻建风塔'
      return '方向键换地，确认可改建'
    }
    if(base)return '建筑相邻联网，连上矿和电'
    return city?'住宅挨水塔，旁加公园':'小屋挨景，相邻再连街'
  }
  function snapshot(){
    const {status,time,remaining,mode,money,cursor,x,y,move,pending,tool,serial,event,placed,replaced,removed,age,goods,progress}=s
    const {score,value,population,output,power,ore,homes,streets,cells,links,networks}=s.town,p=s.preview
    return {status,score,target,hint:hint(),time,remaining,seconds,world,pattern,feel,difficulty,seed,cols,rows,phase:mode,
      mode,money,funds,cursor,x,y,move,pending,travel,delay,repeat,tool,serial,event,age,placed,replaced,removed,
      tiles:s.tiles.slice(),options:[...kinds,...(occupied()?['remove']:[])],costs:{...costs},value,population,
      output,power,ore,homes,streets,goods,progress,cells:cells.map(a=>({...a})),links:links.map(a=>({...a})),
      networks:networks.map(n=>({...n,ids:n.ids.slice()})),last:s.last&&{...s.last,affected:s.last.affected.slice()},
      preview:p&&{kind:p.kind,cost:p.cost,legal:p.legal,changed:p.changed,delta:p.delta,people:p.people,
        score:p.town.score,affected:p.affected.slice(),output:p.town.output,power:p.town.power,ore:p.town.ore}}
  }

  // 棋盘是向远处收窄的三排露台。所有输入用格号，绘制只读取状态。
  let c,horizon
  const blue=world==='alpine',red=world==='dusk',night=world==='neon',mist=world==='ink'
  const navy='#173249',paper='#fff5d6',honey='#ffca45',timber='#734533'
  const rnd=i=>(hash(i+2230)%10000)/10000
  function gradient(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((f,i)=>g.addColorStop(i/(colors.length-1),f))
    return g
  }
  function paint(f,b,w=2){
    if(f){c.fillStyle=f;c.fill()}
    if(b){c.lineWidth=w;c.strokeStyle=b;c.stroke()}
  }
  function rect(f,x,y,w,h,r=0,b,t){
    if(!r&&!b){c.fillStyle=f;c.fillRect(x,y,w,h);return}
    c.beginPath();c.roundRect(x,y,w,h,r);paint(f,b,t)
  }
  function dot(f,x,y,w,h=w,b,t){
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);paint(f,b,t)
  }
  function begin(points){
    c.beginPath();c.moveTo(points[0],points[1])
    for(let j=2;j<points.length;j+=2)c.lineTo(points[j],points[j+1])
  }
  function poly(f,...p){begin(p);c.closePath();paint(f)}
  function line(f,w,...p){begin(p);paint(null,f,w)}
  function curve(f,w,x,y,u,v,a,b){
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,a,b);paint(null,f,w)
  }
  function group(x,y,k,angle,fn){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k);fn();c.restore()
  }
  function text(value,x,y,size,color=navy,width=210){
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=color
    c.font='bold '+size+'px "Microsoft YaHei UI","PingFang SC",system-ui,sans-serif'
    c.fillText(String(value),x,y,width)
  }
  function star(x,y,r,f=paper){
    poly(f,x,y-r,x+r*.23,y-r*.2,x+r*.83,y,x+r*.23,y+r*.2,x,y+r,x-r*.23,y+r*.2,x-r*.83,y,x-r*.23,y-r*.2)
  }
  function cloud(x,y,k){
    group(x,y,k,0,()=>{
      for(const [a,b,r] of [[-51,-9,21],[-20,-13,28],[13,-18,37],[56,-9,19]])dot('#fff9df',a,b,r,r*.75)
      rect('#fff9df',-74,-9,165,13,7)
    })
  }
  function pine(x,y,k,snow){
    group(x,y,k,0,()=>{
      rect(timber,-3,-30,7,30)
      for(let i=0;i<3;i++){
        const w=23-4*i,v=-10-16*i
        poly(i===0?'#18584b':i===1?'#268561':'#57a553',-w,v,0,v-35,w,v)
        if(snow)poly('#f3ffff',-w*.81,v-6,0,v-35,w*.83,v-5,4,v-12,-4,v-8,-6,v-15)
      }
    })
  }
  function terrain(){
    const sky=blue?['#368ed0','#9be1ee','#fef8da']:red?['#d95040','#fc9b52','#ffe499']:
      night?['#201750','#6643aa','#e87cb5']:['#83a9a3','#d7e2ca','#fff1ca']
    rect(gradient(0,173,...sky),0,0,960,540)
    const sun=night?494:red?627:blue?427:257
    for(let j=3;j>0;j--)dot(night?'#fec5ff2a':'#fff5b530',sun,68,39+j*19)
    dot(night?'#f398be':mist?'#ff9167':'#fff5c3',sun,68,42)
    if(!night){
      c.save();c.globalAlpha=.68;cloud(125,58,.8);cloud(386,71,.53);cloud(724,58,1.04);c.restore()
    }
    if(blue){
      for(let i=0;i<10;i++){
        const x=i*117-26,y=34+58*rnd(i)
        poly('#5883b2',x-126,197,x,y,x+116,197)
        poly('#88b4ce',x,y,x+116,197,x+15,197)
        poly('#f3fbff',x-69,y+(197-y)*.55,x,y,x+58,y+(197-y)*.5,x+18,y+39,x+10,y+57,x-6,y+38,x-18,y+59,x-33,y+46)
      }
      for(let i=0;i<39;i++)pine(i*26,174,.41+.61*rnd(i+28),true)
    }else if(red){
      for(let i=0;i<7;i++){
        const x=i*178-60,y=60+48*rnd(i+68)
        poly('#ca6f48',x-118,200,x-49,y+55,x-39,y,x+59,y,x+80,y+68,x+125,200)
        poly('#ef9348',x-118,200,x-49,y+55,x-39,y,x+22,y,x-16,200)
        line('#ffcb65',5,x-42,y,x+60,y)
        line('#ffa867',4,x-39,y+17,x+18,y+17)
      }
      for(let i=0;i<6;i++)dot(i%2?'#fac456':'#f59643',i*186,209,201,117*rnd(77+i))
    }else if(night){
      for(let i=0;i<4;i++)rect('#b565bc',sun-42,74+9*i,84,3+i)
      for(let i=0;i<65;i++)star(rnd(i+222)*960,rnd(i+310)*104,1.5+1.7*rnd(i+18))
      for(let j=0;j<2;j++)for(let i=0;i<23;i++){
        const x=47*i-16*j,w=34+20*rnd(i+376),y=31+51*j+75*rnd(i+100*j)
        const neon=i%3?'#9f95ff':'#75ffeb'
        rect(j?'#222855':'#453678',x,y,w,213)
        line(neon,2,x,y,x+w,y,x+w,y+47)
        if(i%5===0)line('#ec89ce',3,x+20,y,x+20,y-23)
        for(let k=0;k<9;k++)if(rnd(j*32+k+i*9)>.35)rect(neon,x+6,y+8+k*11,w*.62,3)
      }
    }else{
      for(let j=0;j<3;j++)for(let i=0;i<11;i++){
        const x=96*i-j*22,y=23+24*j+46*rnd(i+j*24)
        c.beginPath();c.moveTo(x-70,185)
        c.bezierCurveTo(x-13,117,x-56,y+13,x,y)
        c.bezierCurveTo(x+41,y+1,x+10,121,x+106,185)
        paint(gradient(y,99,['#638484','#426d6e','#26545b'][j],'#dfe6d0'))
      }
      const x=581
      line('#123748',4,x,21,x,63)
      for(let i=0;i<3;i++){
        const y=46+i*24,w=i*6+24
        rect('#123748',x-w*.6,y,w*1.2,29)
        poly('#123748',x-w,y-4,x-11,y-5,x,y-15,x+11,y-5,x+w,y-4,x+w-5,y+3,x-w+4,y+3)
        rect('#ffd685',x-4,y+7,8,10)
      }
      for(let i=0;i<4;i++){
        const x=172+i*42,y=45+9*sin(i*2)
        curve('#243d4a',2,x-14,y-5,x-3,y-7,x,y+3)
        curve('#243d4a',2,x,y+3,x+6,y-6,x+14,y-4)
      }
    }
    const sea=night?['#4465a6','#243973','#172c50']:red?['#5ad5be','#239d9d','#116a7f']:['#84d5ca','#52adc0','#277396']
    rect(gradient(148,390,...sea),0,148,960,392)
    for(let j=0;j<110;j++)rect(night?'#8ab9ff40':'#fff9cf52',rnd(j+1220)*960,154+rnd(j+1412)*401,11+42*rnd(j+900),2.4,2)
    for(const [x,y,k] of [[15,210,.7],[666,280,.56],[22,330,.52],[691,181,.42]]){
      dot('#12395674',x,y+9,41*k,10*k)
      dot(blue?'#c5e4f5':night?'#5777a1':'#d4b584',x,y,32*k,14*k)
      pine(x,y-6,k,blue)
    }
  }
  function point(x,y){
    const size=108+7*y
    return [338+(x-2)*size,189+104*y+3*y*y]
  }
  const center=i=>point(col(i),row(i))
  function corners(x,y,pad=0){
    const list=[]
    for(const [dx,dy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const [a,b]=point(x+dx*.5,y+dy*.5)
      list.push(a-dx*pad,b-dy*pad)
    }
    return list
  }
  function landscape(){
    if(!horizon&&typeof OffscreenCanvas==='function'){
      const off=new OffscreenCanvas(960,540),g=off.getContext('2d')
      if(g){
        const old=c;c=g;c.lineCap='round';c.lineJoin='round'
        try{terrain();horizon=off}finally{c=old}
      }
    }
    if(horizon)c.drawImage(horizon,0,0)
    else terrain()
    for(let i=0;i<26;i++){
      const y=154+353*rnd(411+i),x=(rnd(664+i)*950+7*s.time)%970
      star(x,y,3+2*sin(s.time*1.8+i))
    }
    const border=night?'#365d83':blue?'#71a6ba':red?'#b77a51':'#6f9561'
    const [x1,y1]=point(-.5,-.5),[x2,y2]=point(4.5,2.5),x3=676-x2
    poly('#122f4899',x1-6,y1+16,676-x1+8,y1+16,x2+15,y2+35,x3-14,y2+35)
    poly(border,x3-6,y2,x2+6,y2,x2+3,y2+26,x3-2,y2+26)
    for(let k=0;k<18;k++)rect('#3d404756',x3+10+k*34,y2+5,18,10+6*rnd(963+k),3)
    const soil=night?'#2f5071':red?'#c58a51':blue?'#b2d3da':'#a3b068'
    poly(soil,x1-4,y1-5,676-x1+4,y1-5,x2+7,y2+4,x3-7,y2+4)
    const plots=blue?['#e4fafa','#cfeced']:mist?['#acd577','#c4e18f']:red?['#ffd479','#f6c374']:['#5586a4','#497a99']
    for(let i=0;i<area;i++){
      const [x,y]=center(i),p=corners(col(i),row(i),4)
      begin(p);c.closePath();paint(plots[i%2],night?'#7cc8cd':'#ffffddaa',2)
      for(let j=0;j<6;j++){
        const k=i*6+j,a=x-38+76*rnd(502+k),b=y-30+69*rnd(190+k)
        if(j%2===0)line(night?'#9ed9ff62':'#9a994f51',2,a-3,b-3,a,b,a+4,b-4)
        else dot(night?'#adfff5ae':'#fffbe88f',a,b,2.4)
      }
      if(s.tiles[i]==='empty'){
        line('#0f374f40',3,x-7,y,x+7,y)
        line('#0f374f40',3,x,y-7,x,y+7)
      }
    }
  }

  function structure(kind,on,x,y,k){
    group(x,y,k,0,()=>{
      const t=s.time,lit=on?'#ffe45e':'#446784'
      const wall=night?'#6c85ce':red?'#fff3c2':'#fff1cc',eave=mist?'#205568':night?'#4b429b':'#b0462f'
      const roof=mist?'#478d90':night?'#ac74ed':blue?'#ef6450':'#f47336'
      const plank=(...p)=>{line('#654033',9,...p);line('#c88345',4,...p)}
      const smoke=(x,y)=>{
        for(let j=0;j<3&&on;j++){
          const a=(t*.55+j/3)%1
          c.save();c.globalAlpha*=1-a
          dot('#fffbea',x+11*a,y-26*a,4+5*a);c.restore()
        }
      }
      dot('#19384b4a',3,0,42,13)
      if(kind==='rock'){
        pine(24,-5,.71,blue)
        poly('#536477',-42,-1,-23,-44,-4,-56,21,-37,32,-2,4,8)
        poly('#8796a5',-42,-1,-23,-44,-3,-49,-11,-12,3,7)
        poly(blue?'#fafdf2':'#bdc8c8',-31,-27,-22,-48,-4,-57,15,-45,-4,-34,-12,-29,-16,-34)
        poly('#76889a',1,4,13,-18,31,-20,43,3,16,10)
        poly('#d4dcd0',6,-5,13,-18,31,-20,35,-14,20,-11)
        return
      }
      if(kind==='home'){
        rect(wall,-33,-43,67,44,3,navy,3)
        rect(night?'#44538d':'#de985d',10,-42,23,42)
        rect('#844639',-23,-24,18,25,6,navy,2)
        rect(lit,-19,-19,10,9,2)
        rect(lit,15,-28,13,16,2,navy,3)
        rect(timber,13,-10,17,3)
        if(night){
          rect('#543886',-36,-66,73,25,5,navy,3)
          line('#6fffff',5,-36,-45,37,-45)
          for(let j=-25;j<30;j+=16)rect(on?'#ff98c6':navy,j,-60,10,9,2)
          line('#74e4fb',4,18,-67,18,-80)
          dot('#ffbeea',18,-80,4)
        }else if(red){
          rect('#f3b460',-37,-48,75,10,3,timber,3)
          c.beginPath();c.arc(-5,-48,25,PI,tau);paint('#21a199',navy,3)
          curve('#7aeee0',4,-22,-55,-18,-65,-9,-65)
          dot(honey,-5,-76,5)
          rect('#faf3d7',18,-66,12,18,3,timber)
        }else{
          rect('#ab5637',18,-68,11,34,1,timber)
          smoke(23,-69)
          poly(eave,-43,-35,-18,-72,15,-72,43,-35,40,-30,-42,-30)
          poly(roof,-42,-37,-18,-73,17,-73,42,-37)
          for(let j=-9;j<17;j+=9)line(eave,2,j,-69,j+23,-38)
          poly(wall,-38,-34,-17,-64,5,-34)
          line(eave,5,-42,-33,-18,-70,9,-35)
          if(mist){
            line(eave,5,-49,-43,-41,-35,-18,-72,16,-72,43,-36,49,-43)
            dot('#ec5c4a',34,-24,5,9)
          }else line('#fffef2',7,-42,-35,-18,-71,17,-71,41,-37,9,-37,-18,-71)
          dot(lit,-17,-42,5,5,navy,3)
        }
        rect('#6a9249',-39,-10,10,12,4)
        dot('#97c83b',-35,-11,8)
        line('#c68750',4,-30,2,33,2)
      }else if(kind==='water'){
        plank(-29,0,-17,-49);plank(29,0,17,-49)
        plank(-21,-4,21,-32);plank(21,-4,-21,-32)
        rect('#1d79a1',-30,-63,60,35,5,navy,3)
        dot('#135775',0,-30,31,6)
        rect('#31b6db',-26,-58,39,28,4)
        rect('#89edff',-22,-58,5,25,3)
        poly('#f05e34',-37,-61,0,-85,37,-61)
        poly('#ff9e45',-37,-61,0,-85,8,-61)
        line(navy,4,-36,-61,36,-61)
        dot(honey,0,-84,4)
        poly('#f4ffff',-8,-43,0,-57,8,-43)
        dot('#f4ffff',0,-43,8)
        line('#4aacd2',4,30,-44,36,-44,36,-18)
        if(on)dot('#3fd3ff',36,-14+15*(t*1.6%1),3,5)
      }else if(kind==='tree'||kind==='park'){
        if(kind==='park'){
          pine(-20,0,.99,blue);pine(9,-13,.73,blue)
          line(timber,5,0,2,0,-21);line(timber,5,30,2,30,-21)
          rect('#f47c34',-5,-24,41,10,2,timber)
          rect('#ffb237',-7,-11,46,7,2,timber)
        }else{
          plank(0,0,-4,-47);plank(-3,-11,23,-42);plank(-1,-17,-26,-36)
          for(const [a,b,r] of [[-20,-44,21],[20,-40,19],[0,-61,23],[4,-39,17]]){
            dot('#c83c68',a,b+4,r)
            dot('#ff81a3',a,b-2,r)
            dot('#ffbdd0',a-6,b-9,r*.53)
            star(a+6,b-2,7)
          }
          for(let i=0;i<3;i++){
            const d=(t*.4+i*.32)%1
            dot('#fff0f5',22+i*5-12*sin(d*7),-41+47*d,4,3)
          }
        }
        for(let i=0;i<4;i++)dot(i%2?'#89c046':'#579d4b',-32+i*8,0,7)
      }else if(kind==='pond'){
        dot('#866041',0,-7,45,28)
        dot('#efe3ae',0,-10,46,27)
        dot('#239dae',0,-10,41,22)
        dot('#4bdbdb',0,-9,35,18)
        dot('#1e9365',-18,-15,11,6);dot('#a9ce47',15,-3,13,6)
        dot('#ff749a',15,-8,7,5)
        line('#fff7f2',3,-16,-2,-8,-2)
        curve('#9d4238',6,-38,-21,-9,-45,28,-30)
        for(let j=0;j<4;j++)line('#a14136',4,-38+22*j,-23-9*sin(j*.9),-38+22*j,-33-9*sin(j*.9))
        curve('#ef6144',5,-38,-33,-9,-57,28,-42)
      }else if(kind==='power'){
        poly('#3c6177',-13,1,-6,-55,6,-55,14,1)
        poly('#f7f7e4',-10,0,-6,-55,1,-55,4,0)
        line(navy,4,-16,0,16,0)
        group(0,-51,1,t*1.8,()=>{
          for(let j=0;j<3;j++){
            c.rotate(tau/3)
            poly(navy,-6,0,-8,-26,0,-46,5,-46,6,-2)
            poly('#ecf9ff',-3,0,-5,-26,2,-43,3,0)
            poly('#fc7837',-5,-29,2,-43,3,-29)
          }
        })
        dot('#ea8a33',0,-51,10,10,navy,3);dot('#ffd86b',0,-51,5)
      }else if(kind==='mine'){
        poly('#49536a',-44,1,-32,-46,-16,-64,8,-58,25,-32,42,0)
        poly('#8a8b9a',-44,1,-32,-46,-16,-64,-4,-48,-16,-6)
        poly('#c4b09d',-31,-45,-16,-64,8,-58,-4,-47)
        rect(navy,-26,-36,45,37,5)
        plank(-26,0,-21,-39,19,-39,24,0)
        line('#ffc765',5,-31,-38,27,-38)
        dot(lit,-5,-27,6)
        for(let j=0;j<3;j++)poly(j===1?'#f89a2c':'#fff16a',6+j*10,0,3+j*10,-14-j*4,12+j*10,-20-j*5,16+j*10,-8)
        rect('#88473a',1,-8,34,12,2,navy)
        dot(navy,7,4,4);dot(navy,29,4,4)
      }else if(kind==='mill'){
        rect('#b44e3e',15,-70,14,41,3,navy,3)
        rect(paper,15,-63,14,9);smoke(22,-70)
        rect('#d68038',-33,-38,67,39,4,navy,3)
        poly('#e95935',-38,-38,-16,-58,-16,-42,8,-58,8,-42,18,-50,39,-38)
        line(navy,4,-36,-37,-16,-56,-16,-41,8,-56,8,-41,17,-49,38,-37,-36,-37)
        for(let j=0;j<2;j++)rect(lit,8+j*11,-29,9,15,2,navy)
        group(-15,-19,1,on?t*1.7:0,()=>{
          for(let i=0;i<8;i++){c.rotate(PI/4);rect(navy,-4,-19,8,14)}
          dot(lit,0,0,14,14,navy,4);dot(navy,0,0,6)
        })
      }
    })
  }
  function buildings(){
    const t=s.time,p=s.preview,town=p?.town||s.town,focus=town.cells[s.cursor]
    const route={water:'#2eadef',park:'#8ee637',street:'#ffd144',tree:'#fd73a5',pond:'#1bdecd',grid:honey}
    if(!s.move&&focus.kind!=='rock'){
      for(const j of near[s.cursor]){
        const kind=focus.kind
        if(kind==='empty'||kind==='tree'&&row(j)!==row(s.cursor)||kind==='pond'&&col(j)!==col(s.cursor))continue
        if(town.cells[j].kind!=='empty')continue
        begin(corners(col(j),row(j),9));c.closePath();paint('#fefab540','#fff7bf',4)
      }
    }
    const warn=focus.kind==='rock'||(p&&!p.legal)||p?.kind==='remove',gold=warn?'#ff715c':honey
    const frame=corners(s.x,s.y,4)
    begin(frame);c.closePath();paint(warn?'#ff817a66':'#ffde7877',navy,11)
    paint(null,gold,7.5+sin(t*5))
    if(focus.kind==='empty'&&!p){
      const [x,y]=point(s.x,s.y)
      const j=y-4+sin(t*4)*3
      dot('#66431755',x,y+17,24,9)
      dot(honey,x,j,27,27,navy,4)
      line(navy,7,x-11,j,x+11,j);line(navy,7,x,j-11,x,j+11)
    }
    for(const {from,to,type} of town.links){
      const [x,y]=center(from),[a,b]=center(to),net=town.cells[from].net
      const working=base?town.networks[net].supply>0:town.cells[to].active
      line(navy,17,x,y+16,a,b+16)
      line(working?route[type]:'#858397',10,x,y+16,a,b+16)
      if(working){
        const f=.5+.29*sin(3.6*t+from)
        dot('#ffffe1',x+f*(a-x),y+16+f*(b-y),5)
      }
    }
    for(const v of town.cells){
      const i=v.id,[x,y]=center(i),elapsed=t-s.builtAt[i]
      const ghost=p&&p.changed&&s.cursor===i
      const k=.89+.06*row(i)
      if(ghost&&p.kind==='remove'){
        c.save();c.globalAlpha=.35;structure(s.tiles[i],false,x,y+22,k);c.restore()
        line(navy,12,x-18,y-18,x+18,y+18);line(navy,12,x+18,y-18,x-18,y+18)
        line('#ff876b',8,x-18,y-18,x+18,y+18);line('#ff876b',8,x+18,y-18,x-18,y+18)
      }
      if(v.kind==='empty')continue
      if(v.active)dot('#fff88e73',x,y+13,46,27)
      const bounce=elapsed<.44?sin(elapsed*19)*.25*(1-elapsed/.44):0
      c.save()
      if(ghost)c.globalAlpha=p.legal?.82:.5
      if(!v.active&&(v.kind==='home'||v.net!==-1))c.globalAlpha*=.72
      structure(v.kind,v.active,x,y+22+(ghost?3*sin(t*5)-6:0),k*(1+bounce))
      c.restore()
      if(v.people){
        for(let j=0;j<v.people;j++){
          const a=x+22+j*14,b=y+32+2*sin(t*6+i+j)
          dot('#253c5377',a,y+34,9,4)
          dot(j?'#db5d43':'#44c8de',a,b-5,6,7,navy,2)
          dot('#ffd391',a,b-15,7,7,navy,2)
          line(navy,4,a-6,b-19,a+5,b-20)
        }
      }else if(v.net>=0&&!v.active||v.kind==='home'){
        dot(navy,x+27,y+14,16,16,'#fff2ca',2)
        text('!',x+27,y+14,28,'#ffbf58')
      }
      if(elapsed<.65||p?.affected.includes(i)){
        const q=elapsed<.65?1-elapsed/.65:1
        for(let j=0;j<4;j++){
          const theta=j*1.6+.3+q*.72
          star(x+44*sin(theta),y-10+41*cos(theta),q*(7+3*sin(t*9+j)))
        }
      }
    }
    const [a,b]=point(s.x,s.y)
    if(focus.kind!=='empty'||p){
      const y=b-49+sin(t*5)*3
      poly(navy,a-22,y-11,a+22,y-11,a,y+10)
      poly(gold,a-15,y-8,a+15,y-8,a,y+5)
    }
  }
  function palette(){
    const p=s.preview,unit=city?'入住':base?'开工':'街景'
    const n=occupied()?4:3,selected=s.tiles[s.cursor]
    const board='#122e43',cream='#fff7dc',cool='#99f4dd',salmon='#ff9676'
    rect('#10263b88',689,98,263,437,24)
    rect(board,683,91,263,437,24,'#ffeecc',4)
    const left=ceil(s.remaining)
    dot(cream,717,125,17)
    line(navy,4,717,115,717,125,724,129)
    text(left,769,126,35,left<=12?salmon:cream)
    for(let j=0;j<3;j++)rect('#ffae57',828+j%2*21-(j===2?0:10),126-floor(j/2)*15,20,13,2)
    text(s.money,899,126,36,honey)
    const delta=p?.legal&&p.changed?p.delta:0
    const change=delta>0?'+'+delta:delta?String(delta):''
    const total=base?s.town.output:city?s.town.population:s.town.value
    rect('#23485b',696,155,237,53,14)
    text(unit+' '+total,delta?773:815,182,34,cream)
    if(delta)text(change,888,182,35,delta>0?cool:salmon)
    const h=n===4?61:81
    for(let i=0;i<n;i++){
      const y=212+h*(i+.5),kind=kinds[i]||'remove'
      const active=p&&s.tool===i
      const refund=occupied()&&kind==='remove'
      const value=refund?'+'+costs[selected]:costs[kind]
      const short=costs[kind]-costs[selected]>s.money
      const shade=active?navy:short?salmon:cream
      rect(active?(short||refund?'#fd9c7c':honey):'#1b3b50',696,y-h*.5+3,237,h-6,13)
      if(refund){
        line(shade,6,718,y-11,740,y+11);line(shade,6,718,y+11,740,y-11)
      }else structure(kind,true,732,y+(n===4?18:24),n===4?.52:.68)
      text(names[kind],813,y+1,35,shade)
      text(value,894,y+1,33,active?navy:short?salmon:refund?cool:honey,61)
    }
    const note=p?'↑↓选  ←取消':selected==='rock'?'山岩禁建':occupied()?'确认改建':'确认选址'
    text(note,815,490,33,p?honey:cream,231)
    const under=base?s.town.networks[s.town.cells[s.cursor].net]:null
    let guide
    if(city)guide='住宅挨水塔住 1 人，挨公园再加 1'
    else if(street)guide='屋旁左右种花，上下造池，连屋加分'
    else if(under&&!p)guide='本网余电 '+under.free+'   余矿 '+under.stock+'   总产 '+s.goods
    else guide='相邻联网，风塔供电，矿场供矿，开工得分'
    if(base&&p&&p.kind!=='remove')guide='风塔供 5 电，矿用 1 电，工坊耗 1 电 1 矿'
    if(p&&p.kind==='remove')guide='拆除退 '+(-p.cost)+' 份材料，确认拆除或按左返回'
    if(p&&!p.legal)guide='还缺 '+(p.cost-s.money)+' 份材料，拆除旧建筑可回收'
    if(s.status==='won')guide='小城建成，共有 '+s.town.population+' 位居民'
    if(s.status==='lost')guide='工期结束，距目标还差 '+(target-s.town.score)
    rect(board,21,474,640,55,18,cream,3)
    text(guide,341,502,33,cream,612)
  }
  function draw(ctx){
    c=ctx
    c.save()
    try{
      c.beginPath();c.rect(0,0,960,540);c.clip()
      c.lineCap='round';c.lineJoin='round'
      landscape();buildings();palette()
    }finally{c.restore();c=null}
  }
  return {step,draw,snapshot,reset}
},
workshop:function createScene(config) {
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  if(engine!=='workshop'||!['alpine','dusk','ink','neon'].includes(world)||
    !['weight','flow','snap'].includes(feel)||!['pulse','switch','sweep'].includes(pattern)||
    !['normal','easy','hard'].includes(difficulty)||![3,5,7].includes(target)||
    !Number.isInteger(seed)||seed<1||seed>9999) throw new TypeError('工坊配置有误')
  const {min,max,sin,cos,PI,floor,ceil}=Math, tau=2*PI
  const orchard=pattern==='pulse',shop=pattern==='switch',base=pattern==='sweep'
  const names=orchard?['采果','榨汁','交单','精酿']:shop?['进货','烤糕','出售','添炉']:['伐木','锯板','发货','建仓']
  const rawName=shop?'面粉':base?'木料':'苹果',goodName=shop?'蛋糕':base?'木板':'果汁'
  const [travel,repeatDelay,repeatGap]={flow:[11,23,15],snap:[5,15,9],weight:[18,32,24]}[feel]
  const seconds={easy:35+20*target,normal:24+13*target,hard:8+8*target}[difficulty]
  const initial=5, price=base?5:6, maxLevel=base?2:1, recipe=shop?1:2
  const pads=[130,362,598,830]
  function roll(i) {
    let n=seed+Math.imul(0x9e3779b9,i+1)
    n=Math.imul(n^(n>>>16),0x7feb352d)
    n=Math.imul(n^(n>>>15),0x846ca68b)
    return (n^(n>>>16))>>>0
  }
  let s
  function reset(){
    s={status:'playing',score:0,time:0,remaining:seconds,coins:initial,raw:0,goods:0,level:0,
      premium:false,spent:0,invested:0,bonus:0,revenue:0,picked:0,produced:0,shipped:0,
      batches:0,rejected:0,penalty:0,regrow:0,
      selected:0,x:pads[0],from:pads[0],move:0,dir:0,held:0,press:false,pending:false,
      event:'',serial:0,age:10,at:0,amount:0,error:''}
  }
  reset()
  const levelMax=()=>s.level===maxLevel
  const rawLimit=()=>base?4+2*s.level:6
  const goodLimit=()=>base?2+s.level:4
  const gated=()=>base&&s.level<2&&s.score>=2+2*s.level
  const restock=()=>shop?3+roll(70+s.batches)%3:0
  const crop=()=>orchard?(s.batches===0?2+roll(51)%2:1+roll(51+s.batches)%3):base?2+s.level:2
  const batch=()=>s.level===maxLevel?2:1
  const upgradeName=()=>base&&s.level>=1?'建厂':names[3]
  function order(){
    const ticket=s.score+s.rejected
    const budget=shop?(((ticket+roll(17))%2)?7:4):null
    const units=s.premium&&!shop?2:1
    const low=shop?4:4+roll(30+ticket)%2
    const high=shop?7:low*2+1+roll(90+ticket)%2
    const listed=s.premium?high:low,extra=2*s.level*units
    return {units,listed,budget,low,high,extra,reward:listed+extra,
      accepted:!shop||listed<=budget,blocked:gated(),premium:s.premium}
  }
  function blocked(i){
    if(i===0){
      if(s.raw>=rawLimit())return '原料已满，去加工'
      if(shop&&rawLimit()-s.raw<crop())return '进货要两格，先烤糕'
      if(s.coins<restock())return '钱不够，先卖现货'
      if(s.regrow>0)return '果树再生中，稍等一下'
    }else if(i===1){
      if(s.goods===goodLimit())return '成品已满，先交单'
      if(s.raw<recipe)return '还缺'+(recipe-s.raw)+'份'+rawName+'，去'+names[0]
    }else if(i===2){
      if(gated())return '先到右边'+upgradeName()+'再发货'
      if(s.goods<order().units)return '还缺'+(order().units-s.goods)+'份'+goodName+'，去'+names[1]
    }else{
      if(levelMax())return s.bonus<s.invested?'已升满，还差'+(s.invested-s.bonus)+'币回本':'已满级且已回本'
      if(s.coins<price)return '还缺'+(price-s.coins)+'币，先交单'
      if(base&&s.raw<2)return '扩建还缺'+(2-s.raw)+'木，先伐木'
      if(shop&&!s.raw&&!s.goods&&s.coins-price<restock())return '留够进货钱，先进货'
    }
    return ''
  }
  function recommend(){
    if(gated())return s.raw>=2?3:0
    if(s.goods>=order().units)return 2
    return s.raw>=recipe?1:0
  }
  function hint(){
    if(s.status==='won')return '订单完成，结余'+s.coins+'币'
    if(s.status==='lost')return '收市了，还差'+(target-s.score)+'单'
    if(s.error&&s.age<1.45)return s.error
    if(s.pending)return '到位后'+(s.selected===3?upgradeName():names[s.selected])
    if(s.age<1.28&&s.at===s.selected){
      if(s.event==='expanded')return (base?'产能提升':'一次最多两份')+'，每件多赚'+(2*s.level)+'币'
      if(s.event==='sold'&&!s.premium&&!s.invested)return '到账'+s.amount+'币，'+(s.coins>=price?'可去'+upgradeName():'接着备货')
      if(s.event==='sold'&&!s.premium&&s.invested){
        const gap=s.invested-s.bonus
        return '到账'+s.amount+'币，'+(gap>0?'升级还差'+gap+'币回本':'升级已回本')
      }
    }
    if(gated())return s.raw<2?'先伐木，再'+upgradeName()+'解锁订单':'耗2木、5币'+upgradeName()+'解锁订单'
    const o=order()
    if(s.selected===3)return levelMax()?(s.bonus<s.invested?'每件多赚'+(2*s.level)+'，还差'+(s.invested-s.bonus)+'币回本':'已回本，多赚'+(s.bonus-s.invested)+'币'):
      (base?'耗2木，':'一次最多两份，')+'每件多赚2币'
    if(s.selected===2){
      if(shop)return '上限'+o.budget+'，↑报7 ↓报4'+(s.level?'，另奖2币':'')
      return (s.premium?'↓接小单':'↑接大单')+'，交'+o.units+'份得'+o.reward+'币'
    }
    if(shop&&s.selected===0&&!s.raw&&!s.goods&&s.serial)return '进2袋面粉，花'+restock()+'币'
    if(s.selected===1&&s.raw>=recipe)return recipe+'份'+rawName+'做1份'+goodName
    if(!s.serial&&s.selected===0)return shop?'确认进2袋，左右换工位':'确认'+names[0]+'，左右换工位'
    if(recommend()===2)return '货已备好，去'+names[2]+(shop?'，留意预算':s.premium?'，↓接小单':'，↑接大单')
    if(recommend()===1)return '原料够了，去'+names[1]
    if(s.regrow>0)return '果树再生，等'+ceil(s.regrow)+'秒可采'
    return '去'+names[0]+'，凑齐'+recipe+'份再加工'
  }
  function mark(event,n=0,error=''){
    s.event=event;s.at=s.selected;s.age=0;s.amount=n;s.serial++;s.error=error
  }
  function execute(){
    const i=s.selected,reason=blocked(i)
    if(reason){mark('blocked',0,reason);return}
    if(i===0){
      const n=min(crop(),rawLimit()-s.raw),cost=restock()
      s.coins-=cost;s.spent+=cost;s.batches++;s.picked+=n;s.raw+=n
      if(orchard)s.regrow=1.95
      mark(shop?'bought':'collected',n)
    }else if(i===1){
      const n=min(batch(),floor(s.raw/recipe),goodLimit()-s.goods)
      s.raw-=recipe*n;s.goods+=n;s.produced+=n;mark('made',n)
    }else if(i===2){
      const o=order()
      if(!o.accepted){
        s.premium=false;s.rejected++;s.penalty+=4;s.remaining=max(0,s.remaining-4)
        mark('rejected',0,'报价太高，换客扣4秒')
        if(!s.remaining)s.status='lost'
        return
      }
      s.goods-=o.units;s.shipped+=o.units;s.score++
      s.revenue+=o.reward;s.bonus+=o.extra;s.coins+=o.reward;s.premium=false
      mark('sold',o.reward)
      if(s.score===target)s.status='won'
    }else{
      s.coins-=price;s.invested+=price;s.level++
      if(base)s.raw-=2
      mark('expanded',price)
    }
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    s.time+=dt;s.age+=dt
    s.remaining=max(0,seconds-s.time-s.penalty)
    if(s.remaining<1e-8){
      s.status='lost';s.pending=false;s.remaining=0;mark('closed');return
    }
    s.regrow=max(0,s.regrow-dt)
    if(s.regrow<1e-8)s.regrow=0
    const dir=Number(!!input.right)-Number(!!input.left)
    if(dir!==s.dir){s.held=0;s.dir=dir}
    if(dir){
      const n=s.held++
      if(!n||(n>=repeatDelay&&(n-repeatDelay)%repeatGap===0)){
        s.selected=(s.selected+dir+4)%4
        s.pending=false;s.from=s.x;s.move=travel;s.error=''
      }
    }
    if(!!input.up!==!!input.down&&s.premium!==!!input.up){
      s.premium=!!input.up;s.error=''
    }
    if(s.move>0){
      s.move--
      const u=1-s.move/travel
      const t=feel==='weight'?u*u*(3-2*u):1-(1-u)**2
      s.x=s.from+(pads[s.selected]-s.from)*t
    }
    if(input.action&&!s.press)s.pending=true
    s.press=!!input.action
    if(!s.move&&s.pending){s.pending=false;execute()}
  }
  function snapshot(){
    const {status,score,time,remaining,coins,raw,goods,level,spent,invested,bonus,revenue,picked,
      produced,shipped,batches,rejected,penalty,regrow,selected,x,move,pending,event,serial,amount,age}=s
    return {status,score,target,hint:hint(),pattern,world,feel,difficulty,seed,time,remaining,seconds,
      selected,x,move,pending,travel,repeatDelay,repeatGap,event,serial,amount,age,error:s.error,
      station:selected===3?upgradeName():names[selected],recommended:recommend(),order:order(),raw,rawName,goods,goodName,
      rawLimit:rawLimit(),goodLimit:goodLimit(),recipe,batch:batch(),crop:crop(),regrow,restock:restock(),
      level,maxLevel,upgrade:{name:upgradeName(),price,wood:base?2:0,available:!blocked(3),
        invested,bonus,balance:bonus-invested,paidBack:invested>0&&bonus>=invested},
      coins,revenue,spent,profit:coins-initial,picked,batches,produced,shipped,rejected,penalty,
      available:[0,1,2,3].map(i=>!blocked(i))}
  }

  // 背景、建筑和道具都是几何绘制。装饰采用独立序号，绘制次数不影响订单。
  let c,backdrop
  const ice=world==='alpine',night=world==='neon',mist=world==='ink',desert=world==='dusk'
  const ink='#233742',cream='#fff4cf',wood='#78412f',pine='#155455',gold='#ffba27'
  const decor=i=>(roll(i+5300)%10000)/10000
  function paint(fill,stroke,w=3){
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
  }
  function group(x,y,k,rot,fn){
    c.save();c.translate(x,y);c.scale(k,k);c.rotate(rot);fn();c.restore()
  }
  function grad(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    return g
  }
  function box(f,x,y,w,h,r=0,edge,b){
    if(!r&&!edge){c.fillStyle=f;c.fillRect(x,y,w,h);return}
    c.beginPath();c.roundRect(x,y,w,h,r);paint(f,edge,b)
  }
  function circle(f,x,y,r,t=r,edge,w){
    c.beginPath();c.ellipse(x,y,r,t,0,0,tau);paint(f,edge,w)
  }
  function poly(f,...pts){
    c.beginPath();c.moveTo(pts[0],pts[1])
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
    c.closePath();paint(f)
  }
  function line(f,w,...pts){
    c.beginPath();c.moveTo(pts[0],pts[1])
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
    paint(null,f,w)
  }
  function curve(f,w,x,y,u,v,a,b){
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,a,b);paint(null,f,w)
  }
  function label(value,x,y,size=34,color=ink,width=216){
    c.font='900 '+size+'px "Microsoft YaHei UI","PingFang SC",system-ui,sans-serif'
    c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
    c.fillText(String(value),x,y,width)
  }
  function star(x,y,r,f=cream){
    poly(f,x,y-r,x+r*.23,y-r*.23,x+r*.78,y,x+r*.23,y+r*.23,x,y+r,x-r*.23,y+r*.23,x-r*.78,y,x-r*.23,y-r*.23)
  }
  function conifer(x,y,k,f,snow=false){
    group(x,y,k,0,()=>{
      box(f,-4,-50,8,50)
      for(let i=0;i<3;i++){
        const w=32-i*5,h=-14-24*i
        poly(f,-w,h,-w*.25,h-28,0,h-47,w*.64,h-14,w,h)
        if(snow)poly('#fffdf3',-w*.94,h-5,0,h-49,w*.85,h-6,6,h-16,-3,h-11,-9,h-15)
      }
    })
  }
  function cloud(x,y,k){
    group(x,y,k,0,()=>{
      for(const [a,b,r] of [[-53,-12,18],[-24,-18,28],[8,-25,38],[42,-11,22],[63,-5,12]])
        circle('#fffbea',a,b,r,r*.73)
      box('#fffbea',-88,-10,171,13,7)
      box('#fffbea',-135,-7,37,7,4)
    })
  }
  function sky(){
    const colors=ice?['#378ad1','#87e6f2','#fff8cc']:mist?['#6f9fad','#e1e6d7','#fff3d7']:
      night?['#121943','#6334a7','#f881ad']:['#e96c4c','#ffbc68','#fff0a7']
    box(grad(0,251,...colors),0,0,960,540)
    const sx=night?710:mist?265:ice?505:685,sy=mist?97:89
    if(night){
      for(let i=0;i<90;i++)star(decor(i)*960,decor(100+i)*159,1+decor(i*3)*3,'#fffbd8')
    }
    for(let i=3;i>0;i--)circle(night?'#fb79ce15':'#fff8b52e',sx,sy,51+i*22)
    circle(mist?'#f07558':night?'#ffcf92':'#fff8c7',sx,sy,51)
    if(night)for(let i=0;i<4;i++)box('#a951ab',sx-51,sy+6+11*i,102,1+1.4*i)
    if(!night){
      c.save();c.globalAlpha=mist?.47:.79
      cloud(108,78,.79);cloud(395,52,.66);cloud(874,88,1.12);cloud(616,102,.43)
      c.restore()
    }
    if(ice){
      for(let i=0;i<11;i++){
        const x=i*108-35,y=124-70*decor(321+i)
        poly('#9abacc',x-165,246,x,y,x+166,246)
        poly('#fffef9',x-105,y+115,x,y,x+92,y+102,x+4,y+56,x-12,y+74,x-21,y+56)
      }
      for(const [x,y,w] of [[88,82,149],[276,47,162],[455,99,150],[787,54,180],[925,109,170]]){
        poly('#4876a2',x-w,238,x,y,x+w,243)
        poly('#83b7d1',x-w,238,x,y,x-12,143,x+15,173,x-10,240)
        poly('#f7fcfc',x-w*.66,y+(238-y)*.66,x,y,x+w*.54,y+(238-y)*.54,
          x+15,y+42,x+27,y+64,x-4,y+43,x-19,y+76,x-21,y+49)
        poly('#d4eff4',x,y,x+w*.54,y+(238-y)*.54,x+15,y+42,x+27,y+64,x-4,y+43)
      }
      for(let i=0;i<38;i++)conifer(i*27,260+12*sin(i),.55+decor(254+i)*.56,'#316284',true)
    }else if(desert){
      for(let tier=0;tier<2;tier++)for(let i=0;i<10;i++){
        const x=i*127-82*tier,y=85+44*tier+decor(412+i+tier*9)*74,k=41+decor(13+i)*34
        poly(tier?'#b3644d':'#ce7b52',x-k*1.7,270,x-k,y+68,x-k*.68,y,x+k*.6,y,x+k,y+93,x+k*1.9,270)
        poly(tier?'#d88651':'#e99356',x-k*1.7,270,x-k,y+68,x-k*.68,y,x+k*.12,y,x+16,270)
        line('#ffc771',6,x-k*.7,y,x+k*.6,y)
        line('#ffbc65',3,x-k*.67,y+16,x-k*.3,y+16)
      }
      for(let i=0;i<6;i++)circle(i%2?'#eca14b':'#ffca67',i*190,261+i*3,235,52)
    }else if(mist){
      for(let tier=0;tier<3;tier++)for(let i=0;i<9;i++){
        const x=i*138+tier*28-75,y=45+tier*47+decor(123+tier*8+i)*68
        c.beginPath();c.moveTo(x-138,284)
        c.bezierCurveTo(x-32,227,x-66,y+9,x-8,y)
        c.bezierCurveTo(x+36,y-19,x+11,151,x+135,284)
        paint(grad(y,146,['#79959e','#527987','#295061'][tier],'#e9e8d5'))
        for(let j=0;j<6;j++)line('#f7f3d12f',2,x+j*4-47,y+35,x+j*4-63,y+102)
      }
      for(let i=0;i<3;i++){
        const y=108+31*i,w=30+8*i,x=746
        box('#284855',x-w*.52,y-12,w*1.04,35)
        poly('#162c38',x-w,y-8,x-15,y-6,x,y-23,x+15,y-6,x+w,y-8,x+w-10,y+3,x-w+10,y+3)
        box('#efc384',x-4,y+5,8,12)
      }
      line(ink,4,746,84,746,104)
      curve('#315664',10,351,254,456,136,557,254)
      curve('#315664',3,351,239,456,121,557,239)
    }else{
      for(let j=0;j<2;j++)for(let i=0;i<19;i++){
        const x=i*58-j*21,y=47+63*j+133*decor(i*7+12*j),w=38+30*decor(i+240)
        const edge=i%2?'#f9a2e9':'#54f4ed'
        box(j?'#191c4f':'#483988',x,y,w,250)
        box(edge,x,y,w,3)
        if(i%3===0){box(edge,x+6,y-20,3,20);circle('#ff6ef0',x+7,y-21,3)}
        for(let b=0;b<9;b++){
          if(decor(i*35+b)>.35)box(edge,x+6,y+13+b*15,w*.48,4)
          box('#9c82ee',x+w-11,y+13+b*15,4,7)
        }
      }
      curve('#252557',17,-24,113,500,253,991,102)
      curve('#51fcff',4,-24,105,500,245,991,94)
    }
    const water=ice?['#589eaf','#94ecec']:mist?['#75a49e','#d8dfc3']:night?['#602497','#312875']:['#1da3a0','#89e1b1']
    box(grad(232,76,...water),0,232,960,308)
    for(let i=0;i<65;i++)box(night?i%3?'#7c68c7':'#ff79cc':'#fffbc482',decor(725+i)*960,233+decor(834+i)*54,7+32*decor(415+i),2,1)
    if(desert){
      for(const [x,y] of [[39,178],[940,163],[684,216]]){
        curve('#7f4634',9,x-21,292,x-37,y+59,x,y)
        for(let j=0;j<7;j++)group(x,y,1,j*.58-3.1,()=>poly('#327151',0,0,27,-32,65,-26,84,-7,39,-19))
      }
    }
    if(mist)for(let i=0;i<3;i++){
      const x=i?949-i*16:5
      line('#1b5046',11,x,282,x-11,54+i*28)
      for(let j=0;j<11;j++)group(x-11,68+17*j,1,j%2?2.7:.33,()=>poly('#23574c',0,0,24,-19,58,-20,20,-7))
    }
    box(ice?'#a5c3d3':night?'#252544':'#674139',0,298,960,242)
    for(let i=0;i<18;i++){
      const x=i*58
      box(night?'#372c63':ice?'#7792a0':'#ae7245',x,244,13,62,4)
      box(ice?'#f9fdff':night?'#95fdff':'#ecb774',x-2,241,17,9,4)
    }
    box(night?'#7451b5':'#855441',0,260,960,11)
    box(night?'#7cfff4':cream,0,260,960,3)
    box(grad(282,130,...(night?['#866bbd','#453777']:ice?['#e7fbff','#90b6c5']:['#ffda88','#b67446'])),0,282,960,130)
    for(let i=0;i<29;i++)line('#5e302638',3,61+i*31,282,-104+i*42,415)
    for(let i=0;i<4;i++)box('#74484430',0,305+i*34,960,3)
  }
  function panorama(){
    if(!backdrop&&typeof OffscreenCanvas==='function'){
      const off=new OffscreenCanvas(960,540),g=off.getContext('2d')
      if(g){
        const prev=c;c=g;c.lineCap='round';c.lineJoin='round'
        try{sky();backdrop=off}finally{c=prev}
      }
    }
    if(backdrop)c.drawImage(backdrop,0,0)
    else sky()
    if(ice){
      curve(ink,3,-60,54,460,156,990,7)
      for(let i=0;i<3;i++){
        const t=(s.time*.034+.34*i+.42)%1
        const x=(1-t)**2*(-60)+2*(1-t)*t*460+t*t*990,y=(1-t)**2*54+2*(1-t)*t*156+t*t*7
        line(ink,4,x,y,x,y+17)
        box('#f95241',x-21,y+15,44,35,9,ink,3)
        box('#b3f3f0',x-16,y+21,32,14,5)
        line(ink,3,x,y+21,x,y+35)
      }
    }else if(night){
      const x=1050-s.time*62%1250
      group(x,156-((x-490)**2)*.00025,.74,(490-x)*.00051,()=>{
        box('#c2c9ff',-88,-22,175,28,14,ink)
        for(let i=0;i<7;i++)box('#453583',-74+22*i,-16,17,12,4)
        box('#ff78fa',-74,-3,147,4,1)
      })
    }else for(let i=0;i<4;i++){
      const x=230+(s.time*17+i*57)%650,y=79+19*sin(i*2)+3*sin(s.time+i)
      const dy=10*sin(3*s.time+i)
      curve('#374551',3,x-18,y-dy,x-8,y-8,x,y+4)
      curve('#374551',3,x,y+4,x+7,y-8,x+18,y-dy)
    }
  }
  // 所有材料、货架和底部账本使用同一组图形。
  function icon(what,x,y,k=1,rot=0){
    group(x,y,k,rot,()=>{
      if(what==='coin'){
        circle('#d4711e',0,2,21,21,'#874022',2.4)
        circle('#ffec88',0,-1,20,20)
        circle('#ffb225',0,-1,15,15,'#df7816',2)
        star(0,-1,12,'#fff9c6')
      }else if(what==='clock'){
        box('#ffd479',-6,-25,12,8,2)
        circle(cream,0,1,19,19,'#ee972f',4)
        line(ink,4,0,-10,0,2,8,6)
      }else if(what==='raw'){
        if(base){
          poly('#b95a28',-17,-9,6,-19,20,5,-5,19)
          line('#f6a654',6,-15,-7,7,-17)
          line('#77402e',4,-2,13,17,4)
          circle('#ffd693',-10,5,12,14,wood,3)
          circle(null,-10,5,6,8,'#c67e3a',3)
        }else if(shop){
          box('#ffedb0',-17,-12,34,31,8,wood,2.5)
          poly('#f7bc6b',-11,-9,-18,-20,15,-20,10,-9)
          line(wood,4,-13,-10,12,-10)
          circle('#ef8050',0,4,10)
          line(cream,2,0,-4,0,11,-5,6,0,9,5,2)
        }else{
          circle('#d93832',-6,3,13,16,'#7b302a',2)
          circle('#d93832',6,3,13,16,'#7b302a',2)
          circle('#ff5240',-5,1,13,14)
          circle('#ff6950',6,0,11,11)
          line(wood,4,0,-9,-3,-19)
          poly('#83dd49',0,-13,6,-23,21,-23,13,-15)
          circle('#fffad7',-9,-5,4,3)
        }
      }else if(what==='goods'){
        if(shop){
          box('#bc5e35',-21,-6,42,24,5,wood)
          box('#ff9d82',-20,2,40,9,2)
          box(cream,-21,-11,42,13,6)
          circle('#fff4e2',-11,-8,9);circle('#fff4e2',4,-9,10)
          circle('#ea4352',3,-17,7)
          line('#36743b',3,4,-21,9,-26)
        }else if(base){
          for(let j=0;j<3;j++) {
            const y=8-j*11
            box('#f7b355',-21,y,42,11,2,wood,2.6)
            box('#ffde8e',-18,y+2,12,7,1)
            line('#bb5f2d',2,-2,y+4,13,y+4)
          }
          box('#37716f',6,-16,7,38,1)
        }else{
          box('#ffd064',-8,-19,16,22,5,'#843d1e',2)
          box('#f58922',-14,-9,28,30,7,'#843d1e',2.5)
          box('#ffebc5',-14,-2,28,14,1)
          circle('#fb5934',0,4,6)
          box('#ef4733',-10,-23,20,8,2,wood,2)
          line('#fff4be',3,-8,-6,-8,13)
        }
      }
    })
  }
  function wheel(x,y,r,angle){
    group(x,y,r/40,angle,()=>{
      for(let i=0;i<10;i++)group(0,0,1,i*tau/10,()=>box('#704535',-6,-43,12,19,3))
      circle('#e69232',0,0,36,36,wood,5)
      circle('#633c35',0,0,25)
      for(let i=0;i<6;i++)group(0,0,1,i*tau/6,()=>box('#ffbc57',-4,-27,8,25))
      circle('#ffdf82',0,0,9,9,wood,2)
    })
  }
  function crate(x,y,w,h){
    box('#8b492e',x-w/2,y-h,w,h,6,wood,4)
    for(let j=0;j<2;j++)box(j?'#c0703c':'#ee9b43',x-w/2+3,y-h+j*h/2+2,w-6,h/2-4,2)
    for(const a of [-1,1]){
      box('#ffbd63',x+a*(w/2-10)-6,y-h,12,h,2)
      circle(wood,x+a*(w/2-10),y-h+6,2.5)
    }
  }
  function supply(){
    if(orchard){
      line(wood,35,103,299,103,197)
      line('#a5613c',15,99,296,98,200)
      line(wood,15,98,232,57,191,140,204,165,160)
      group(110,169,1,s.age<.36&&s.event==='collected'?.055*sin(s.age*40):.017*sin(s.time*2),()=>{
        for(const [x,y,r] of [[-40,15,55],[48,8,53],[0,-16,70],[1,31,41]]){
          circle('#1c5347',x,y+7,r)
          circle('#34824b',x,y,r)
          circle('#68af42',x-4,y-13,r*.9)
          circle('#a6cf46',x-8,y-28,r*.63,r*.49)
        }
        for(let i=0;i<26;i++)group(decor(1011+i)*139-66,decor(1064+i)*88-50,1,i,()=>circle(i%2?'#519140':'#a2d951',0,0,10,5))
        const m=1-s.regrow/1.95
        for(const [x,y] of [[-58,-7],[2,-45],[51,-9],[-12,6],[27,25],[-43,35]])
          icon('raw',x,y,.16+.76*m)
        if(s.regrow>0){
          box(ink,-70,6,140,20,9)
          box('#aff064',-66,10,max(3,m*132),12,6)
        }
      })
      crate(95,304,112,45)
      if(!s.regrow)for(let i=-1;i<=1;i++)icon('raw',95+i*28,253,.78,i*.16)
    }else if(shop){
      box('#fff5cd',56,159,103,129,17,wood,5)
      poly('#db6e3f',33,168,106,87,181,168)
      line(wood,6,33,168,106,87,181,168)
      for(let j=0;j<4;j++)group(106,163,1,s.time*.78+j*PI/2,()=>{
        box(wood,-3,-93,7,93)
        box(cream,0,-92,23,65,2,'#945237',3)
        for(let i=0;i<4;i++)box('#dda054',1,-38-i*14,20,3)
      })
      circle('#f9b12d',106,163,16,16,wood,5)
      icon('raw',64,259,1.48,-.22);icon('raw',112,257,1.64,.18)
      crate(95,309,146,37)
    }else{
      conifer(76,265,1.65,'#26634d',ice)
      conifer(144,272,1.25,'#38784c',ice)
      conifer(121,245,1.6,'#1a5944',ice)
      for(const [x,y] of [[57,279],[102,279],[147,279],[80,236],[124,236],[98,198]])
        icon('raw',x,y,1.58,.08)
      line('#ddb36b',8,55,265,89,218,101,213,148,256)
    }
  }
  function plant(){
    const active=s.at===1&&s.event==='made'&&s.age<.65
    const u=active?sin(PI*s.age/.65):0
    group(344,301,1,0,()=>{
      box(wood,14,-190,31,94,6)
      box('#bb6342',18,-190,18,93,4)
      box(wood,7,-192,44,17,5)
      box('#e88c48',8,-191,41,8,3)
      for(let j=0;j<3;j++){
        const v=(s.time*.56+j/3)%1
        circle('#fffdeaa6',30+v*18*sin(s.time*1.7+j),-198-61*v,7+v*14)
      }
      box('#724530',-94,-38,182,42,8,wood,5)
      box('#be7341',-96,-38,192,14,4)
      const fill=s.level?'#14786c':night?'#0f6677':'#246277'
      if(base){
        box(fill,-81,-158,136,115,14,ink,5)
        for(let j=0;j<3;j++)box('#358696',-77,-150+j*17,116,8,3)
        wheel(-5,-67,58,s.time*.36+u*6)
        box('#da8644',-90,-49,170,17,3,wood)
        if(s.level===2)wheel(68,-116,32,-s.time*.72-u*6)
      }else{
        box(fill,-77,-147+u*8,149,112-u*8,22,ink,6)
        box('#56aa99',-71,-147+u*8,18,94-u*8,8)
        box('#f5a843',-88,-164+u*8,169,26,9,wood,5)
        box('#ffe082',-83,-161+u*8,156,7,4)
        if(shop){
          box(wood,-60,-115,97,68,30,ink)
          box(grad(-108,56,'#fe5836','#ffdc51'),-52,-108,80,54,18)
          icon('goods',-10,-80,1.07,0)
        }else{
          box('#48372f',-56,-115,90,76,10,ink)
          box('#9e9b7b',-18,-130,20,32+u*35,2)
          box('#ffc459',-47,-107+u*27,77,18,3,wood)
          icon('raw',-8,-62,.92-.31*u)
        }
        wheel(59,-89,35,s.time*.35+u*5)
        if(s.level)wheel(-69,-119,27,-s.time*.48-u*6)
      }
      if(s.level){
        line('#e4a831',6,-73,-154,-73,-205)
        poly('#fc4658',-71,-206,-19,-193,-71,-177)
        star(-55,-192,9)
      }
      for(let i=0;i<min(4,s.goods);i++)icon('goods',-63+30*i,-8,.76)
    })
  }
  function face(x,y,k,chef){
    group(x,y,k,0,()=>{
      const fur=chef?'#fff3d8':(s.score+s.rejected)%2?'#ee9751':'#ffc97d'
      for(const d of [-1,1]){
        if(chef){
          poly(wood,d*34,0,d*31,-44,d*6,-23)
          poly(fur,d*31,-6,d*28,-37,d*6,-18)
          poly('#f39e86',d*27,-16,d*26,-30,d*15,-18)
        }else{
          circle(fur,d*25,-23,14,14,wood,4)
          circle('#c67451',d*25,-23,7)
        }
      }
      circle(fur,0,0,36,29,wood,3)
      if(chef){
        poly('#ef9550',-10,-26,2,-29,-3,-12)
        poly('#ef9550',4,-28,17,-25,8,-13)
      }
      circle('#fff5db',0,10,17,11)
      for(const d of [-1,1]){
        circle('#fc9584',d*24,9,7,4)
        circle(ink,d*15,0,4,s.time%3.1>3?1:6)
        if(s.time%3.1<=3)circle('#ffffff',d*15-1,-2,1.5)
        curve(ink,2,0,10,d*5,15,d*8,10)
      }
      circle(ink,0,6,4,3)
    })
  }
  function stall(){
    for(const a of [-1,1])box(wood,578+a*75-5,209,11,97,4)
    box('#96502c',494,255,168,49,7,wood,4)
    for(let j=0;j<9;j++)box(j%2?'#ffb34b':'#ffca72',498+j*18,259,17,41,3)
    const bump=s.at===2&&s.age<.5?12*sin(tau*s.age):0
    face(578,239-2*sin(s.time*2)-bump,.94,false)
    box('#9d5737',484,257,189,17,6,wood,4)
    box('#ffdd83',484,256,189,7,4)
    for(let j=0;j<7;j++){
      const x=475+j*29.5,y=512+j*19,f=j%2?'#fff5ce':night?'#fb458d':'#ef5143'
      poly(f,x,198,x+30,198,y+20,160,y,160)
      box(f,x,193,30,18,7)
    }
    line(wood,4,513,159,643,159)
    const o=order(),yy=125+2*sin(s.time*2.7)
    group(593,yy,1,0,()=>{
      poly(ink,-19,19,-2,44,14,19)
      box(o.blocked?'#ffcf98':cream,-105,-31,210,62,20,ink,4)
      poly(o.blocked?'#ffcf98':cream,-15,22,-2,37,8,22)
      if(o.blocked)label('先'+upgradeName(),0,0,35)
      else if(shop){
        label('预算',-58,0,31);icon('coin',7,0,.83);label(o.budget,59,0,39,o.accepted?ink:'#b4361c')
      }else{
        icon('goods',-77,0,.85)
        label('×'+o.units,-34,0,32)
        icon('coin',20,0,.76);label('+'+o.reward,65,0,33,'#167153')
      }
    })
  }
  function building(){
    const ready=s.level>0
    const pop=s.event==='expanded'&&s.age<.65?1+.09*sin(s.age*PI/.65):1
    group(810,302,pop,0,()=>{
      if(!ready){
        for(const x of [-70,54]){
          box('#965334',x,-127,17,126,4,wood,3)
          box('#f2b864',x+2,-125,6,122,2)
        }
        line(wood,15,-52,-84,52,-13)
        line('#ffbf70',9,-52,-84,52,-13)
        for(let i=0;i<2;i++)box('#eca65b',-84,-122+34*i,170,24,4,wood,4)
        for(let i=0;i<2;i++)crate(-43+i*70,2,71,47)
        circle(pine,0,-106,36,36,cream,5)
        line(cream,10,0,-124,0,-88);line(cream,10,-18,-106,18,-106)
        if(base){icon('raw',-42,-42,.87);label('2',-5,-46,32,cream)}
      }else{
        box(wood,-77,-120,147,121,8)
        for(let i=0;i<8;i++) box(i%2?'#e7a24d':'#fbc06a',-72+i*17,-116,16,110)
        box('#92502d',-33,-72,66,72,4,wood,4)
        line('#fac681',5,-29,-67,28,-6)
        if(s.level===2){
          box('#1a6570',-86,-176,159,64,7,ink,4)
          for(let i=-1;i<2;i++)box('#ffe790',i*43-19,-158,30,29,5,ink)
        }
        const ry=s.level===2?-177:-118
        line(wood,6,0,ry,0,ry-70)
        poly('#ee4c35',0,ry-69,47,ry-55,0,ry-40)
        poly(wood,-104,ry+16,-6,ry-46,97,ry+16)
        poly('#377777',-99,ry+9,-6,ry-48,92,ry+9)
        line('#74c5a6',6,-99,ry+9,-6,ry-48,92,ry+9)
        if(shop)icon('goods',-4,-82,1.2)
        else wheel(0,-88,32,-s.time*.57)
        for(let i=0;i<s.level;i++)crate(-57+i*63,4,62,32)
      }
    })
  }
  function courier(){
    const motion=sin(PI*s.move/travel)
    const hit=s.age<.35&&s.at===s.selected?sin(PI*s.age/.35):0
    const x=s.x+55, y=302-26*motion-7*hit+2*sin(s.time*3)
    circle('#44261a65',x,343,49-11*motion,10)
    group(x,y,1.03,(s.selected%2?1:-1)*motion*.16,()=>{
      curve(wood,15,14,25,52,41,46,11)
      curve('#fa953f',10,14,25,52,41,46,11)
      for(const d of [-1,1])circle(ink,d*14,33+motion*d*6,12,9)
      box('#0a8a82',-27,-6,54,41,15,ink,4)
      box('#fff0be',-12,8,24,20,7)
      for(const d of [-1,1])circle(cream,d*25,13-12*hit,9,10,wood,2)
      box('#ff5940',-26,-5,52,14,4)
      face(0,-19,1,true)
      if(s.raw||s.goods)icon(s.goods?'goods':'raw',0,16,.55)
    })
    const py=227-6*sin(s.time*4)-22*motion
    poly(ink,x-21,py-4,x+21,py-4,x,py+18)
    poly(gold,x-17,py-2,x+17,py-2,x,py+14)
  }
  function effects(){
    const a=s.age
    if(a>=.8||!s.event||s.event==='closed')return
    const x=pads[s.at],fail=s.event==='blocked'||s.event==='rejected'
    if(!fail)for(let j=0;j<9;j++){
      const t=j*tau/9,r=33+66*a
      star(x+r*cos(t),273+r*sin(t)-a*76,8*(1-a),j%2?'#fff':'#ffdc42')
    }
    if(s.event==='collected'||s.event==='bought'||s.event==='made'||s.event==='sold'){
      const kind=s.at===0?'raw':s.at===1?'goods':'coin'
      const u=min(1,a/.52),dest=s.at===0?535:s.at===1?767:300
      if(u<1)icon(kind,x+(dest-x)*u,252+231*u-133*sin(PI*u),1.26,-.5+u)
    }
    if(s.at!==2||fail||s.event==='sold'){
      group(x,(s.at===2?199:132)-29*a,1,0,()=>{
        c.globalAlpha=min(1,(.8-a)*4)
        box(fail?'#b43629':pine,-57,-26,114,52,19,cream,3)
        label(fail?(s.event==='rejected'?'−4秒':'!'):s.event==='expanded'?'升级':'+'+s.amount,0,0,31,'#fff')
      })
    }
  }
  function yard(){
    for(const x of pads)circle('#57372845',x-13,306,99,13)
    circle('#fff3a681',s.x,324,104,24)
    circle(null,s.x,324,105,24,cream,4)
    supply();plant();stall();building()
    for(let i=0;i<4;i++)if(ice)circle('#f1fbff',pads[i]-63,307,44,7)
    courier()
    effects()
  }
  function counters(){
    box('#6e3e2e',0,363,960,177)
    box('#fbd58a',0,358,960,9)
    box('#945231',0,367,960,78)
    const o=order()
    for(let i=0;i<4;i++){
      const selected=s.selected===i,x=pads[i],y=selected?389:397
      const available=!blocked(i),next=recommend()===i
      const bg=selected?(s.pending?'#ffdb76':'#ffca3f'):available?'#fff4d7':'#e2caa6'
      const color=selected||available?ink:'#705347'
      const labelName=i===3?(levelMax()?(s.bonus>=s.invested?'已回本':'已升级'):upgradeName()):names[i]
      box(wood,x-110,y-32,220,78,17,wood,4)
      box(bg,x-110,y-36,220,72,17,selected?cream:wood,selected?5:3)
      box(selected?'#ffe985':'#ffffff62',x-98,y-31,196,5,3)
      if(selected)poly(bg,x-16,y-34,x,y-49,x+16,y-34)
      if(next&&!selected&&s.status==='playing'){
        circle('#086657',x-94,y-28,14,14,cream,3)
        line('#e6ffe0',4,x-99,y-28,x-95,y-24,x-88,y-32)
      }
      if(i===0){
        label(labelName,x-51,y,36,color)
        if(s.regrow>0){icon('clock',x+15,y,.73);label(ceil(s.regrow),x+60,y,34,color)}
        else if(shop){icon('coin',x+13,y,.78);label('−'+restock(),x+61,y,32,color)}
        else label('+'+min(crop(),rawLimit()-s.raw),x+49,y,37,color)
      }else if(i===1){
        label(labelName,x-49,y,36,color)
        icon('raw',x+17,y,.8)
        label('×'+recipe,x+64,y,31,color)
      }else if(i===2&&shop){
        label(labelName,x-51,y,36,color)
        icon('coin',x+16,y,.77)
        label(''+o.listed,x+61,y,36,o.accepted?color:'#aa3021')
      }else if(i===2){
        label(o.blocked?'待扩建':o.premium?'交大单':labelName,x,y,36,color)
      }else if(levelMax())label(labelName,x,y,36,color)
      else{
        label(labelName,x-51,y,36,color)
        icon('coin',x+13,y,.78)
        label('−'+price,x+62,y,32,color)
      }
    }
    box(grad(441,95,'#163e46','#102b3b'),0,441,960,99)
    box('#f9bf62',0,441,960,4)
    const stats=[['clock',ceil(s.remaining)+'秒'],['coin',s.coins],['raw',s.raw+'/'+rawLimit()],['goods',s.goods+'/'+goodLimit()]]
    for(let i=0;i<4;i++){
      const x=120+i*240,hit=s.event!=='blocked'&&s.event!=='rejected'&&s.age<.34&&(i===1&&s.at>=2||i===2&&s.at===0||i===3&&s.at===1)
      if(i)box('#fcf3db40',x-120,462,3,55,2)
      icon(stats[i][0],x-60,491,1.23+(hit?.2*sin(PI*s.age/.34):0))
      label(stats[i][1],x+24,491,42,i===0&&s.remaining<11?'#ff8870':i===1?'#ffdf76':'#fffbed',130)
    }
  }
  function draw(ctx){
    c=ctx
    c.save()
    try{
      c.beginPath();c.rect(0,0,960,540);c.clip()
      c.lineCap='round';c.lineJoin='round'
      panorama()
      yard()
      counters()
    }finally{c.restore();c=null}
  }
  return {step,draw,snapshot,reset}
},
tactics:function createScene(config){
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  if(engine!=='tactics'||!['alpine','dusk','neon','ink'].includes(world)||
    !['flow','snap','weight'].includes(feel)||!['sweep','switch','pulse'].includes(pattern)||
    !['easy','normal','hard'].includes(difficulty)||!Number.isInteger(seed)||seed<1||seed>9999||
    ![3,5,7].includes(target))throw new TypeError('棋盘配置有误')
  const {min,max,abs,PI,cos,sin,floor}=Math,TAU=2*PI
  const W=7,H=5,cells=Array.from({length:W*H},(_,i)=>i)
  const id=(x,y)=>W*y+x,X=i=>i%W,Y=i=>floor(i/W)
  const dist=(a,b)=>abs(X(a)-X(b))+abs(Y(a)-Y(b))
  const adj=cells.map(i=>cells.filter(j=>dist(i,j)===1))
  const walk=pattern==='switch',road=pattern==='pulse',grow=pattern==='sweep'
  const snow=world==='alpine',sand=world==='dusk',ink=world==='ink',city=world==='neon'
  const easy=difficulty==='easy',hard=difficulty==='hard'
  const hearts=easy?3:hard?1:2,steps=easy?3:2,lightLife=easy?3:2,rest=easy?1:hard?3:2
  const stride=road&&hard?2:1
  const [delay,repeat,glide]=({flow:[17,8,6],snap:[11,5,3],weight:[24,12,10]})[feel]
  function random(k){
    let n=Math.imul(seed,0x9e3779b1)^Math.imul(k,0x85ebca6b)
    return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
  }
  const rng=random(231),flipX=rng()<.5,flipY=rng()<.5
  const reflect=(x,y)=>id(flipX?6-x:x,flipY?4-y:y)
  const mirror=nums=>nums.map(k=>reflect(X(k),Y(k)))
  const roads=[
    [0,1,2,9,16,17,18,25,32,33,34],
    [7,8,15,22,23,24,17,10,11,12,19,26,27],
    [28,21,14,7,8,9,16,23,30,31,32,25,18,11,12,13],
    [7,8,9,16,23,24,25,18,11,4,5,6,13,20]
  ]
  const path=road?mirror(roads[floor(rng()*roads.length)]):[]
  // 红藤根到种子的顺序。任一已伸出的节被夺回，后半段都随之退去。
  const root=grow?mirror(hard?[20,19,18,17,16,15,14]:easy?
    [20,19,12,5,4,3,10,17,16,15,14]:[20,19,12,11,10,17,16,15,14]):[]
  const home=walk?17:road?path.at(-1):root.at(-1)
  const flowers=grow?mirror([15,rng()<.5?8:9,rng()<.5?22:23,
    rng()<.5?2:3,rng()<.5?30:31,rng()<.5?11:12,rng()<.5?25:26].slice(0,target)):[]
  const pads=road?cells.filter(i=>!path.includes(i)&&adj[i].some(j=>path.includes(j)&&j!==home)):[]
  const entries=[0,6,28,34,1,5,29,33,7,13,21,27]
  let s
  function deploy(){
    const serial=s.next++,r=random(291+serial*173)
    let route,at=0
    if(walk){
      const pool=serial===1?entries.slice(0,4):entries
      const offset=floor(r()*pool.length)
      let start=pool[offset]
      for(let j=0;j<pool.length;j++){
        const k=pool[(offset+j)%pool.length]
        if(s.enemies.every(e=>dist(e.route[e.at],k)>1)){start=k;break}
      }
      let x=X(start),y=Y(start)
      route=[start]
      while(x!==3||y!==2){
        if(y===2||(x!==3&&r()<.55))x+=Math.sign(3-x)
        else y+=Math.sign(2-y)
        route.push(id(x,y))
      }
      if(!serial)at=route.length-4
    }else{
      route=path
      if(!serial)at=easy?2:4
    }
    s.enemies.push({serial,route,at,from:route[at],via:null})
  }
  function reset(){
    s={tick:0,time:0,turn:0,age:1,status:'playing',score:0,hp:hearts,lost:0,
      unit:walk?home:null,front:0,land:[home],buds:flowers.slice(),cut:0,denied:0,faded:0,
      next:0,enemies:[],lamps:[],cool:[],action:false,held:0,dir:'',valid:true,notice:0,
      last:null,fx:[],cx:0,cy:0,slide:1}
    if(!grow){
      deploy()
      if(!easy)deploy()
    }
    s.cursor=walk?home:grow?flowers[0]:pads.find(i=>adj[i].includes(path[s.enemies[0].at+1]))??pads[0]
    s.cx=X(s.cursor);s.cy=Y(s.cursor)
  }
  reset()
  const occupied=k=>s.lamps.some(o=>o.cell===k)||s.cool.some(o=>o.cell===k)
  function available(k){
    if(walk)return dist(k,s.unit)<=steps&&k!==home
    if(road)return pads.includes(k)&&!occupied(k)
    return !s.land.includes(k)&&k!==root[0]&&adj[k].some(n=>s.land.includes(n))
  }
  function future(e){
    return e.route.slice(e.at+1,e.at+1+stride)
  }
  function predict(k){
    if(!available(k))return 0
    if(grow)return Number(s.buds.includes(k))
    return s.enemies.filter(e=>future(e).some(n=>n!==home&&(walk?k===n:adj[k].includes(n)))).length
  }
  function effect(cell,kind,from=cell,via=null){s.fx.push({cell,kind,from,via})}
  function earn(cell){
    if(s.score>=target)return
    s.score++;s.last.earned++;effect(cell,'bloom')
  }
  function breach(){
    if(!s.hp)return
    s.hp--;s.lost++;s.last.damage++;effect(home,'hurt')
  }
  function advanceFoes(){
    // 逐格结算，困难模式的两步也会逐一触发灯光。
    const survivors=[]
    for(const e of s.enemies){
      const start=e.route[e.at]
      e.from=start;e.via=null
      const old=e.at
      let done=false
      for(const k of future(e)){
        e.at++
        if(e.at-old>1)e.via=e.route[old+1]
        if(k===home){
          breach();done=true;break
        }
        const lamp=road?s.lamps.find(p=>adj[p.cell].includes(k)):null
        if(walk?s.unit===k:lamp){
          if(lamp){effect(k,'ray',lamp.cell);s.last.lit.push(lamp.cell)}
          effect(k,'lift',start,e.via);earn(k);done=true;break
        }
      }
      if(!done)survivors.push(e)
      if(!s.hp||s.score>=target)break
    }
    s.enemies=survivors
    if(road){
      s.cool=s.cool.filter(o=>--o.ttl>0)
      s.lamps=s.lamps.filter(o=>{
        if(--o.ttl>0)return true
        s.cool.push({cell:o.cell,ttl:rest});return false
      })
    }
    if(s.hp&&s.score<target){
      const spawn=walk?s.turn%(easy?3:2)===0:!easy||s.turn%2===0
      if(spawn||!s.enemies.length)deploy()
    }
  }
  function expand(k,wait){
    const danger=root[s.front+1]
    if(!wait){
      s.land.push(k)
      if(s.buds.includes(k)){
        s.buds=s.buds.filter(b=>b!==k)
        earn(k)
        if(s.score===target)return
      }
      const branch=root.indexOf(k)
      if(branch>0&&branch<=s.front){
        const n=s.front-branch+1
        s.cut+=n;s.last.cut=n
        for(let j=branch;j<=s.front;j++)effect(root[j],'break')
        s.front=branch-1
        return
      }
      if(k===danger){
        s.denied++;s.last.denied=true;effect(k,'break')
        return
      }
    }
    if(danger===home){
      breach();s.front=0
    }else{
      effect(danger,'thorn',root[s.front]);s.front++
      if(s.land.includes(danger)){
        const before=s.land.filter(v=>v!==danger),live=[home]
        for(const i of live)for(const j of adj[i])if(before.includes(j)&&!live.includes(j))live.push(j)
        s.last.faded=s.land.length-live.length;s.faded+=s.last.faded
        for(const i of s.land)if(!live.includes(i))effect(i,'fade')
        s.land=live
      }
    }
  }
  function commit(){
    const k=s.cursor,wait=walk?k===s.unit:k===home
    if(!wait&&!available(k)){s.valid=false;s.notice=.7;return}
    s.turn++;s.age=0;s.fx=[];s.valid=true;s.notice=0
    s.last={turn:s.turn,cell:k,kind:wait?'wait':walk?'move':road?'light':'claim',
      from:s.unit,earned:0,damage:0,cut:0,denied:false,faded:0,lit:[]}
    if(grow)expand(k,wait)
    else{
      if(!wait){
        if(walk)s.unit=k
        else s.lamps.push({cell:k,ttl:lightLife})
        effect(k,'place')
      }
      advanceFoes()
    }
    if(!s.hp)s.status='lost'
    else if(s.score>=target)s.status='won'
    if(s.status!=='playing')s.age=.26
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    s.tick++;s.time+=dt;s.age+=dt;s.notice=max(0,s.notice-dt)
    let dx=Number(!!input.right)-Number(!!input.left),dy=Number(!!input.down)-Number(!!input.up)
    if(dx&&dy)dy=0
    const dir=dx?dx>0?'right':'left':dy?dy>0?'down':'up':''
    if(s.dir!==dir){s.dir=dir;s.held=0}
    if(dir){
      if(!s.held||(s.held>=delay&&(s.held-delay)%repeat===0)){
        const x=X(s.cursor)+dx,y=Y(s.cursor)+dy
        if(x>=0&&x<W&&y>=0&&y<H){
          s.cursor=id(x,y);s.slide=0;s.valid=true;s.notice=0
        }
      }
      s.held++
    }
    s.slide=min(1,s.slide+1/glide)
    const move=1-(1-s.slide)**2
    s.cx+=(X(s.cursor)-s.cx)*move;s.cy+=(Y(s.cursor)-s.cy)*move
    if(input.action&&!s.action){
      s.cx=X(s.cursor);s.cy=Y(s.cursor);s.slide=1
      commit()
    }
    s.action=!!input.action
  }
  function hint(){
    if(s.status==='lost')return '种子失守，再试一次。'
    if(s.status==='won')return grow?'花园点亮了！':'种子守住了！'
    const k=s.cursor
    if(!s.valid&&s.notice)return walk?'选青点，不能走进种子。':road?'只能在路边青点布灯。':'选与青地相邻的格子。'
    if(s.age<.6&&s.last?.damage)return '种子受损，留意红圈！'
    if(s.age<.6&&s.last?.cut)return '红藤断了，继续摘花。'
    if(walk){
      if(predict(k))return '站到红圈，确认拦截。'
      if(k===s.unit&&s.turn)return '走青点拦红圈，原地可等。'
      return easy?'走三格内青点，拦红圈。':'走两格内青点，拦红圈。'
    }
    if(k===home)return '种子上确认可等一回合。'
    if(road){
      if(s.cool.some(o=>o.cell===k))return '灰格恢复中，换个青点。'
      if(s.lamps.some(o=>o.cell===k))return '灯仍在亮，移到下个青点。'
      return hard?'路边布灯照邻格，影走两步。':'路边青点布灯，照亮邻格。'
    }
    if(root.slice(1,s.front+1).includes(k)&&available(k))return '夺回紫格，切断后段红藤。'
    if(available(k)&&k===root[s.front+1])return '抢红圈能挡住这次蔓延。'
    return '连青地摘花，可截断红藤。'
  }
  function snapshot(){
    const {status,tick,time,score,hp,turn,cursor,unit,held,dir,land,buds,cut,denied,faded,lost}=s
    return {status,score,target,hint:hint(),pattern,tick,time,turn,hp,maxHp:hearts,lost,
      cols:W,rows:H,home,cursor,unit,range:walk?steps:0,held,dir,repeatDelay:delay,repeatEvery:repeat,
      legal:cells.filter(available),waitCell:walk?unit:home,preview:predict(cursor),
      foes:s.enemies.map(e=>({id:e.serial,cell:e.route[e.at],next:future(e),remaining:e.route.length-1-e.at})),
      path:path.slice(),stride,lamps:s.lamps.map(o=>({...o})),cool:s.cool.map(o=>({...o})),
      life:road?lightLife:0,rest:road?rest:0,lit:road?cells.filter(k=>path.includes(k)&&k!==home&&s.lamps.some(o=>adj[o.cell].includes(k))):[],
      land:grow?land.slice():[],buds:buds.slice(),shadow:root.slice(0,s.front+1),
      vinePath:root.slice(),intent:grow?root[s.front+1]:null,cut,denied,faded,
      last:s.last?{...s.last,lit:s.last.lit.slice()}:null}
  }


  // 浮岛棋盘。缓存地貌、光照和棋盘底座，动态图层只从回合与时间读值。
  let c,backdrop
  const navy='#162039',mint='#2ce7ce',gold='#ffbd3e',red='#ff415e'
  const px=(x,y)=>480+(x-3)*(92+1.8*y),py=y=>132+y*78
  const cx=i=>px(X(i),Y(i)),cy=i=>py(Y(i))
  function grad(x,y,u,v,...colors){
    const g=c.createLinearGradient(x,y,u,v)
    colors.forEach((z,i)=>g.addColorStop(i/(colors.length-1),z))
    return g
  }
  function paint(fill,edge,t=1){
    if(fill){c.fillStyle=fill;c.fill()}
    if(edge){c.strokeStyle=edge;c.lineWidth=t;c.stroke()}
  }
  function trace(a){
    c.beginPath();c.moveTo(a[0],a[1])
    for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1])
  }
  function poly(f,...a){trace(a);c.closePath();paint(f)}
  function line(z,t,...a){trace(a);paint(null,z,t)}
  function rect(z,x,y,w,h){c.fillStyle=z;c.fillRect(x,y,w,h)}
  function dot(z,x,y,w,h=w,a=0,edge=null,t=1){
    c.beginPath();c.ellipse(x,y,w,h,a,0,TAU);paint(z,edge,t)
  }
  function arc(z,t,x,y,r,a=0,b=TAU){
    c.beginPath();c.arc(x,y,r,a,b);paint(null,z,t)
  }
  function glow(z,x,y,r,p=1){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,z);g.addColorStop(1,z+'00')
    c.save();c.globalAlpha*=p;rect(g,x-r,y-r,r*2,r*2);c.restore()
  }
  function star(z,x,y,r){
    poly(z,x,y-r,x+r*.25,y-r*.22,x+r*.85,y,x+r*.25,y+r*.22,x,y+r,x-r*.25,y+r*.22,x-r*.85,y,x-r*.25,y-r*.22)
  }
  function pine(x,y,scale,r){
    c.save();c.translate(x,y);c.scale(scale,scale)
    poly('#543e47',-6,0,0,-101,5,0)
    for(let i=0;i<5;i++){
      const h=-19-i*20,w=42-i*6
      poly('#163653',-w,h+7,-4,h-50,6,h-47,w,h+1,9,h-2,-2,h+6,-11,h+2)
      poly('#357691',-w,h+2,1,h-49,3,h-8,-12,h-1,-13,h-7)
      poly('#afd5e6',-w,h,1,h-52,w,h-3,6,h-12,-8,h-4,-11,h-9)
      poly('#fffae9',-w,h,1,h-52,w*.64,h-17,2,h-25,-12,h-12,-8,h-18)
      for(let j=0;j<8;j++)dot('#ffffffbf',r()*w*1.7-.85*w,h-10-r()*7,1+r()*2,.8)
    }
    c.restore()
  }
  function spire(x,y,w,h,r){
    c.save();c.translate(x,y)
    const stone=grad(0,-h,0,6,'#ffb455','#c85242','#692940')
    poly('#672841',-w,0,-.7*w,-h*.4,-w*.53,-h*.93,.32*w,-h,.77*w,-h*.72,w,0)
    poly(stone,-w,0,-.7*w,-h*.4,-w*.53,-h*.93,-.18*w,-h*.84,.14*w,-h*.68,.04*w,0)
    poly('#ffcb7e',-.53*w,-.93*h,w*.32,-h,.56*w,-h*.84,-.27*w,-h*.81)
    for(let j=0;j<8;j++){
      const t=-h*(.1+.7*r())
      line('#ffc97977',1+r()*4,-w*(.6+(t+h)/h*.31),t,-.14*w,t+4,.58*w,t-3)
    }
    c.restore()
  }
  function bamboo(x,y,scale,sign,r){
    c.save();c.translate(x,y);c.scale(sign*scale,scale)
    for(let j=0;j<3;j++){
      const u=j*19,v=-190+r()*89
      line('#133d3be8',5,u,0,u+13,v*.49,u+15,v)
      for(let i=0;i<6;i++){
        const h=v*(i+1)/6
        line('#13342d',7,u+8,h,u+15,h)
        const dx=i%2?1:-1
        line('#153c39',1.4,u+11,h,u+44*dx,h-18)
        for(let k=0;k<5;k++){
          const a=u+dx*(23+4*k),b=h-9-k*2
          dot(k%2?'#12372e':'#276354',a+dx*9,b+k*5-13,14+r()*8,2+r()*2,dx*(-.78+k*.41))
        }
      }
    }
    c.restore()
  }
  function temple(x,y,w){
    for(let i=0;i<4;i++){
      const a=w*(1-.14*i),b=y-w*i*.6
      rect('#233438',x-a*.51,b-w*.59,a*1.02,w*.65)
      for(let k=-1;k<=1;k++)rect('#f8c076',x+a*k*.31-1.5,b-w*.36,3,w*.22)
      poly('#152f35',x-a,b-w*.48,x-a*1.15,b-w*.75,x-a*.66,b-w*.64,x,b-w*1.01,x+a*.66,b-w*.64,x+a*1.15,b-w*.75,x+a,b-w*.48)
    }
    line('#142f2f',2,x,y-2.7*w,x,y-3.5*w)
  }
  function tower(x,y,w,h,r){
    const lamp=r()>.5?'#ff6494':'#5ce7fc'
    rect('#151a38',x,y,w,h)
    poly('#32355c',x,y,x+6,y-6,x+w+7,y-6,x+w,y)
    poly('#342247',x+w,y,x+w+7,y-6,x+w+7,y+h,x+w,y+h)
    rect(lamp,x+2,y,w-4,1.8)
    if(r()>.65){line('#9081ad',1,x+w*.7,y-4,x+w*.7,y-31);dot(lamp,x+w*.7,y-31,2)}
    for(let j=9;j<h;j+=9)for(let i=6;i<w-4;i+=7){
      rect(r()<.34?lamp+'c7':'#292e56',x+i,y+j,3.5,3)
    }
    if(w>45){rect(lamp,x+3,y+12,2.6,h*.42);glow(lamp,x+3,y+17,24,.55)}
  }
  function worldArt(){
    const r=random(712)
    const colors=city?['#16183e','#993877','#fb8260','#241944']:sand?['#bd475a','#ff9663','#ffda79','#b34249']:
      snow?['#287cb0','#89cde3','#ffedbf','#6886b3']:['#bac6b8','#e9dfc6','#fdf6d9','#879889']
    rect(grad(0,0,0,425,...colors),0,0,960,540)
    if(ink)for(let i=0;i<18500;i++)rect(r()>.4?'#41433719':'#ffffff32',r()*960,r()*540,.6+r()*2,r()*2)
    const sunX=city||ink?842:106,sunY=city?132:ink?81:sand?110:75
    glow(ink?'#ffb987':'#ffd979',sunX,sunY,city?155:198,ink?.66:.87)
    dot(ink?'#cd4738':city?'#fff289':'#fff8cf',sunX,sunY,ink?41:city?75:sand?65:44)
    if(city){
      for(let i=0;i<8;i++)rect('#b24274',sunX-74,sunY+i*8,151,1+i*.65)
      for(let i=0;i<130;i++)dot('#f5ffffab',r()*950,r()*130,.35+r())
      for(let x=-6;x<980;x+=28){
        const top=70+r()*135
        rect('#532759b8',x,top,34,360)
        for(let j=0;j<8;j++)rect('#ffa0b16c',x+5,top+9+j*8,18,1)
      }
      for(let i=-35;i<960;i+=44)tower(i,135+r()*139,35+r()*23,410,r)
      for(const x of [55,913]){
        const h=x===55?63:153
        poly('#382052',x-28,340,x-3,h,x+4,h,x+21,340)
        for(let j=0;j<3;j++){
          dot('#251339',x,h+56+j*12,22+j*7,8)
          dot('#7bfeff',x,h+54+j*12,19+j*7,3)
        }
        glow('#42f2f1',x,h+78,68,.42);dot('#ff5379',x,h,3)
      }
      for(let x=-28;x<960;x+=72)tower(x,362+137*r(),57+21*r(),203,r)
    }else{
      for(let layer=0;layer<3;layer++){
        for(let i=-100;i<1120;i+=68){
          const h=35+r()*120+layer*73,x=i+24*r(),w=80+r()*51
          if(sand){
            const tint=['#e9774a85','#b1413eaa','#842b45b8'][layer]
            poly(tint,x-w,h+169,x-w*.43,h+83,x-w*.28,h,x+w*.22,h-7,x+w*.42,h+62,x+w,h+195)
            line('#ffac6388',2,x-w*.32,h+19,x+w*.26,h+11)
          }else{
            const tint=(snow?['#739bbb97','#527b9ccd','#356085']:['#7185846b','#465f63a1','#263e42af'])[layer]
            const ridge=[x-w,h+166]
            for(let j=-22;j<=22;j++){
              const a=j/22,u=x+w*a,v=h+155*(ink?Math.pow(abs(a),1.8):abs(a))+(r()-.5)*14+sin(j*.88)*4
              ridge.push(u,v)
            }
            poly(tint,...ridge,x+w,h+229,x-w,h+229)
            if(snow){
              poly('#f1fcffdb',x-w*.54,h+90,x,h-6,x+w*.52,h+83,x+w*.21,h+53,x+w*.15,h+65,x,h+34,x-w*.31,h+66,x-w*.2,h+42)
              poly('#b2dbe990',x,h,x+w*.9,h+152,x+w*.6,h+134,x+w*.1,h+47)
            }else for(let j=0;j<22;j++){
              const t=r()-.5
              line('#f5f8dc40',.5+r()*3,x+t*w,h+abs(t)*98+9,x+t*w-14,h+122+r()*56)
            }
          }
        }
        const y=124+layer*84
        rect(grad(0,y-40,0,y+62,'#ffedc500',sand?'#ffcd7c85':ink?'#f6f2ddc9':'#ebfbff9c'),0,y-40,960,106)
      }
      if(ink){
        temple(77,245,27)
        for(let j=0;j<5;j++){
          const x=638+j*24,y=59-j*6
          line('#354145',2,x,y-4,x+8,y,x+15,y-7)
        }
      }
      if(sand)for(const x of [10,115,862,936])spire(x,422,44+r()*51,160+128*r(),r)
      if(!sand)for(let i=0;i<120;i++)dot(ink?'#f9f8e275':'#f7fff591',r()*960,110+r()*297,r()*90,1+r()*4)
      rect(grad(0,320,0,538,'#26374800',ink?'#344e47':snow?'#386689':'#803242'),0,310,960,230)
      for(let j=0;j<31;j++){
        const x=r()*960,y=340+208*r(),w=32+r()*75
        poly(ink?'#435653':snow?'#2e5174':'#8d373c',x-w,y+120,x-w*.7,y,x+w*.3,y-20,x+w,y+30,x+w,y+110)
        poly(ink?'#869383':snow?'#d9f2fa':'#ed9853',x-w*.7,y,x+w*.3,y-20,x+w,y+30,x+w*.18,y)
      }
      for(const j of [0,1]){
        const sign=j?-1:1,x=j?959:0
        if(snow)for(let i=0;i<6;i++)pine(x+sign*(10+r()*92),367+36*i,.55+r()*.9,r)
        if(ink)bamboo(x,550,1.46,sign,r)
        if(sand)for(let i=0;i<6;i++){
          const u=x+sign*(i*17),v=482+r()*57
          for(let k=0;k<11;k++){
            const a=k*PI/10
            poly(k%2?'#204047':'#316365',u,v,u+cos(a)*70,v-sin(a)*63,u+cos(a+.22)*33,v-sin(a+.22)*30)
          }
        }
      }
    }
  }
  function baseShape(inset,lift){
    const x=138+inset,y=79+inset+lift,b=498-inset+lift
    trace([x,y+21,x+20,y,940-x,y,960-x,y+21,980-x,b-20,960-x,b,x,b,x-20,b-20])
    c.closePath()
  }
  function tile(x,y,w,h,r=10){
    c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r)
  }
  function board(){
    const r=random(151)
    const edge=city?'#86baff':snow?'#b9ebff':sand?'#ffd885':'#eadbaf'
    const face=city?'#202344':snow?'#21445e':ink?'#28474a':'#704134'
    const base=city?'#0a1029':snow?'#112f45':ink?'#112b2c':'#4c2731'
    const plain=city?['#384273','#283055','#1b2047']:snow?['#afd5e7','#87b8d1','#719ebc']:
      ink?['#cad2b9','#acbaa9','#8ea095']:['#ffcf88','#e6a058','#cb7545']
    dot('#0c14385a',480,491,382,36)
    for(const y of [19,11,6,0]){
      baseShape(0,y)
      paint(y===0?face:y===11?edge:base,y?base:edge,y?3:4)
    }
    baseShape(7,0);paint(base,edge+'99',1.4)
    for(let i=0;i<12;i++){
      const x=168+i*56.7
      line(face,2.3,x,500,x+5,517)
      star(edge,x+27,508,4)
    }
    for(const i of cells){
      const x=cx(i),y=cy(i),w=87+1.8*Y(i)
      tile(x,y+6,w,71);paint(face)
      tile(x,y+4,w,71);paint(plain[2])
      tile(x,y,w,71)
      paint(grad(x-40,y-30,x+34,y+34,...plain),edge+'97',1.7)
      if(city){
        line('#668acf83',1.7,x-w/2+5,y-15,x-w/2+5,y-27,x-17,y-27)
        line('#89acfb77',2,x+17,y+28,x+w/2-6,y+28,x+w/2-6,y+18)
        for(let j=0;j<3;j++)rect('#7cc7ff6c',x-32+j*5,y+26,3,2)
      }else{
        for(let j=0;j<15;j++){
          const b=x+(r()-.5)*66,h=y+(r()-.5)*52
          if(snow)line('#ebffff5e',r()*1.7,b,h,b+r()*9-5,h+r()*5)
          else dot(ink?'#19393523':'#81282830',b,h,.6+2*r(),.4+r(),r())
        }
        if(snow&&r()<.6)poly('#ffffff34',x-34,y-31,x-8,y-31,x-24,y+28,x-39,y+28)
        if(ink&&r()<.57)dot(null,x+3,y,24,7,-.14,'#fff1cd55',1)
        if(sand)line('#ffe5a659',1.7,x-35,y-21,x-26,y-26,x+22,y-26)
      }
    }
    for(const i of [0,1])for(const j of [0,1]){
      const x=i?822+j*20:138-j*20,y=j?480:99
      dot(base,x,y,11,11,0,edge,2)
      star(edge,x,y,7)
    }
  }
  function setting(){
    if(!backdrop){
      const surface=typeof OffscreenCanvas==='function'?new OffscreenCanvas(960,540):c.canvas.ownerDocument.createElement('canvas')
      surface.width=960;surface.height=540
      const out=c
      try{
        c=surface.getContext('2d');c.lineJoin='round';c.lineCap='round'
        worldArt();board()
        backdrop=typeof surface.transferToImageBitmap==='function'?surface.transferToImageBitmap():surface
      }finally{c=out}
    }
    c.drawImage(backdrop,0,0)
    const r=random(41)
    for(let i=0;i<59;i++){
      const x=(i%2?850:0)+107*r()+sin(s.time*.6+i)*14
      const y=(r()*540+s.time*(10+r()*18)*(city?-1:1)%540+540)%540
      if(ink)dot('#a73c32cc',x,y,4,1.8,s.time+i)
      else if(city)line('#55ffff80',2,x,y,x,y+8)
      else if(snow)dot('#ffffffcf',x,y,1+r()*2)
      else star('#fff2b580',x,y,1+r()*4)
    }
  }

  function tint(k,z,edge,t=2){
    tile(cx(k),cy(k),83+1.8*Y(k),67,9)
    paint(z,edge,t)
  }
  function between(a,b,z,w){
    line(z,w,cx(a),cy(a),cx(b),cy(b))
  }
  function chevron(a,b,z,u=.5,size=8){
    const dx=cx(b)-cx(a),dy=cy(b)-cy(a)
    c.save();c.translate(cx(a)+dx*u,cy(a)+dy*u);c.rotate(Math.atan2(dy,dx))
    line(z,size*.62,-size*.58,-size,size*.5,0,-size*.58,size)
    c.restore()
  }
  function lanternPath(){
    for(const k of path)tint(k,'#483546','#ba8a69',1.7)
    for(let j=1;j<path.length;j++){
      const a=path[j-1],b=path[j]
      between(a,b,'#513143',37);between(a,b,'#ca9564',32);between(a,b,'#7a5050',25)
    }
    for(const k of path){
      const j=path.indexOf(k)
      if(j)chevron(path[j-1],k,'#ffd18a',.56,8)
      dot('#f1ba7f',cx(k),cy(k),6)
      if(s.lamps.some(o=>adj[o.cell].includes(k))&&k!==home){
        tint(k,'#ffc33a70','#ffce68',3);glow('#ffdc46',cx(k),cy(k),44,.7)
      }
    }
    const a=path[0]
    arc('#a282d9',5,cx(a),cy(a),24)
    for(const o of s.cool){
      tint(o.cell,'#22364986','#334253')
      dot('#253246',cx(o.cell),cy(o.cell),16)
      arc('#c9d4e7',4,cx(o.cell),cy(o.cell),12,-PI/2,-PI/2+TAU*o.ttl/rest)
    }
    if(available(s.cursor))for(const k of adj[s.cursor]){
      if(!path.includes(k)||k===home)continue
      tint(k,'#ffed964c','#fff4bc',3.2)
    }
  }
  function gardenPath(){
    for(const k of s.land)tint(k,'#0d887e','#8bf7d5')
    for(const k of s.land){
      const x=cx(k),y=cy(k)
      for(const j of adj[k])if(s.land.includes(j)&&k>j)between(j,k,'#3ac9aa',13)
      if(k===home)continue
      dot('#97f9c3',x-6,y-2,11,5,.54)
      dot('#e1ffe2',x+6,y-5,11,5,-.68)
      line('#8afab3',3,x,y+7,x,y-1)
    }
    c.save();c.setLineDash([4,10])
    for(let j=s.front+1;j<root.length;j++){
      between(root[j-1],root[j],'#45204c9e',7)
      between(root[j-1],root[j],'#ff7295',3)
    }
    c.restore()
    for(let j=0;j<=s.front;j++){
      const k=root[j]
      tint(k,'#592754','#c15081')
      if(j){
        const p=root[j-1]
        between(p,k,'#3c193f',21);between(p,k,'#ca3863',11);between(p,k,'#ff7887',3)
        c.save();c.translate((cx(p)+cx(k))/2,(cy(p)+cy(k))/2)
        c.rotate(Math.atan2(cy(k)-cy(p),cx(k)-cx(p)))
        for(const h of [1,-1])poly('#ff5d75',h*15,0,h*17,h*17,h*5,h*3)
        c.restore()
      }
      if(j>0&&!s.buds.includes(k))star('#f684a6',cx(k),cy(k),12)
    }
  }
  function shadow(x,y,n,scale=1){
    c.save();c.translate(x,y)
    const t=s.time*3+n,h=sin(t)*2.5
    c.scale(scale,scale)
    dot('#1619347a',0,16,26,8)
    c.translate(0,-3+h)
    for(const d of [-1,1]){
      c.save();c.scale(d,1)
      const u=sin(2*t)*4
      poly('#341937',12,-2,16,-18,32,-28+u,28,-8,36,-10,28,3,14,9)
      poly('#ac3673',13,-7,29,-23+u,21,-1)
      poly('#fc6777',19,-10,29,-23+u,23,-10)
      c.restore()
    }
    c.beginPath();c.moveTo(-24,3)
    c.bezierCurveTo(-24,-29,24,-30,24,1)
    c.quadraticCurveTo(26,11,23,19)
    c.quadraticCurveTo(14,12,11,20)
    c.quadraticCurveTo(3,25,-2,18)
    c.quadraticCurveTo(-12,24,-16,16)
    c.lineTo(-23,19);c.closePath()
    paint(grad(0,-28,0,23,'#d44786','#622050','#1a1330'),'#301535',3)
    dot('#210e33',0,3,20,12)
    for(const d of [-1,1]){
      glow('#ff244d',d*9,3,13,.9)
      dot('#ffb5a2',d*9,3,7,4.7,-d*.42)
      dot('#fff9d9',d*8,3,4,3,-d*.36)
    }
    star('#ff627f',0,-13,7)
    c.restore()
  }
  function bloom(k){
    const x=cx(k),y=cy(k)-1+sin(s.time*3+k)*2
    glow('#ffdc4c',x,y,40,.65)
    dot('#28755b',x-16,y+15,16,7,.6,navy,2.5)
    dot('#5dc376',x+16,y+15,16,7,-.6,navy,2.5)
    for(let j=0;j<2;j++)for(let i=0;i<6;i++){
      const a=PI*i/3+s.time*.22
      dot(j?gold:'#6c361e',x+cos(a)*12,y+sin(a)*12,j?10:12.5)
    }
    dot('#fff384',x,y,13,13,0,'#d4692e',2.6)
    star('#ffffff',x,y,12)
  }
  function seedling(k){
    const x=cx(k),y=cy(k),t=s.time*2
    c.save();c.translate(x,y)
    dot('#112b4285',0,19,30,10)
    dot('#ffb347',0,11,29,14,0,'#72452a',3)
    dot('#ffed91',0,8,25,11)
    glow('#fff273',0,-3,48,.86)
    c.translate(0,-6+sin(t)*2)
    for(const d of [-1,1]){
      dot('#16745b',d*11,-22,16,8,-d*.61,navy,2.5)
      dot('#81f294',d*12,-24,13,5,-d*.58)
    }
    c.beginPath();c.moveTo(0,-19)
    c.bezierCurveTo(34,-3,22,21,0,21);c.bezierCurveTo(-24,21,-31,-5,0,-19)
    paint(grad(0,-20,0,21,'#f5ffce','#b6eb68','#6ecc7c'),'#11504e',3.1)
    for(const d of [-1,1])dot('#103742',d*8,3,2.6,4.5)
    line('#165649',1.8,-3,7,0,9,3,7)
    dot('#ffffff',-6,-8,5,2.6,-.64)
    c.restore()
  }
  function life(){
    const x=cx(home),y=cy(home)+27
    tile(x,y,hearts*19+13,21,10)
    paint('#15243a','#ffda95',1.5)
    for(let j=0;j<hearts;j++){
      const u=x+19*(j-(hearts-1)/2)
      c.beginPath();c.moveTo(u,y+6.7)
      c.bezierCurveTo(u-15,y-3,u-5,y-11,u,y-4)
      c.bezierCurveTo(u+5,y-11,u+15,y-3,u,y+6.7)
      paint(j<s.hp?'#ff5167':'#566075',j<s.hp?'#ffded2':null,1)
    }
  }
  function guardian(x,y){
    c.save();c.translate(x,y)
    dot('#0e284967',0,20,29,10)
    const t=s.time*3
    c.translate(0,sin(t)*2-5)
    for(const d of [-1,1]){
      c.save();c.scale(d,1)
      poly('#123352',5,-8,24,-12,38,-16+sin(t*2)*5,33,5,24,13,18,13)
      poly('#84eadd',9,-6,24,-10,35,-12+sin(t*2)*5,28,4,14,9)
      dot('#ffb143',d*10,22,7,4,0,'#3a2f3d',2)
      c.restore()
    }
    dot(grad(0,-20,0,20,'#33efdc','#1289ae','#3e48a5'),0,1,25,23,0,'#0f2d49',3)
    poly('#074662',-26,-4,-27,-28,-8,-17,5,-16,27,-28,26,-2)
    poly('#8af6e4',-24,-5,-24,-22,-8,-15,9,-15,24,-22,24,-5)
    dot('#fafbdc',0,8,14,12)
    for(const d of [-1,1]){
      dot('#fff9dc',d*10,-1,13,15)
      dot('#152944',d*10,-1,7.5,8.5)
      dot('#42caff',d*10,2,5,4)
      dot('#ffffff',d*10-2,-4,3)
    }
    poly('#ff9a32',0,11,-6,4,0,1,6,4)
    poly('#ec8731',-13,-15,-16,-26,-6,-22,0,-32,6,-22,16,-26,13,-15)
    poly('#ffe37d',-12,-17,-14,-23,-6,-20,0,-30,6,-20,14,-23,12,-17)
    star('#fffaf1',0,-20,5)
    c.restore()
  }
  function lamp(o){
    const x=cx(o.cell),y=cy(o.cell)
    glow('#ffed58',x,y,42,.85)
    dot('#32262f73',x,y+19,26,7)
    tile(x,y-1,33,38,10)
    paint(grad(x-18,y,x+18,y,'#ff923d','#fff78d','#ff9d32'),'#713a2e',3)
    poly(navy,x-25,y-14,x,y-30,x+25,y-14,x+15,y-10,x-15,y-10)
    poly('#2fa994',x-20,y-15,x,y-27,x+20,y-15,x,y-18)
    dot(gold,x,y-29,4)
    star('#ffffff',x,y+2,14)
    line(navy,6,x-19,y+16,x+19,y+16)
    for(let j=0;j<o.ttl;j++)dot('#ffef70',x+12*(j-(o.ttl-1)*.5),y+24,5,5,0,navy,2.2)
  }
  function targetMark(k){
    const x=cx(k),y=cy(k),p=sin(s.time*5)
    tint(k,'#ef36534e','#ba2740',2.5)
    arc('#6a2339',9,x,y,23+p*2)
    arc('#ff5161',6,x,y,23+p*2)
    arc('#ffefba',1.6,x,y,19+p*2)
    for(let j=0;j<4;j++){
      const a=j*PI/2
      line('#ffe6ba',3,x+cos(a)*17,y+sin(a)*17,x+cos(a)*27,y+sin(a)*27)
    }
  }
  function tell(a,b){
    const dx=cx(b)-cx(a),dy=cy(b)-cy(a),d=Math.hypot(dx,dy)
    c.save();c.translate(cx(a),cy(a));c.rotate(Math.atan2(dy,dx))
    line('#822139',9,17,0,d-17,0)
    line('#ff4e5e',5,17,0,d-17,0)
    const t=29+((s.time*1.4)%1)*(d-53)
    line('#fff0cf',4,t-5,-7,t+2,0,t-5,7)
    poly('#7c243b',d-27,-11,d-8,0,d-27,11)
    poly('#ff4c52',d-25,-7,d-13,0,d-25,7)
    c.restore()
  }
  function marker(){
    const u=s.notice>0?sin(s.notice*50)*3:0
    const x=px(s.cx,s.cy)+u,y=py(s.cy)
    const edge=!s.valid&&s.notice?red:'#fffce5'
    const w=42+s.cy*.95,h=34
    for(const dx of [-1,1])for(const dy of [-1,1]){
      const a=x+dx*w,b=y+dy*h
      for(const [thickness,color] of [[10,navy],[6,edge]])line(color,thickness,a-dx*15,b,a,b,a,b-dy*15)
    }
    const yy=y-h-3+sin(s.time*4)*2
    trace([x-12,yy-7,x+12,yy-7,x,yy+5]);c.closePath();paint(gold,navy,2.5)
  }
  function along(from,via,to,f){
    const split=via!==null
    const a=split&&f>.5?via:from,b=split&&f<=.5?via:to
    const u=split?(f>.5?2*f-1:2*f):f
    return [cx(a)*(1-u)+cx(b)*u,cy(a)*(1-u)+cy(b)*u]
  }
  function actors(){
    if(road)lanternPath()
    if(grow)gardenPath()
    for(const i of cells){
      if(!available(i))continue
      const x=cx(i),y=cy(i)
      if(i===s.cursor)tint(i,'#ffed8063','#ffce50',3)
      if(i===s.unit)continue
      const filled=grow&&(s.buds.includes(i)||root.slice(1,s.front+1).includes(i))
      if(filled)tint(i,'#3fe9c133','#79ffdb',3)
      else{
        dot('#0e484a',x,y,10)
        dot('#66ffce',x,y,7)
        dot('#effff2',x-1,y-2,3)
      }
    }
    if(grow){
      const k=root[s.front+1]
      targetMark(k);tell(root[s.front],k)
      shadow(cx(root[0]),cy(root[0]),1)
      for(const i of s.buds)bloom(i)
    }else{
      for(const e of s.enemies){
        let prev=e.route[e.at]
        for(const k of future(e)){targetMark(k);tell(prev,k);prev=k}
      }
      if(road)for(const l of s.lamps)lamp(l)
    }
    if(walk)for(const e of s.enemies){
      const k=future(e)[0]
      if(available(k)&&s.unit!==k){dot('#0c4346',cx(k),cy(k),10);dot('#5effcf',cx(k),cy(k),7)}
    }
    if(!walk||s.unit!==home)seedling(home)
    const u=min(1,s.age/.24),f=1-(1-u)**3
    for(const e of s.enemies){
      const [x,y]=along(e.from,e.via,e.route[e.at],f)
      shadow(x,y-10*sin(u*PI),e.serial)
    }
    if(walk){
      const start=s.last?.from??s.unit
      const x=cx(start)*(1-f)+cx(s.unit)*f
      const y=cy(start)*(1-f)+cy(s.unit)*f-24*sin(u*PI)
      guardian(x,y)
    }
    life()
    marker()
  }
  function effects(){
    if(s.age>=.57)return
    const t=s.age/.57,a=Math.sqrt(t)
    for(const f of s.fx){
      const x=cx(f.cell),y=cy(f.cell)
      c.save();c.globalAlpha=1-t
      if(f.kind==='lift'){
        const v=min(1,t*3)
        const [u,w]=along(f.from,f.via,f.cell,v)
        shadow(u,w-46*t,0,1-a*.89)
      }else if(f.kind==='ray'){
        between(f.from,f.cell,'#ffb832',11);between(f.from,f.cell,'#fffac6',5)
      }else if(f.kind==='thorn'){
        between(f.from,f.cell,'#ff788a',8)
      }else{
        const z=f.kind==='hurt'||f.kind==='fade'?red:f.kind==='bloom'?gold:mint
        glow(z,x,y,61,.7)
        arc(z,4,x,y,12+43*a)
        for(let i=0;i<13;i++){
          const b=i*TAU/13+t,r=(36+i%3*14)*a
          star(i%2?z:'#ffffff',x+cos(b)*r,y+sin(b)*r-22*t,7-4*t)
        }
      }
      c.restore()
    }
  }
  function draw(ctx){
    c=ctx;c.save()
    try{
      c.beginPath();c.rect(0,0,960,540);c.clip()
      c.lineCap='round';c.lineJoin='round';c.globalAlpha=1
      setting();actors();effects()
    }finally{c.restore();c=null}
  }
  return {step,draw,reset,snapshot}
},
deck:function createScene(config){
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  if(engine!=='deck'||!['ink','dusk','neon','alpine'].includes(world)||
    !['flow','snap','weight'].includes(feel)||!['pulse','switch','sweep'].includes(pattern)||
    !['easy','normal','hard'].includes(difficulty)||![3,5,7].includes(target)||
    !Number.isInteger(seed)||seed<1||seed>9999)throw new TypeError('牌组配置有误')
  const {PI,min,max,sin,cos,floor,ceil}=Math, tau=2*PI
  const combo=pattern==='pulse',forge=pattern==='switch',cycle=pattern==='sweep'
  const [travel,initialDelay,repeat]=({flow:[9,23,14],snap:[4,14,8],weight:[16,31,21]})[feel]
  const [initialEnergy,baseLight,seconds]=({
    easy:[3,5,28+15*target],normal:[2,6,18+11*target],hard:[1,7,12+8*target]
  })[difficulty]
  const cap=5
  // 牌名、花色、消耗、回能、灯光。前六张是本局的起始牌。
  const types=[
    ['苔鹿',0,0,2,0],['露芽',0,0,1,1],
    ['潮鲸',1,1,0,2],['月贝',1,0,0,1],
    ['日隼',2,2,0,3],['星焰',2,3,0,5],
    ['森冠',0,0,3,1],['白鲲',1,1,0,4],['金羽',2,2,0,6]
  ].map(([name,suit,cost,gain,light],kind)=>({kind,name,suit,cost,gain,light,rare:kind>=6}))
  function hash(n){
    let x=seed+Math.imul(n+1,0x9e3779b9)
    x=Math.imul(x^(x>>>16),0x7feb352d)
    x=Math.imul(x^(x>>>15),0x846ca68b)
    return (x^(x>>>16))>>>0
  }
  function shuffled(list,salt){
    for(let i=list.length-1;i>0;i--){
      const j=hash(i+salt)%(i+1),temp=list[j]
      list[j]=list[i];list[i]=temp
    }
    return list
  }
  let s
  function fresh(kind){return {...types[kind],id:++s.uid}}
  function reset(){
    s={status:'playing',time:0,remaining:seconds,phase:'play',selected:1,score:0,light:0,
      energy:initialEnergy,chain:0,chains:0,refunds:0,bursts:0,bonus:0,generated:0,
      uid:0,hand:[],pile:[],discard:[],offers:[],recycle:false,add:false,
      resting:-1,denied:0,
      plays:0,spent:0,recovered:0,shuffles:0,additions:0,swaps:0,
      event:'',serial:0,age:10,last:null,overflow:0,arrow:0,held:0,
      down:false,up:false,action:false,move:0,pending:false,loc:1,start:1}
    const originals=types.slice(0,6).map(v=>fresh(v.kind))
    s.hand=shuffled([originals[0],originals[2],originals[4]],10)
    s.pile=shuffled([originals[1],originals[3],originals[5]],20)
    s.selected=s.loc=s.start=s.hand.findIndex(card=>card.suit===0)
  }
  reset()
  const need=()=>baseLight+(difficulty==='easy'?0:hash(300+min(s.score,target-1))%2)
  function drawOne(){
    if(!s.pile.length){
      s.pile=shuffled(s.discard,50+ ++s.shuffles*17)
      s.discard=[]
    }
    return s.pile.shift()
  }
  function projection(card,force=s.recycle){
    const {suit,cost,gain,light}=card
    if(force||cost>s.energy){
      return {recycle:true,cost:0,gain:min(1,cap-s.energy),light:0,bonus:0,chain:0,refund:0}
    }
    let chain=0,bonus=0,refund=0
    if(combo){
      if(suit===0)chain=1
      if(suit===1&&s.chain===1){chain=2;bonus=1}
      if(suit===2&&s.chain===2){chain=3;bonus=3}
    }
    if(cycle&&cost>0){
      if(s.energy===cap)bonus=3
      if(s.energy===cost)refund=2
    }
    return {recycle:false,cost,gain:min(gain,cap-s.energy+cost),light:light+bonus,bonus,chain,refund}
  }
  function offerList(){
    const deck=[...s.hand,...s.pile,...s.discard]
    const options=[6,7,8].map(kind=>{
      const card=types[kind]
      const old=deck.find(v=>v.kind===card.suit*2)||deck.find(v=>v.kind===card.suit*2+1)
      return {...card,replace:old?{id:old.id,name:old.name}:null}
    })
    return shuffled(options,410+s.score*7)
  }
  function record(event,card,details){
    s.event=event;s.age=0;s.serial++
    s.last={event,id:card.id,kind:card.kind,name:card.name,slot:s.selected,...details}
  }
  function choose(){
    const pick=s.offers[s.selected],newCard=fresh(pick.kind)
    const remove=s.add?null:pick.replace
    const slot=remove?s.hand.findIndex(card=>card.id===remove.id):-1
    // 换走手中的卡就原位入手。其余情况让新牌立即上手，被挤出的牌放回抽牌堆底。
    if(slot<0){
      if(remove){
        s.pile=s.pile.filter(card=>card.id!==remove.id)
        s.discard=s.discard.filter(card=>card.id!==remove.id)
      }
      s.pile.push(s.hand[s.selected])
      s.hand[s.selected]=newCard
    }else{
      s.selected=slot;s.hand[slot]=newCard
    }
    if(remove)s.swaps++
    else s.additions++
    s.start=s.loc=s.selected
    s.offers=[];s.add=false;s.phase='play';s.resting=-1
    record(remove?'swap':'add',newCard,{removedId:remove?.id??null,removed:remove?.name??null})
  }
  function use(){
    if(s.phase==='draft'){choose();return}
    const i=s.selected
    // 补入的牌先留在这一格明示。只有消耗另一张手牌，才会使上次补入的牌可用。
    if(s.resting===i){s.denied++;return}
    const card=s.hand[i],p=projection(card)
    s.energy+=p.gain+p.refund-p.cost
    s.spent+=p.cost;s.recovered+=p.gain+p.refund
    s.light+=p.light;s.generated+=p.light;s.bonus+=p.bonus
    if(p.chain===3)s.chains++
    if(p.refund)s.refunds++
    if(cycle&&p.bonus)s.bursts++
    s.chain=p.chain===3?0:p.chain
    s.plays++;s.recycle=false
    const goal=need()
    const lit=s.light>=goal
    if(lit){
      s.light-=goal;s.score++
      // 一张牌最多点亮一盏，溢出部分最多储存到下一盏还差一点。
      const excess=max(0,s.light-need()+1)
      s.overflow+=excess;s.light-=excess
    }
    // 抽牌先于弃置，保证刚打出的牌不会在同一手回到原位。
    s.hand[i]=drawOne()
    s.resting=difficulty==='easy'?-1:i
    s.discard.push(card)
    record(p.recycle?'recycle':lit?'lit':'play',card,{...p,goal,lit,drawn:s.hand[i].id})
    if(s.score>=target){s.status='won';return}
    if(lit&&(forge||s.score%2===0)){
      s.phase='draft';s.resting=-1;s.offers=offerList()
    }
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    s.time+=dt;s.age+=dt;s.remaining=max(0,seconds-s.time)
    if(s.remaining<1e-8){
      s.remaining=0;s.status='lost';s.pending=false;s.event='closed';s.serial++;s.age=0
      s.last={event:'closed'};return
    }
    const dx=Number(!!input.right)-Number(!!input.left)
    if(dx!==s.arrow){s.held=0;s.arrow=dx}
    if(dx){
      const n=s.held++
      if(n===0||n>=initialDelay&&(n-initialDelay)%repeat===0){
        s.start=s.loc;s.selected=(s.selected+dx+3)%3;s.move=travel;s.pending=false
      }
    }
    if(!!input.up!==!!input.down&&((input.down&&!s.down)||(input.up&&!s.up))){
      if(s.phase==='draft')s.add=!!input.down
      else s.recycle=!!input.down
    }
    s.up=!!input.up;s.down=!!input.down
    if(s.move>0){
      s.move--
      const t=1-s.move/travel
      const ease=feel==='weight'?t*t*(3-2*t):1-(1-t)**2
      s.loc=s.start+(s.selected-s.start)*ease
    }
    if(input.action&&!s.action)s.pending=true
    s.action=!!input.action
    if(!s.move&&s.pending){s.pending=false;use()}
  }
  function hint(){
    if(s.status==='won')return '星灯全亮了'
    if(s.status==='lost')return '天亮了，还差'+(target-s.score)+'盏'
    if(s.phase==='draft'){
      const old=s.offers[s.selected].replace
      if(!old)return '同色已升级，确认加牌'
      return s.add?'确认加牌，↑改为替换':'确认换走'+old.name+'，↓改为加牌'
    }
    if(s.resting===s.selected){
      if(s.last?.refund&&s.age<1.1)return '已返2能量，左右换牌'
      if(s.event==='lit'&&s.age<1.1)return '已点亮，左右换牌'
      return '左右换牌，另出一张后解锁'
    }
    const card=s.hand[s.selected],p=projection(card)
    if(s.recycle)return '确认回收换能，↑恢复出牌'
    if(s.age<.85&&s.last?.slot===s.selected&&s.last.refund)return '刚好用完，已返还2能量'
    if(p.recycle)return '能量不足，确认回收换能'
    if(!s.plays)return '左右选牌，确认出牌点灯'
    if(s.age<1&&s.last?.slot===s.selected){
      if(s.event==='swap')return s.last.name+'已替换'+s.last.removed
      if(s.event==='add')return s.last.name+'已加入牌组'
      if(s.event==='lit')return '点亮一盏，余光留给下一盏'
    }
    if(p.bonus)return '灯光已含'+p.bonus+'点奖励'
    if(p.refund)return '用尽能量，返还2点'
    if(combo&&s.chain)return s.chain===1?'接蓝牌多得1灯光':'接红牌多得3灯光'
    if(cycle&&s.energy===cap)return '能量已满，耗能牌多3灯光'
    return '左上是耗能，↓可回收换能'
  }
  function snapshot(){
    const {status,phase,time,score,remaining,energy,light,generated,selected,move,pending,
      chain,chains,bonus,refunds,bursts,serial,age,plays,spent,recovered,shuffles,swaps,additions,event}=s
    const hand=s.hand.map((card,i)=>({...card,playable:i!==s.resting,
      preview:i===s.resting?{cost:0,gain:0,light:0,bonus:0,refund:0,chain:0,recycle:false,blocked:true}:projection(card)}))
    const offers=s.offers.map(card=>({...card,replace:card.replace&&{...card.replace}}))
    return {status,score,target,hint:hint(),phase,pattern,world,feel,difficulty,seed,time,remaining,seconds,
      energy,cap,initialEnergy,light,need:need(),overflow:s.overflow,generated,spent,recovered,chain,chains,bonus,refunds,bursts,
      selected,move,pending,travel,repeat,initialDelay,plays,serial,event,age,last:s.last&&{...s.last},
      recycle:s.recycle,add:s.add,resting:s.resting,denied:s.denied,hand,offers,shuffles,swaps,additions,
      deckSize:s.hand.length+s.pile.length+s.discard.length,
      drawPile:s.pile.map(c=>({...c})),discard:s.discard.map(c=>({...c}))}
  }

  let c,back
  const ice=world==='alpine',hot=world==='dusk',city=world==='neon'
  const paper='#fff5cf',dark='#0d1830',gold='#ffce67'
  const X=i=>199+i*281
  const palettes=[
    ['#083c3d','#147558','#56dfa4','#bcff9e','#efef92'],
    ['#102964','#2951bb','#52ceff','#a4f4ff','#d0d9ff'],
    ['#711c42','#be304b','#ff773c','#ffb563','#ffef9e']
  ]
  function tint(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    return g
  }
  function fill(f,b,w=2){
    if(f){c.fillStyle=f;c.fill()}
    if(b){c.lineWidth=w;c.strokeStyle=b;c.stroke()}
  }
  function box(f,x,y,w,h,r=0,b,z){
    if(!r&&!b){c.fillStyle=f;c.fillRect(x,y,w,h);return}
    c.beginPath();c.roundRect(x,y,w,h,r);fill(f,b,z)
  }
  function dot(f,x,y,r,h=r,b,w){
    c.beginPath();c.ellipse(x,y,r,h,0,0,tau);fill(f,b,w)
  }
  function path(...p){
    c.beginPath();c.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
  }
  function poly(f,...p){path(...p);c.closePath();fill(f)}
  function line(f,w,...p){path(...p);fill(null,f,w)}
  function arc(f,w,x,y,r,a,b){c.beginPath();c.arc(x,y,r,a,b);fill(null,f,w)}
  function curve(f,w,a,b,x,y,u,v){
    c.beginPath();c.moveTo(a,b);c.quadraticCurveTo(x,y,u,v);fill(null,f,w)
  }
  function group(x,y,k,r,fn){
    c.save();c.translate(x,y);c.scale(k,k);c.rotate(r);fn();c.restore()
  }
  function label(value,x,y,size,f=paper,width=245){
    c.font='bold '+size+'px "Microsoft YaHei UI","PingFang SC",system-ui,sans-serif'
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=f
    c.fillText(String(value),x,y,width)
  }
  function twinkle(x,y,r,f=paper){
    poly(f,x,y-r,x+r*.22,y-r*.23,x+r*.82,y,x+r*.22,y+r*.23,x,y+r,x-r*.22,y+r*.23,x-r*.82,y,x-r*.22,y-r*.23)
  }
  function gem(x,y,k,f){
    poly(f,x-k,y,x,y-k*1.38,x+k,y,x,y+k*1.38)
    poly('#ffffff80',x-k,y,x,y-k*1.38,x,y)
    poly('#32093444',x+k,y,x,y+k*1.38,x,y)
  }
  function glow(x,y,r,f){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,f);g.addColorStop(1,f.slice(0,7)+'00');dot(g,x,y,r)
  }
  function bolt(x,y,k=1){
    group(x,y,k,0,()=>{
      poly('#70daff',-2,-19,13,-19,4,-3,14,-3,-8,21,-3,4,-13,4)
      poly('#e5fbff',-1,-19,6,-19,-2,-1,10,-1,-7,17,-2,3,-10,3)
    })
  }
  function lantern(x,y,k){
    group(x,y,k,0,()=>{
      line(gold,3,0,-26,0,25)
      poly('#fea630',-16,-10,0,-22,16,-10,16,10,0,22,-16,10)
      poly('#fff1ad',0,-17,11,-8,11,9,0,17,-11,9,-11,-8)
      twinkle(0,0,11,'#ff9125')
      line('#f37323',3,-11,-17,11,-17);line('#f37323',3,-11,17,11,17)
    })
  }
  function fir(x,y,k,col){
    group(x,y,k,0,()=>{
      box(col,-4,-64,8,64)
      for(let i=0;i<3;i++){
        const a=37-i*7,b=-12-24*i
        poly(col,-a,b,0,b-56,a,b)
        poly('#c3e5ffba',-a*.75,b-13,0,b-56,a*.65,b-18,4,b-29,-6,b-21,-7,b-31)
      }
    })
  }
  const rnd=i=>(hash(5200+i)%10000)/10000
  function worldArt(){
    const sky=ice?['#182454','#4f7bb9','#deebec','#3b5482']:
      hot?['#542759','#e76b54','#ffcd72','#923d48']:
      city?['#171343','#60229b','#fc55a2','#381255']:['#194660','#578786','#ebebca','#1c5256']
    box(tint(0,330,...sky),0,0,960,540)
    const sx=city?736:hot?656:ice?358:243,sy=96
    glow(sx,sy,180,hot?'#ffe27bd3':'#f4eff875')
    dot(hot?'#fff5c2':city?'#fda0c3':ice?'#eef9ff':'#ffd9a4',sx,sy,52)
    dot(null,sx,sy,64,64,'#ffecaf88',1.8)
    if(ice){
      for(let j=0;j<3;j++){
        c.beginPath();c.moveTo(-10,j*24)
        c.bezierCurveTo(295,146,639,-127,971,76+20*j)
        c.lineTo(970,113+26*j)
        c.bezierCurveTo(632,-61,333,181,-10,13+j*37)
        fill(j%2?'#4aead946':'#9effbc28')
      }
      for(let i=0;i<10;i++){
        const x=i*118-64,y=56+100*rnd(i+8)
        poly('#335287',x-141,282,x,y,x+142,282)
        poly('#6e91c7',x,y,x+142,282,x+8,248,x+21,210)
        poly('#d9effb',x-76,y+(282-y)*.54,x,y,x+70,y+(282-y)*.5,x+13,y+52,x+19,y+82,x-13,y+35,x-26,y+79,x-34,y+65)
      }
      for(let i=0;i<45;i++)fir(i*23,301+rnd(i+52)*22,.6+rnd(i+117)*.93,'#152e53')
    }else if(hot){
      for(let i=0;i<7;i++){
        const x=i*177,y=93+68*rnd(i+113)
        poly('#b3494d',x-81,310,x-3,y,x+147,310)
        poly('#ffab54',x-81,310,x-3,y,x+12,310)
        poly('#ffe78e',x-10,y+22,x-3,y,x+16,y+22)
      }
      for(let i=0;i<7;i++)dot(i%2?'#ffb15a':'#e47643',i*179,287,215,60+51*rnd(i+29))
      for(const x of [55,921]){
        box('#742f3e',x-16,115,32,214)
        box('#9a4c44',x-16,115,11,214)
        for(let i=0;i<4;i++)box(i%2?'#ffc965':'#733440',x-21,109+i*9,42,10,3)
        poly('#853b41',x-20,108,x,64,x+20,108)
        gem(x,94,6,gold)
      }
    }else if(city){
      for(let i=0;i<6;i++)box('#8d41ae',sx-51,sy+4+8*i,102,2+i*.7)
      for(let i=0;i<23;i++){
        const x=i*46-12,y=47+floor(rnd(191+i)*146),w=32+rnd(i+85)*31
        const edge=i%3?'#23f9ec':'#ff84dd'
        box('#281e59',x,y,w,340)
        line(edge,2,x,y,x+w,y,x+w,y+119)
        box('#c047e8',x+8,y-19,3,19)
        for(let j=0;j<14;j++)if(rnd(i*28+j)>.32)box(edge,x+6,y+9+j*14,w*.58,3)
      }
      for(const edge of ['#f96de9','#79f8ff']){
        const r=edge==='#f96de9'?459:449
        arc(edge,4,480,414,r,PI,tau)
      }
    }else{
      for(let j=0;j<3;j++)for(let i=0;i<10;i++){
        const x=121*i-130+48*j,y=55+47*j+72*rnd(32*j+i)
        c.beginPath();c.moveTo(x-128,310)
        c.bezierCurveTo(x-29,211,x-77,y+12,x-6,y)
        c.bezierCurveTo(x+48,y-10,x+26,207,x+113,310)
        fill(tint(y,142,['#316169','#244a52','#153947'][j],'#bed5c1'))
      }
      const x=824
      line(dark,5,x,47,x,118)
      for(let i=0;i<4;i++){
        const w=29+i*9,y=75+29*i
        box('#103447',x-w*.62,y,w*1.24,32)
        poly('#103447',x-w,y-5,x-14,y-4,x,y-19,x+12,y-4,x+w,y-5,x+w-7,y+6,x-w+8,y+6)
        box('#ffcb82',x-4,y+7,8,11,1)
      }
      for(let i=0;i<11;i++){
        const x=72+i*38,y=46+35*sin(i*.37)
        curve('#0a3844',2.4,x-12,y-7,x-2,y-9,x,y)
        curve('#0a3844',2.4,x,y,x+5,y-10,x+13,y-6)
      }
    }
    box(tint(155,195,'#11122e00','#1416329e','#0c1027ee'),0,155,960,385)
    for(let i=0;i<81;i++)twinkle(rnd(620+i)*960,rnd(860+i)*139,1+2*rnd(440+i),'#ffe688ac')
    dot('#090f2688',480,462,761,169,'#e7be7259',3)
    for(let i=0;i<5;i++)dot(null,480,462,705-i*51,153-i*7,'#f9d78a27',2)
    for(let i=0;i<42;i++)line('#eccd8a24',1,480,462,480+690*cos(i*tau/42),462+152*sin(i*tau/42))
  }
  function background(){
    if(!back&&typeof OffscreenCanvas==='function'){
      const off=new OffscreenCanvas(960,540),ctx=off.getContext('2d')
      if(ctx){
        const main=c;c=ctx;c.lineCap='round';c.lineJoin='round'
        try{worldArt();back=off}finally{c=main}
      }
    }
    if(back)c.drawImage(back,0,0)
    else worldArt()
    for(let i=0;i<26;i++){
      const x=rnd(i+711)*960+12*sin(s.time*.74+i),y=(rnd(i+912)*530+s.time*(ice?17:-11)+5290)%529
      if(ice)dot('#efffffad',x,y,1.2+(i%3))
      else if(hot&&i%4===1)lantern(x,y,.34)
      else if(city)line('#77eaff8c',1.6,x,y,x+10,y-7)
      else twinkle(x,y,2+2*sin(s.time*2.4+i),'#fff7c4')
    }
  }
  // 六幅主图与三张进阶牌共用切面、星光和金箔边线。
  function deer(rare){
    const fur=rare?'#fff4cb':'#fbbb65'
    for(const side of [-1,1]){
      c.save();c.scale(side,1)
      line('#583324',9,14,-12,42,-39,55,-74)
      line('#ffe59e',5,14,-12,42,-39,55,-74)
      line('#ffedb2',5,43,-41,33,-62,33,-82)
      line('#ffedb2',5,48,-52,69,-56,82,-70)
      line('#ffedb2',4,34,-65,19,-74)
      for(const [x,y] of [[33,-82],[56,-76],[82,-70],[19,-74]])twinkle(x,y,rare?9:6)
      poly(fur,23,-14,66,-29,59,-5,31,9)
      poly('#b67550',29,-10,57,-21,48,-4,35,3)
      c.restore()
    }
    poly('#995642',-17,17,-48,76,46,76,18,15)
    poly(fur,0,11,-34,67,29,72,19,20)
    poly(fur,-35,-17,-7,-33,12,-31,36,-12,30,22,8,49,-9,49,-33,19)
    poly('#fff0cb',0,6,15,-11,34,-11,29,21,8,50,-7,50,-28,26,-35,-12,-16,-10)
    poly('#c88048',-17,-16,13,-17,0,15)
    for(const side of [-1,1]){
      dot(dark,side*19,7,4.8,7)
      dot('#fff',side*19-1,5,1.5)
      dot('#f79768',side*23,18,6,3)
    }
    poly('#402b32',-9,31,0,25,9,31,0,37)
    gem(0,-23,10,rare?'#38fff2':'#1b936a')
    if(rare)poly(gold,-29,-43,-23,-68,-11,-55,0,-79,12,-55,24,-68,29,-43)
  }
  function sprout(){
    const sway=3*sin(s.time*1.8)
    for(const [x,y,k,r] of [[-14,2,1,-.74],[9,-14,1.12,.8],[6,14,.62,1.1]]){
      group(x,y,k,r+sway*.019,()=>{
        poly('#dfff92',0,0,-28,-28,-21,-64,0,-84,25,-58,29,-30)
        poly('#51c889',0,0,-26,-30,-18,-61,0,-84)
        poly('#8edd54',0,0,5,-58,21,-36)
        line(paper,3,0,0,0,-63)
        line(paper,2,-16,-48,0,-31,17,-51)
      })
    }
    curve('#fbffd9',6,-8,48,-14,4,13,-35)
    poly('#bd7035',-51,33,50,33,28,73,-26,73)
    box('#ffcb61',-57,20,114,20,8,'#873e25',3)
    gem(0,34,12,'#3eeec7')
    twinkle(-58,-45,12);twinkle(50,-69,9)
  }
  function whale(rare){
    const body=rare?'#e2fbff':'#7edbf7'
    group(-2,0,1,-.14,()=>{
      poly(body,28,2,62,2,85,-34,95,-32,77,12,48,24)
      poly(body,82,-29,58,-34,49,-61,72,-55,86,-43,108,-66,103,-42,90,-29)
      c.beginPath();c.moveTo(-95,-8)
      c.bezierCurveTo(-99,-61,-9,-65,30,-24)
      c.quadraticCurveTo(49,-5,78,-5)
      c.bezierCurveTo(60,44,-42,68,-86,25)
      c.quadraticCurveTo(-98,11,-95,-8)
      fill(body,dark,3)
      c.beginPath();c.moveTo(-95,0)
      c.quadraticCurveTo(-22,35,61,8);c.quadraticCurveTo(31,48,-39,46)
      c.quadraticCurveTo(-89,40,-95,0);fill('#fffae3')
      for(let i=0;i<5;i++)curve('#80bcd2',1.6,-79+i*10,10+i*2,-78+i*12,24+i*3,-67+i*13,32+i*3)
      dot('#102248',-55,-11,6.5);dot('#fff',-57,-14,2.3)
      dot('#f8adb9',-52,1,8,4)
      poly(rare?'#ffce79':'#3982d4',-17,1,9,-3,44,42,10,33)
      poly(rare?'#fff8d5':'#64befd',-17,1,17,28,44,42,10,33)
      for(let i=0;i<5;i++)twinkle(-31+i*14,-22+1.2*i*i,6-i*.54,rare?'#598fe8':'#e4ffff')
      for(let i=0;i<4;i++)dot(null,-66+i*19,-61-8*sin(s.time+i*2),3+i%2*3,3+i%2*3,'#caffff',2)
      if(rare)gem(-12,-46,16,gold)
    })
  }
  function shell(){
    for(let i=-3;i<=3;i++){
      group(0,38,1,i*.34,()=>{
        dot(i%2?'#9bbeff':'#a9f3ff',0,-54,21,52,'#214d9c',2)
        poly('#4074c3',-14,-71,0,-16,8,-72,0,-36)
      })
    }
    dot('#38578f',0,39,81,26,paper,4)
    dot('#c984d8',0,9,32,32,'#f8f0ff',3)
    dot('#ebebff',-3,2,29);dot('#fff',-11,-10,12)
    twinkle(-24,-21,15)
    for(let i=-3;i<=3;i++)gem(i*18,63-1.4*i*i,6,gold)
  }
  function bird(rare){
    const plume=rare?'#fff0a1':'#ffb138'
    for(const side of [-1,1]){
      c.save();c.scale(side,1)
      const rise=6*sin(s.time*2)
      for(let i=0;i<4;i++){
        const x=104-i*6,y=-79+26*i+rise
        poly(i%2?'#ff6531':plume,4,26,34,-33+i*9,x,y,x-13,y+28,25,32+i*4)
        line('#fff3c9',2,32,3+i*8,x-4,y+5)
      }
      poly('#ff832e',0,18,43,70,8,56)
      c.restore()
    }
    poly('#ec5c2a',-24,0,-18,30,0,70,23,32,25,-13)
    poly(paper,-16,8,13,3,0,44)
    poly(rare?gold:paper,-23,-29,-3,-44,18,-38,32,-17,16,10,-3,16,-25,2)
    poly('#fff8c7',-5,-40,7,-69,5,-39,37,-58,17,-31)
    poly('#ffb93c',-41,-13,-14,-25,-18,-4)
    dot(dark,-9,-21,5);dot('#fff',-10,-23,1.5)
    gem(0,23,10,'#d74d39')
    if(rare){gem(0,-65,12,paper);gem(63,-44,9,paper);gem(-63,-44,9,paper)}
  }
  function spark(){
    for(let i=0;i<4;i++)group(0,-14,1,PI/4+i*PI/2,()=>gem(0,-51,13,'#ffac57'))
    group(0,-14,1,s.time*.28,()=>{
      twinkle(0,0,78,'#ffb632');twinkle(0,0,60,'#fffbd3')
      gem(0,0,20,'#ff693e')
    })
    line(gold,6,-34,31,0,49,34,31)
    line(paper,4,-31,43,0,60,31,43)
    gem(0,60,9,gold)
  }
  function portrait(card){
    const [deep,mid,lite,shine]=palettes[card.suit]
    box(tint(-139,226,deep,mid,deep),-124,-143,248,284)
    const bright=card.rare?gold:shine
    dot(lite+'57',0,-42,89)
    dot(null,0,-42,97,97,bright+'9a',2)
    for(let j=0;j<18;j++){
      const a=j*PI/9-.4
      poly(bright+'33',0,-42,143*cos(a),-42+143*sin(a),132*cos(a+.079),-42+132*sin(a+.079))
    }
    glow(0,-42,92,lite+'a2')
    for(let i=0;i<15;i++){
      const a=i*2.35,r=70+26*rnd(743+i*7)
      twinkle(r*cos(a),-39+sin(a)*r,2.9+2*sin(i+s.time*1.6),paper)
    }
    group(0,-34+2*sin(s.time*1.6+card.kind),1,0,()=>{
      if(card.kind===1)sprout()
      else if(card.kind===3)shell()
      else if(card.kind===5)spark()
      else if(card.suit===0)deer(card.rare)
      else if(card.suit===1)whale(card.rare)
      else bird(card.rare)
    })
    for(const d of [-1,1]){
      c.save();c.scale(d,1)
      for(let i=0;i<5;i++){
        const x=65+i*14,h=i*i*3
        if(!card.suit)poly(i%2?mid:'#389a67',x-18,52,x-29,10-h,x+3,27-h,x+14,10-h,x+20,51)
        else if(card.suit===1)dot(i%2?'#386cc3':'#4d8ae1',x+12,55-h*.36,34,29)
        else poly(i%2?mid:'#fb803b',x-23,53,x-20,28,x-13,34-h,x-3,5-h,x+19,49)
      }
      line('#ffc97aa6',2,48,41,98,10,113,-21)
      c.restore()
    }
    box(tint(9,60,deep+'00',deep),-124,9,248,61)
    box(deep,-124,69,248,90)
  }
  function face(card,index){
    const draft=s.phase==='draft',p=draft?card:projection(card)
    const selected=s.selected===index,intensity=max(0,1-Math.abs(s.loc-index))
    const [deep,mid,lite,shine]=palettes[card.suit]
    const turn=s.last?.slot===index||draft?max(0,1-s.age/.38):0
    const y=332-intensity*17+sin(s.time*1.9+index*1.4)*1.7+15*turn
    const size=1+.039*intensity-.09*turn
    const sleeping=index===s.resting
    const edge=selected?gold:card.rare?'#fee395':shine
    group(X(index),y,size,(index-1)*.041*(1-intensity),()=>{
      if(selected){
        glow(0,4,203,'#ffbe47ce')
        box(gold,-131,-148,262,296,24,dark,3)
      }
      box('#070e22b0',-127,-131,254,286,22)
      box(tint(-141,289,selected?'#fff4a9':edge,selected?'#ffa52b':mid,edge),-126,-143,252,286,21,dark,4)
      box(deep,-119,-136,238,272,16,selected?'#fffae1':paper,2.2)
      c.save();c.beginPath();c.roundRect(-116,-133,232,266,14);c.clip()
      portrait(card)
      c.restore()
      line(edge,2,-90,79,90,79)
      for(const d of [-1,1]){
        line(edge,1.7,d*66,54,d*86,54,d*108,38,d*108,-40)
        gem(d*67,54,5,edge)
        line(edge,2,d*88,127,d*109,108,d*109,86)
        gem(d*108,79,4,edge)
      }
      // 金色选框与上提动画独立于牌色，低能量时仍能辨认原来的牌。
      if(selected){
        line('#fff4c6',4,-50,-142,50,-142)
        poly('#ffdb69',-24,-143,0,-117,24,-143)
        line(dark,4,-9,-139,0,-129,9,-139)
      }
      box('#0c2343',-113,-130,74,49,14,'#86e3ff',2)
      bolt(-94,-106,.82);label(card.cost,-63,-106,34,'#e1fcff')
      if(card.rare&&!p.bonus&&!p.refund){
        dot('#833d25',87,-104,21,21,gold,3)
        twinkle(87,-104,18,gold)
      }else if(!draft&&(p.bonus||p.refund)){
        box('#ffdf83',45,-129,67,45,13,dark,2)
        label('+'+(p.bonus||p.refund),78,-106,29,dark)
      }
      label(card.name,0,55,34,card.rare?'#ffdf81':'#fffae7')
      const energy=p.gain+(p.refund||0)
      if(sleeping){
        box('#0a112c79',-116,-133,232,207,13)
        box('#1c2644',-87,-38,174,54,17,'#9bb7e2',2)
        label('暂时锁定',0,-10,32,'#daeaff')
        box(selected?gold:'#1a2840',-100,82,200,47,11)
        label(selected?'← 换牌 →':'下轮可用',0,105,32,selected?dark:'#adc3dd')
      }else if(selected&&!p.recycle){
        box('#ffdc83',-100,81,200,47,11)
        if(energy&&p.light){
          dot('#195778',-74,104,19);bolt(-74,104,.69)
          label('+'+energy,-36,104,32,dark)
          dot('#773619',20,104,19);lantern(20,104,.61)
          label('+'+p.light,62,104,32,dark)
        }else label(card.gain&&!p.light?(energy?'回能 +'+energy:'能量已满'):'灯光 +'+p.light,0,104,33,dark)
      }else if(p.recycle){
        box('#382544',-101,82,202,46,10)
        label('回收 +'+energy,0,105,34,'#ffdfa9')
      }else if(energy&&p.light){
        bolt(-73,105,.77);label('+'+energy,-36,104,32,'#c1f5ff')
        lantern(20,105,.69);label('+'+p.light,62,104,32,'#ffe090')
      }else if(card.gain&&!p.light)label(energy?'回能 +'+energy:'能量已满',0,104,34,'#baf7ff')
      else label('灯光 +'+p.light,0,104,34,p.bonus?'#ffe574':'#fff2cf')
    })
  }
  function status(){
    const moment=s.age<.65&&s.last?.lit
    const pulse=moment?sin(PI*s.age/.65):0
    const f=s.age<.45?sin(PI*s.age/.45):0
    const edge='#fff0b4a1'
    box('#0b203aee',49,94,248,58,25,edge,2)
    bolt(80,123,1.04+f*.15)
    label('能量',141,123,31,'#a8edff')
    label(s.energy+'/'+cap,235,123,38)
    if(s.phase==='draft'){
      box(tint(94,58,'#fff4c4','#ffcb64'),314,94,343,58,25,dark,3)
      twinkle(351,123,16,'#b25826');twinkle(617,123,16,'#b25826')
      label('选一张升级',486,123,35,dark)
    }else{
      box('#211a36f5',314,94,343,58,25,edge,2)
      lantern(347,123,.85+pulse*.25)
      label('灯光',407,123,31,'#ffe18b')
      label(s.light+'/'+need(),493,123,36)
      for(let j=0;j<need();j++){
        const h=100/need()
        box(j<s.light?'#ffcc49':'#5b5266',545+j*h,113,h-3,20,4)
      }
    }
    box('#151a33eb',679,94,231,58,25,edge,2)
    const timeColor=s.remaining<=11?'#ff9c86':'#fff8d6'
    dot(null,721,123,18,18,timeColor,3)
    line(timeColor,4,721,111,721,124,731,129)
    label(ceil(s.remaining)+' 秒',814,123,35,timeColor,140)
    if(pulse)glow(485,121,100,'#ffdc743b')
  }
  function band(){
    const draft=s.phase==='draft'
    const choice=draft?s.offers[s.selected]:null,card=s.hand[s.selected]
    const p=projection(card)
    const prompt=draft?(s.add||!choice.replace?'加牌入手 · 牌组 +1':'换走'+choice.replace.name+' · 新牌入手'):
      s.resting===s.selected&&combo&&s.chain?(s.chain===1?'接蓝牌 · 已含 +1':'接红牌 · 已含 +3'):
      s.resting===s.selected?'先出另一张 · 再用'+card.name:
      s.recycle||p.recycle?'回收'+card.name+' · 能量 +'+p.gain:
      combo?(s.chain===1?'接蓝牌 · 已含 +1':s.chain===2?'接红牌 · 已含 +3':'绿 → 蓝 → 红 · 连锁'):
      forge?'每亮一盏 · 选牌升级':s.energy===cap?'耗能牌 · 已含 +3':'满能加光 · 用尽返能'
    box('#0b122bdd',0,482,960,58)
    line('#baa885ac',1.6,0,483,960,483)
    for(const side of [-1,1]){
      const x=side<0?41:793
      for(let j=2;j>=0;j--)box('#192844',x+j*4,498-j*2,23,32,4,'#ded3bd',2)
      gem(x+11,514,6,gold)
      label((side<0?'抽 ':'弃 ')+(side<0?s.pile.length:s.discard.length),x+86,512,32,'#e3eaff')
      twinkle(480+side*261,511,9,draft?gold:'#84d6f9')
    }
    label(prompt,480,510,33,draft?'#ffdb78':'#fcf7ef',480)
  }
  function board(){
    status()
    const cards=s.phase==='draft'?s.offers:s.hand
    for(let i=0;i<3;i++)if(i!==s.selected)face(cards[i],i)
    face(cards[s.selected],s.selected)
    if(s.last&&s.last.event!=='closed'&&s.age<.55){
      const u=s.age/.55,from=X(s.last.slot),to=s.last.light?489:173
      c.save();c.globalAlpha=1-u
      for(let j=0;j<12;j++){
        const a=j*2.4+u*2,spread=sin(u*PI)*(17+6*j)
        twinkle(from+(to-from)*u+spread*cos(a),257-136*u+spread*sin(a)-35*sin(u*PI),
          4+9*sin(u*PI),j%2?gold:'#fffce3')
      }
      if(s.last.lit){
        arc(gold,4,480,125,34+108*u,0,tau)
        for(let j=0;j<11;j++)twinkle(310+j*33,136-70*u-13*sin(j),8)
      }
      c.restore()
    }
    band()
  }
  function draw(ctx){
    c=ctx;c.save()
    try{
      c.beginPath();c.rect(0,0,960,540);c.clip()
      c.lineCap='round';c.lineJoin='round'
      background()
      board()
    }finally{c.restore();c=null}
  }
  return {step,draw,snapshot,reset}
}}
const rescueClips=[{"clip":{"id":"clip-71","author":"mail","caption":"想让船往右走，得先按一下左","challenge":"向左选「改口」再确认。回到石桥，确认「听小砚靠右」，再确认继续送信。","prompt":"先往左选「改口」，再确认。","main":"左选改口","other":"少按一次左","result":"小砚留下了，还带船穿过了急流。","alternative":"直接收下结局，小砚飞走了。","tag":"临时改口","name":"同舟之约","button":"确认","engine":"story","pattern":"sweep","config":{"engine":"story","pattern":"sweep","world":"ink","feel":"flow","difficulty":"normal","seed":16,"target":5},"sourceKeys":["story.sweep","ink.base","flow.standard"],"video":"./reels/clip-71.mp4","poster":"./reels/clip-71.jpg","firstTick":254,"lastTick":632,"frames":190,"duration":6.333333333333333,"hero":{"tick":516,"frame":131,"seconds":4.366666666666666,"seek":4.383333333333334,"image":"./stills/clip-71.png"},"handoff":{"tick":360,"frame":53,"seconds":1.7666666666666666,"seek":1.7833333333333334,"image":"./stills/clip-71-play.png","prompt":"先往左选「改口」，再确认。"},"topic":"临时改口","recipe":{"version":1,"ids":["A3","E5","G7"],"options":{"difficulty":"normal","seed":16,"target":5,"picks":["story.sweep","ink.base","flow.standard"]}},"note":"造场出品 · 编辑部脚本操作。玩法按造场配方生成。"},"author":"查无此猫","timeline":{"firstTick":254,"lastTick":632,"frames":190,"stride":2,"ids":["A3","E5","G7"],"sig":"story/ink/flow/sweep/normal/16/5","runs":[[0,34],[16,3],[0,73],[16,3],[0,58],[16,3],[0,58],[16,3],[0,73],[16,3],[0,89],[1,3],[0,42],[16,3],[0,51],[16,3],[0,64],[16,3],[0,63]]},"otherRuns":[[0,85],[16,3],[0,2]]},{"clip":{"id":"clip-72","author":"pack","caption":"这单差颗果，借纸坊的船救个急","challenge":"果园已经选好。轻按 ↓ 调来纸坊的艇，别动装箱那艘。","prompt":"按一次 ↓，从纸坊调艇。","main":"调艇摘果","other":"少按一次下","result":"果子凑齐，第二盒也送到了。","alternative":"纸倒是满了，第二单还差一颗果。","tag":"临时调岗","name":"双艇接力","button":"派艇","engine":"dispatch","pattern":"switch","config":{"engine":"dispatch","pattern":"switch","world":"dusk","feel":"snap","difficulty":"normal","seed":36,"target":5},"sourceKeys":["dispatch.switch","dusk.base","snap.standard"],"video":"./reels/clip-72.mp4","poster":"./reels/clip-72.jpg","firstTick":476,"lastTick":926,"frames":226,"duration":7.533333333333333,"hero":{"tick":864,"frame":194,"seconds":6.466666666666667,"seek":6.483333333333333,"image":"./stills/clip-72.png"},"handoff":{"tick":604,"frame":64,"seconds":2.1333333333333333,"seek":2.15,"image":"./stills/clip-72-play.png","prompt":"按一次 ↓，从纸坊调艇。"},"topic":"临时调岗","recipe":{"version":1,"ids":["console-age-of-empires-4","F2","A1"],"options":{"difficulty":"normal","seed":36,"target":5,"picks":["dispatch.switch","dusk.base","snap.standard"]}},"note":"造场出品 · 编辑部脚本操作。玩法按造场配方生成。"},"author":"摆件打包站","timeline":{"firstTick":476,"lastTick":926,"frames":226,"stride":2,"ids":["console-age-of-empires-4","F2","A1"],"sig":"dispatch/dusk/snap/switch/normal/36/5","runs":[[16,3],[0,10],[1,3],[0,8],[16,3],[0,342],[1,3],[0,20],[8,3],[0,157],[2,3],[0,101],[8,3],[0,267]]},"otherRuns":[[0,322]]},{"clip":{"id":"clip-73","author":"ledger","caption":"中间少盖一栋，反倒多住了两户","challenge":"按 ↑ 把住宅换成花树，确认后数数有几户。","prompt":"轻按 ↑ 换成花树，再确认。","main":"种花树","other":"少按一次上","result":"左右两家都住进了人，还连成一条街。","alternative":"又添一间空房，住户还是只有一家。","tag":"街坊邻里","name":"街区建造","button":"确认","engine":"settle","pattern":"pulse","config":{"engine":"settle","pattern":"pulse","world":"alpine","feel":"flow","difficulty":"normal","seed":37,"target":5},"sourceKeys":["settle.pulse","alpine.base","flow.standard"],"video":"./reels/clip-73.mp4","poster":"./reels/clip-73.jpg","firstTick":364,"lastTick":722,"frames":180,"duration":6,"hero":{"tick":646,"frame":141,"seconds":4.7,"seek":4.716666666666667,"image":"./stills/clip-73.png"},"handoff":{"tick":516,"frame":76,"seconds":2.533333333333333,"seek":2.55,"image":"./stills/clip-73-play.png","prompt":"轻按 ↑ 换成花树，再确认。"},"topic":"街坊邻里","recipe":{"version":1,"ids":["east-my-time-at-sandrock","steam-892970","G7"],"options":{"difficulty":"normal","seed":37,"target":5,"picks":["settle.pulse","alpine.base","flow.standard"]}},"note":"造场出品 · 编辑部脚本操作。玩法按造场配方生成。"},"author":"小店对账单","timeline":{"firstTick":364,"lastTick":722,"frames":180,"stride":2,"ids":["east-my-time-at-sandrock","steam-892970","G7"],"sig":"settle/alpine/flow/pulse/normal/37/5","runs":[[0,30],[1,3],[0,16],[16,3],[0,21],[8,3],[0,21],[16,3],[0,25],[2,3],[0,15],[2,3],[0,15],[16,3],[0,21],[16,3],[0,26],[1,3],[0,15],[1,3],[0,15],[8,3],[0,15],[1,3],[0,15],[16,3],[0,21],[4,3],[0,21],[16,3],[0,29],[2,3],[0,15],[16,3],[0,21],[8,3],[0,21],[16,3],[0,35],[4,3],[0,15],[2,3],[0,15],[16,3],[0,65],[4,3],[0,53],[16,3],[0,89]]},"otherRuns":[[0,114],[16,3],[0,89]]},{"clip":{"id":"clip-74","author":"ledger","caption":"大单差一杯，升级差一币。小单救场！","challenge":"按 ↓ 换成小单，确认交货。再往右，确认花六币升精酿。","prompt":"按 ↓ 换小单，确认后往右升精酿。","main":"接小单","other":"少按一次下","result":"这杯卖了四币，够升精酿了。","alternative":"大单还缺一杯，精酿也差一币。","tag":"小店算账","name":"果汁小铺","button":"确认","engine":"workshop","pattern":"pulse","config":{"engine":"workshop","pattern":"pulse","world":"neon","feel":"flow","difficulty":"normal","seed":71,"target":5},"sourceKeys":["workshop.pulse","neon.base","flow.standard"],"video":"./reels/clip-74.mp4","poster":"./reels/clip-74.jpg","firstTick":72,"lastTick":514,"frames":222,"duration":7.4,"hero":{"tick":366,"frame":147,"seconds":4.9,"seek":4.916666666666667,"image":"./stills/clip-74.png"},"handoff":{"tick":248,"frame":88,"seconds":2.933333333333333,"seek":2.95,"image":"./stills/clip-74-play.png","prompt":"按 ↓ 换小单，确认后往右升精酿。"},"topic":"小店算账","recipe":{"version":1,"ids":["E2","steam-1139900","G7"],"options":{"difficulty":"normal","seed":71,"target":5,"picks":["workshop.pulse","neon.base","flow.standard"]}},"note":"造场出品 · 编辑部脚本操作。玩法按造场配方生成。"},"author":"小店对账单","timeline":{"firstTick":72,"lastTick":514,"frames":222,"stride":2,"ids":["E2","steam-1139900","G7"],"sig":"workshop/neon/flow/pulse/normal/71/5","runs":[[0,20],[16,3],[0,37],[2,3],[0,27],[16,3],[0,39],[2,3],[0,33],[4,3],[0,35],[16,3],[0,89],[8,3],[0,45],[16,3],[0,57],[2,3],[0,29],[16,3],[0,73]]},"otherRuns":[[0,98],[16,3],[0,57],[2,3],[0,29],[16,3],[0,73]]},{"clip":{"id":"clip-75","author":"move","caption":"守家守到只剩一颗心，赶紧挪个窝","challenge":"往左一格，确认拦住红圈。再确认一次，看芽还在不在。","prompt":"往左一格，确认拦住，再确认等一回合。","main":"左移拦截","other":"少按一次左","result":"拦住了，下一回合也保住了最后一颗心。","alternative":"原地再等一回合，最后一颗心没了。","tag":"守芽换位","name":"守芽","button":"确认","engine":"tactics","pattern":"switch","config":{"engine":"tactics","pattern":"switch","world":"dusk","feel":"flow","difficulty":"normal","seed":1,"target":5},"sourceKeys":["tactics.switch","dusk.base","flow.standard"],"video":"./reels/clip-75.mp4","poster":"./reels/clip-75.jpg","firstTick":48,"lastTick":478,"frames":216,"duration":7.2,"hero":{"tick":352,"frame":152,"seconds":5.066666666666666,"seek":5.083333333333333,"image":"./stills/clip-75.png"},"handoff":{"tick":224,"frame":88,"seconds":2.933333333333333,"seek":2.95,"image":"./stills/clip-75-play.png","prompt":"往左一格，确认拦住，再确认等一回合。"},"topic":"守芽换位","recipe":{"version":1,"ids":["D3","F2","G7"],"options":{"difficulty":"normal","seed":1,"target":5,"picks":["tactics.switch","dusk.base","flow.standard"]}},"note":"造场出品 · 编辑部脚本操作。玩法按造场配方生成。"},"author":"就差这格","timeline":{"firstTick":48,"lastTick":478,"frames":216,"stride":2,"ids":["D3","F2","G7"],"sig":"tactics/dusk/flow/switch/normal/1/5","runs":[[0,42],[16,3],[0,61],[16,3],[0,64],[16,3],[0,105],[1,3],[0,53],[16,3],[0,59],[16,3],[0,76]]},"otherRuns":[[0,113],[16,3],[0,59],[16,1]]},{"clip":{"id":"clip-76","author":"hand","caption":"就差一点光，月贝偏偏下班了","challenge":"中间那张还在休息。往右选露芽，确认点灯。","prompt":"往右选露芽，确认补最后一点光。","main":"换到露芽","other":"少按一次右","result":"露芽补齐第六点光，灯亮了。","alternative":"月贝这回合出不了，还差一点光。","tag":"作者改编","name":"点灯牌局","button":"确认","engine":"deck","pattern":"sweep","config":{"engine":"deck","pattern":"sweep","world":"ink","feel":"flow","difficulty":"normal","seed":71,"target":5},"sourceKeys":["~deck.sweep","ink.base","flow.standard"],"video":"./reels/clip-76.mp4","poster":"./reels/clip-76.jpg","firstTick":48,"lastTick":448,"frames":201,"duration":6.7,"hero":{"tick":380,"frame":166,"seconds":5.533333333333333,"seek":5.55,"image":"./stills/clip-76.png"},"handoff":{"tick":248,"frame":100,"seconds":3.3333333333333335,"seek":3.35,"image":"./stills/clip-76-play.png","prompt":"往右选露芽，确认补最后一点光。"},"topic":"最后一光","recipe":{"version":1,"ids":["D5","E5","G7"],"options":{"difficulty":"normal","seed":71,"target":5,"picks":["~deck.sweep","ink.base","flow.standard"]}},"note":"造场出品 · 作者改编。编辑部自行选择玩法，不代表参考作品的原有规则。"},"author":"这招留着","timeline":{"firstTick":48,"lastTick":448,"frames":201,"stride":2,"ids":["D5","E5","G7"],"sig":"deck/ink/flow/sweep/normal/71/5","runs":[[0,38],[1,3],[0,49],[16,3],[0,54],[1,3],[0,49],[16,3],[0,105],[2,3],[0,51],[16,3],[0,84]]},"otherRuns":[[0,113],[16,3],[0,84]]}]
