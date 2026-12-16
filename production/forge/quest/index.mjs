// 浮岛寻星队 · 四名旅伴的短途远征。所有实体、动作与绘制只属于当前一局。
export function createScene(config){
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  if(engine!=='quest'||!['ink','dusk','neon','alpine'].includes(world)||
    !['weight','flow','snap'].includes(feel)||!['sweep','switch','pulse'].includes(pattern)||
    !['easy','normal','hard'].includes(difficulty)||!Number.isInteger(seed)||seed<1||seed>9999||
    ![3,5,7].includes(target))throw new TypeError('远征配置有误')
  const {sin,cos,PI,abs,min,max,floor}=Math,tau=PI*2
  const clamp=(v,lo=0,hi=1)=>max(lo,min(hi,v)),mix=(a,b,t)=>a+(b-a)*t
  const travel=pattern==='sweep',friends=pattern==='switch',training=pattern==='pulse'
  const ice=world==='alpine',sand=world==='dusk',ink=world==='ink',city=world==='neon'
  const region={ink:'竹海',dusk:'沙湾',alpine:'雪松岭',neon:'星港'}[world]
  const level=['easy','normal','hard'].indexOf(difficulty)
  const [speed,run,brake,gravity,launch,buffer]={
    flow:[277,1560,1950,1430,546,10],
    snap:[293,3450,3870,1650,578,5],
    weight:[264,860,1040,1330,528,7]
  }[feel]
  const roster=[
    {id:0,name:'栗宝',role:'松鼠',trait:'多得经验',color:'#ff9961'},
    {id:1,name:'青豆',role:'树蛙',trait:'果子多回体',color:'#95e883'},
    {id:2,name:'绒绒',role:'小羊',trait:'体力上限高',color:'#ffe5a3'},
    {id:3,name:'泡芙',role:'小鲵',trait:'跳得更高',color:'#ffaec8'}
  ]
  function noise(i){
    let h=Math.imul(seed+Math.imul(i+9,0x9e3779b1),0x85ebca6b)
    h=Math.imul(h^(h>>>16),0xc2b2ae35)
    return ((h^(h>>>13))>>>0)/4294967296
  }
  const baseCap=[6,5,4][level],home=149
  const keyOf=(a,b)=>min(a,b)*4+max(a,b)
  let s
  function signal(name,detail=''){
    s.event=name;s.detail=detail;s.eventAge=0;s.serial++
  }
  function enter(phase){
    s.phase=phase;s.age=0;s.selected=0;s.repeat=0;s.queue=0
  }
  const rank=id=>1+min(2,floor(s.exp[id]/4))
  const profile=id=>({...roster[id],xp:s.exp[id],level:rank(id)})
  function skills(ids){
    const bond=s.bonds[keyOf(...ids)]||0
    const high=ids.some(id=>rank(id)>=2)
    return {
      capacity:baseCap+Number(ids.includes(2))+Number(high),
      restore:2+Number(ids.includes(1))+Number(ids.includes(1)&&rank(1)===3),
      jump:launch+(ids.includes(3)?43:0)+(ids.includes(3)&&rank(3)===3?16:0),
      link:friends&&bond>0?1:0,bond
    }
  }
  function listPairs(){
    const pairs=[]
    for(let i=0;i<s.team.length;i++)for(let j=i+1;j<s.team.length;j++){
      const ids=[s.team[i],s.team[j]]
      pairs.push({kind:'pair',ids,skills:skills(ids),label:ids.map(k=>roster[k].name).join(' + ')})
    }
    return pairs
  }
  function assembly(){
    enter('pair')
    s.options=listPairs()
    // 新队员优先展示，老搭档仍可选。六种组合都能轮到。
    if(s.latest!==null)s.selected=max(0,s.options.findIndex(o=>o.ids.includes(s.latest)))
  }
  function job(kind){
    const low=kind==='fruit'
    const stars=low?[1,1,2][level]:friends?[2,2,3][level]:[2,3,4][level]
    const fruit=low?[1,2,2][level]:0
    const count=low||friends?[4,4,5][level]:[4,5,6][level]
    return {kind,stars,fruit,count}
  }
  function camp(){
    const missing=[1,2,3].filter(id=>!s.team.includes(id))
    const order=ids=>ids.slice().sort((a,b)=>noise(40+s.score*19+a)-noise(40+s.score*19+b))
    s.latest=null
    s.mission=null;s.nodes=[];s.finish=0;s.cursor=0;s.stars=0;s.fruits=0
    if(training)s.energyCap=skills(s.active).capacity
    if(travel){
      enter('contract')
      // 送完的委托会开辟不同支路；沿新路线先遇到的同行者也不同。
      const candidates=order([1,2,3])
      const shift=(s.trail+s.score)%3
      s.options=['fruit','star'].map((kind,j)=>{
        const id=candidates[(shift+j)%3]
        return {kind,id,label:kind==='fruit'?'果园采收':'追星快递',job:job(kind)}
      })
    }else if(friends){
      if(!missing.length){assembly();return}
      enter('recruit')
      s.options=order(missing).slice(0,2).map(id=>({kind:'recruit',id,label:'邀请'+roster[id].name}))
      if(missing.length===1)s.options.push({kind:'drill',label:'全队合练',id:s.active[0]})
    }else{
      enter('supply')
      s.options=[
        {kind:'rest',label:'野炊补给',id:0,restore:3},
        {kind:'train',label:'学双收术',id:3,cost:2+min(2,floor(s.score/2))}
      ]
    }
    if(noise(s.score*73+134)>.5)s.options.reverse()
  }
  function reset(){
    s={time:0,ticks:0,phase:'',status:'playing',score:0,hp:baseCap,energyCap:baseCap,
      team:training?[0,3]:[0],active:training?[0,3]:[0],latest:null,exp:[0,0,0,0],bonds:{},
      bank:training?2:0,charges:0,armed:false,link:0,trail:0,ledger:[],selected:0,options:[],
      controls:0,age:0,repeat:0,serial:0,event:'',detail:'',eventAge:99,reason:'',
      x:home,vx:0,height:0,vy:0,face:1,queue:0,jumps:0,nodes:[],cursor:0,stars:0,fruits:0,
      boosts:0,finish:0,mission:null,past:[],arrival:null,stepSum:0}
    camp()
  }
  reset()
  function add(id){
    if(!s.team.includes(id)){s.team.push(id);s.latest=id}
  }
  function depart(ids,mission,decision){
    const ability=skills(ids)
    s.active=ids.slice();s.mission={...mission,decision}
    s.energyCap=ability.capacity
    s.hp=training?min(s.hp,s.energyCap):s.energyCap
    s.link=ability.link
    s.x=home;s.vx=0;s.height=0;s.vy=0;s.face=1;s.jumps=0
    s.stars=0;s.fruits=0;s.cursor=0;s.armed=false;s.boosts=0;s.past=[]
    s.options=[];s.arrival=null
    let x=home
    const route=419+s.score*67+s.trail*17+keyOf(...ids)*11+mission.stars*43
    s.nodes=Array.from({length:mission.count},(_,index)=>{
      x+=260+floor(noise(route+index)*48)
      return {x,taken:null}
    })
    s.finish=x+186
    enter('run')
    signal('depart',region+'出发')
  }
  function choose(){
    const o=s.options[s.selected]
    if(s.phase==='contract'){
      depart([0,o.id],o.job,o.kind)
    }else if(s.phase==='recruit'){
      if(o.kind==='drill')for(const id of s.team)s.exp[id]+=2
      else add(o.id)
      signal(o.kind,o.kind==='drill'?'全员经验 +2':roster[o.id].name+'入队')
      if(s.team.length===2)depart(s.team,job('bond'),'partner')
      else assembly()
    }else if(s.phase==='pair'){
      depart(o.ids,job('bond'),'partner')
    }else if(s.phase==='supply'){
      if(o.kind==='rest')s.hp=min(skills(s.active).capacity,s.hp+o.restore)
      else{
        if(s.bank<o.cost){signal('locked','经验不足，先野炊');return}
        s.bank-=o.cost;s.charges++
        // 先教经验较少的一位，等级会实实在在改变下一段体力与跳跃。
        const pupil=s.exp[3]<=s.exp[0]?3:0
        s.exp[pupil]+=2
      }
      depart(s.active,job('expedition'),o.kind)
    }else if(s.phase==='report'){
      camp()
      signal('camp')
    }
  }
  function fail(why){
    s.status='lost';s.reason=why
    signal('lost',why==='energy'?'体力耗尽':why==='stars'?'星星没收够':'果子没收够')
  }
  function collect(node,high){
    const ability=skills(s.active)
    const both=training&&s.armed
    const stars=high||both?1+s.link:0
    const fruit=!high||both?1:0
    if(!fruit&&s.hp===0){fail('energy');return}
    node.taken=both?'both':high?'star':'fruit'
    s.cursor++
    const before=s.hp
    s.hp=min(s.energyCap,s.hp-1+fruit*ability.restore)
    s.stars+=stars;s.fruits+=fruit
    if(stars)s.link=0
    if(both){s.armed=false;s.boosts++}
    const fruitNotice=before===s.energyCap&&s.hp===before?'吃到果子，体力已满':'体力 +'+(s.hp-before)
    signal(node.taken,stars===2?'默契双星':both?'星果双收':stars?'摘星 +1':fruitNotice)
  }
  function arrive(){
    if(s.stars<s.mission.stars){fail('stars');return}
    if(s.fruits<s.mission.fruit){fail('fruit');return}
    const before=s.active.map(rank)
    if(travel)add(s.active[1])
    // 成功交付时才记入经验、搭档默契与下一站路线，回头走不能重复获取。
    for(const id of s.active)s.exp[id]+=s.stars+(id===0?1:0)
    if(training)s.bank+=s.stars
    // 翻越山口要消耗体力。抵达后先结算，再让玩家在营地决定休息或训练。
    const fatigue=training&&s.score+1<target?min(s.hp,1+(level===2?1:0)):0
    s.hp-=fatigue
    const key=keyOf(...s.active)
    s.bonds[key]=(s.bonds[key]||0)+1
    s.trail=(s.trail*3+key+(s.mission.kind==='fruit'?1:2)+s.fruits)%997
    s.score++
    s.arrival={team:s.active.slice(),levels:s.active.map(rank),before,stars:s.stars,fruit:s.fruits,
      hp:s.hp,fatigue,bond:s.bonds[key],job:s.mission.kind,skillUses:s.boosts,decision:s.mission.decision,
      path:s.nodes.map(n=>n.taken)}
    s.ledger.push(s.arrival)
    s.vx=0
    enter('report')
    signal('arrive',s.active.some((id,i)=>rank(id)>before[i])?'伙伴升级':'委托完成')
    if(s.score===target)s.status='won'
  }
  function motion(axis,action){
    const ability=skills(s.active)
    s.vx+=clamp(axis*speed-s.vx,-(axis?run:brake)/60,(axis?run:brake)/60)
    if(axis)s.face=axis
    if(action){
      if(s.height===0)s.queue=buffer
      else if(training&&s.charges>0&&!s.armed&&s.cursor<s.nodes.length){
        s.armed=true;s.charges--;signal('cast','下一处双收')
      }else if(s.vy<0)s.queue=buffer
    }
    if(s.height===0&&s.queue>0){
      s.vy=ability.jump;s.queue=0;s.jumps++
      signal('jump')
    }
    if(s.queue>0)s.queue--
    const oldH=s.height,oldX=s.x
    s.vy-=gravity/60
    s.height=max(0,s.height+s.vy/60)
    if(!s.height)s.vy=0
    s.x=clamp(s.x+s.vx/60,home-60,s.finish)
    if(s.x===home-60&&s.vx<0)s.vx=0
    s.past.push({x:s.x,h:s.height,face:s.face})
    if(s.past.length>28)s.past.shift()
    const node=s.nodes[s.cursor]
    if(node&&s.x>=node.x){
      // 以经过分岔线的时刻判高低，低路取果、高路摘星。每条分岔一局此段只结一次。
      const t=clamp((node.x-oldX)/max(.01,s.x-oldX))
      collect(node,mix(oldH,s.height,t)>=42)
    }
    if(s.status==='playing'&&s.x>=s.finish)arrive()
  }
  function fixed(input){
    s.time=++s.ticks/60;s.age++;s.eventAge++
    const left=!!input.left,right=!!input.right
    const held=Number(left)+Number(right)*2+Number(!!input.action)*4
    const down=held&~s.controls
    s.controls=held
    const axis=Number(right)-Number(left)
    if(s.phase==='run'){motion(axis,!!(down&4));return}
    if(s.options.length&&axis){
      if(down&3)s.repeat=0
      if(s.repeat===0){
        s.selected=s.options.length===2?Number(axis>0):(s.selected+axis+s.options.length)%s.options.length
        signal('select')
        s.repeat=feel==='snap'?19:feel==='flow'?26:33
      }
      s.repeat--
    }else s.repeat=0
    if(down&4)choose()
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    s.stepSum+=min(.1,dt)*60
    while(s.stepSum+1e-9>=1&&s.status==='playing'){
      s.stepSum=max(0,s.stepSum-1)
      fixed(input)
    }
  }
  const next=()=>s.nodes[s.cursor]||null
  const camera=()=>max(0,s.x-278)
  function advice(){
    if(s.reason)return s.detail
    if(s.phase!=='run')return ''
    if(!next())return '向右到站'
    if(s.armed)return '继续前进，本处双收'
    const need=s.mission.stars-s.stars
    if(need<=0)return s.fruits<s.mission.fruit?'走低路吃果':'低路补给，向右到站'
    const escape=training&&s.charges>0
    if(s.hp===0)return escape?'空中再按，星果双收':'体力见底，走低路吃果'
    if(s.hp===1&&s.nodes.length-s.cursor>need-s.link)return '先走低路，吃果补体'
    if(escape)return '空中再按，星果双收'
    return s.nodes.length-s.cursor<=need-s.link?'还差星星，到黄标起跳':'到黄标起跳，低路吃果'
  }
  function hint(){
    if(s.status==='lost')return s.reason==='energy'?'体力耗尽，多吃果子':s.reason==='stars'?'星星没够，提前起跳':'缺补给果，走低路'
    if(s.status==='won')return '整队到达，远征完成'
    if(s.phase==='report')return '确认去下一站'
    if(s.phase==='run'){
      if(!next())return '向右到终点'
      if(s.armed)return '双收已就绪'
      if(training&&s.charges)return '空中再按可双收'
      return s.stars>=s.mission.stars?'向右走，吃果补体':'向右走，跳起摘星'
    }
    return s.phase==='pair'?'左右换队，确认出发':s.phase==='recruit'?'左右选，确认邀请':'左右选，确认出发'
  }
  function snapshot(){
    const a=s.active.length===2?skills(s.active):null
    const data={status:s.status,score:s.score,target,hint:hint(),advice:advice(),phase:s.phase,phaseTick:s.age,time:s.time,tick:s.ticks,
      selected:s.selected,options:s.options,team:s.team.map(profile),active:s.active.map(profile),
      levelUps:s.team.reduce((v,id)=>v+rank(id)-1,0),bonds:s.bonds,skills:a,charges:s.charges,
      activated:s.armed,casts:s.boosts,experience:s.bank,link:s.link,stamina:s.hp,maxStamina:s.energyCap,
      x:s.x,vx:s.vx,height:s.height,vy:s.vy,grounded:s.height===0,jumps:s.jumps,held:s.controls,
      next:next(),cursor:s.cursor,nodes:s.nodes,finish:s.finish,stars:s.stars,fruits:s.fruits,mission:s.mission,
      history:s.ledger,event:s.event,detail:s.detail,reason:s.reason,serial:s.serial}
    return JSON.parse(JSON.stringify(data))
  }

  // 云层、风景与近处的浮岛分别滚动。背景纹理与路线随机序列互不依赖。
  let g,layer
  const ground=367,skyline=1540
  const night='#25223e',warm='#fff4c7',gold='#ffcc51',aqua='#77ead7'
  const color=(reed,snow,sun,light)=>ink?reed:ice?snow:sand?sun:light
  const cache=new Map()
  const mod=(n,m)=>((n%m)+m)%m
  function gradient(x,y,x2,y2,...v){
    const z=g.createLinearGradient(x,y,x2,y2)
    v.forEach((col,j)=>z.addColorStop(j/(v.length-1),col))
    return z
  }
  const sky=(a,b,...cols)=>gradient(0,a,0,b,...cols)
  function local(x,y,s,r,paint,v=s){
    g.save();g.translate(x,y);g.rotate(r);g.scale(s,v);paint();g.restore()
  }
  function finish(c,edge,w=1,p){
    if(c){g.fillStyle=c;if(p)g.fill(p);else g.fill()}
    if(edge){g.strokeStyle=edge;g.lineWidth=w;if(p)g.stroke(p);else g.stroke()}
  }
  function form(path,c,edge,w){
    if(!cache.has(path))cache.set(path,new Path2D(path))
    finish(c,edge,w,cache.get(path))
  }
  function poly(col,...coords){
    g.beginPath()
    for(let j=0;j<coords.length;j+=2)g.lineTo(coords[j],coords[j+1])
    g.closePath();finish(col)
  }
  function line(edge,w,...coords){
    g.beginPath()
    for(let j=0;j<coords.length;j+=2)g.lineTo(coords[j],coords[j+1])
    finish(null,edge,w)
  }
  function oval(x,y,w,h,c,edge,lw,angle=0){
    g.beginPath();g.ellipse(x,y,w,h,angle,0,tau);finish(c,edge,lw)
  }
  const dot=(x,y,r,...args)=>oval(x,y,r,r,...args)
  function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function block(x,y,w,h,r,c,edge,lw){
    g.beginPath();g.moveTo(x+r,y)
    g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r)
    g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r)
    g.closePath();finish(c,edge,lw)
  }
  function glow(x,y,r,c){
    const z=g.createRadialGradient(x,y,0,x,y,r)
    z.addColorStop(0,c);z.addColorStop(1,c.slice(0,7)+'00')
    box(x-r,y-r,r*2,r*2,z)
  }
  function flash(x,y,k,c,r=0){
    local(x,y,k,r,()=>form('M0 -1 Q.13 -.1 .84 0 Q.14 .14 0 1 Q-.14 .14 -.84 0 Q-.14 -.13 0 -1',c))
  }
  function star(x,y,k,r=0){
    local(x,y,k/25,r,()=>{
      form('M-5 -22 Q0 -34 6 -21 L11 -12 L23 -10 Q31 -9 25 -1 L17 7 L18 19 Q19 28 10 23 L0 18 L-10 23 Q-20 29 -18 15 L-17 7 L-25 -2 Q-31 -10 -20 -11 L-10 -12 Z',sky(-26,24,'#fff89e','#ffcf34','#fc8e15'),'#793c27',3)
      form('M0 -22 L0 1 L-21 -6 L-7 -9 Z M1 0 L15 18 L14 5 L22 -6Z','#fff5bb')
      line('#ffe680',2,-13,18,0,1,1,16)
      dot(-6,-7,3.2,'#ffffff')
    })
  }
  function apple(x,y,k,r=0){
    local(x,y,k/24,r,()=>{
      form('M1 -13 C-26 -27 -31 5 -14 20 Q-9 25 -2 22 C18 32 35 -14 13 -16 Q6 -17 1 -13Z',sky(-17,26,'#ff9263','#ff4c46','#bb274f'),'#742736',3)
      line('#4c2d29',4,-1,-9,3,-22)
      form('M1 -18 Q-6 -34 -22 -26 Q-13 -14 1 -18Z','#99d64e','#235547',2.7)
      oval(-12,-4,6,3.5,'#fff1c2',null,1,-.8)
    })
  }
  function heart(x,y,k,col){
    local(x,y,k/18,0,()=>form('M0 16 Q-22 0 -16 -11 Q-9 -20 0 -10 Q11 -20 17 -8 Q21 0 0 16Z',col,'#642b44',2))
  }
  function type(str,x,y,px,col,limit=860,weight=800){
    g.font=weight+' '+px+'px "Microsoft YaHei UI","PingFang SC","Noto Sans CJK SC",sans-serif'
    g.textAlign='center';g.textBaseline='middle';g.fillStyle=col;g.fillText(str,x,y,limit)
  }
  function cloud(x,y,k,c){
    local(x,y,k,0,()=>{
      form('M-93 0 Q-77 -17 -53 -11 Q-50 -30 -26 -24 C-22 -62 34 -59 38 -27 Q68 -33 73 -12 Q111 -9 113 2 Q45 11 -93 0',c)
      oval(18,12,38,2,c)
      oval(-73,8,32,1.5,c)
    })
  }
  function treetop(x,y,k){
    local(x,y,k,0,()=>{
      form('M-2 1 L1 -26 L-11 -39 L-4 -37 L2 -33 L10 -50 L9 -36 L5 -26 L5 1Z','#674956')
      if(ice){
        form('M0 -89 L16 -53 L11 -56 L25 -29 L19 -31 L33 -9 L-32 -9 L-22 -31 L-27 -29 L-12 -55 L-18 -51Z','#28628a')
        form('M0 -89 L16 -53 L0 -61 L9 -48 L16 -44 L23 -32 L-2 -46 L-19 -40 L-10 -56 L-16 -53Z','#ebfcff')
      }else if(sand){
        form('M0 0 Q16 -17 -1 -65 L7 -64 Q25 -17 7 1Z','#8b4542')
        for(const d of [-1,1])local(4,-61,d,0,()=>{
          form('M0 0 Q11 -30 47 -19 L23 -15 L22 -19 L4 0 Q36 -11 56 13 L26 5 L27 2 L5 2 Q31 3 33 32 L10 12 L12 9Z','#435853')
          form('M1 1 Q18 -33 42 -20 Q21 -21 1 1Z','#c8b956')
        },1)
      }else{
        for(const [dx,dy] of [[-14,-38],[18,-41],[1,-56]]){
          oval(dx,dy,28,11,'#295458')
          oval(dx+3,dy-5,24,8,'#508568')
          oval(dx-6,dy-10,16,5,'#86a965')
        }
      }
    })
  }
  function cottage(x,y,k){
    local(x,y,k,0,()=>{
      box(-37,-53,74,53,ice?'#874e43':'#ffe1a8')
      box(-14,-35,24,35,'#574051')
      for(const j of [-1,1]){
        box(j*24-6,-34,12,20,'#844448')
        box(j*24-5,-32,10,14,'#ffda72')
        line('#a05936',1,j*24,-32,j*24,-18)
      }
      if(!ice&&ink){
        for(const i of [0,-31]){
          local(0,i,1,0,()=>{
            box(-30,-60,60,11,'#cc7751')
            form('M-55 -61 Q-43 -44 0 -76 Q35 -45 55 -61 L45 -49 L-43 -49Z','#264752')
            line('#efac6a',2,-46,-56,-17,-60,0,-76,15,-63,47,-54)
          })
        }
      }else{
        poly('#84364c',-49,-48,0,-96,49,-48)
        line(ice?'#ffffff':'#ffc774',8,-50,-49,0,-96,50,-49)
        dot(0,-63,7,'#ffd875')
      }
    })
  }
  function cityTower(x,y,w,h,i){
    const shade=i%3?'#6b5baf':'#4f5095'
    const glow=i%2?'#5df5f0':'#ff95e4'
    block(x,y-h,w,h,6,shade)
    box(x+w*.68,y-h+3,w*.31,h-3,'#33396a')
    box(x+1,y-h+6,w-3,3,glow)
    if(i%3===1)line('#937cea',2,x+w*.5,y-h,x+w*.5,y-h-29)
    for(let v=16;v<h-6;v+=9)for(let u=5;u<w-4;u+=8){
      if(noise(i*930+u+v*64)>.34)box(x+u,y-v,4,4,(v+u)%3?'#b6a5ff':'#ffe6c5')
    }
  }
  function landscape(){
    const skyColors=color(['#59b7b5','#f8efbd','#bed5bb'],['#387dc8','#9ee7ff','#f9fcff'],
      ['#a04977','#ffae67','#ffe797'],['#201344','#9049b1','#ffb4ac'])
    box(0,0,skyline,415,sky(0,320,...skyColors))
    const sunX=city?647:ink?326:sand?669:560
    for(const x of [sunX,sunX+940]){
      glow(x,113,145,city?'#ff7aff6e':'#fff39ec1')
      dot(x,113,sand?74:48,ink?'#ea6244':city?'#fff4d9':warm)
      if(city)dot(x-20,97,42,'#562883')
    }
    if(city){
      for(let i=0;i<135;i++)dot(noise(80+i)*skyline,noise(241+i)*195,noise(i)*1.8,'#fffcebdb')
      for(let layer=0;layer<2;layer++){
        for(let i=0;i<36;i++)cityTower(i*44-20+17*layer,343,55,96+noise(126+i*9+layer)*170-40*layer,layer+i)
        box(0,175,skyline,183,sky(175,353,'#5d56b300','#553f9bca'))
      }
      for(const x of [207,741,1025,1385]){
        box(x,84,12,242,'#343456')
        line('#ff73bc',3,x+1,103,x+1,289)
        line('#bcd1fd',3,x+6,46,x+6,105)
        oval(x+6,96,37,10,'#52326b','#7cedff',3)
        oval(x+6,89,23,7,'#fd80bf')
        dot(x+6,45,4,'#e9f9fa')
      }
    }else{
      for(let i=0;i<14;i++)cloud(80+i*120,65+noise(307+i)*102,.4+noise(i)*.64,'#ffffff49')
      for(let b=0;b<2;b++){
        const col=color(b?'#366966':'#6fa492',b?'#3769a7':'#759dd5',b?'#ab4748':'#ce6460',null)
        for(let j=-1;j<=14;j++){
          const x=121*j+46*b,h=130+noise(32*j+b+113)*148-b*71
          local(x,331,110+noise(j+23)*64,0,()=>{
            if(ink){
              form('M-1 0 Q-.41 -.18 -.37 -.73 L-.26 -.79 L-.14 -.94 L.02 -1 L.15 -.97 L.21 -.81 L.4 -.74 L.43 -.38 L.57 -.24 L1 0Z',sky(-1,0,col,'#c6d4a7'))
              form('M-.63 -.26 L-.33 -.74 L-.22 -.8 L-.14 -.94 L.02 -1 L-.16 -.62 L-.14 -.69 L-.27 -.33 Z','#fce6ad4d')
              for(let u=0;u<7;u++)line('#193f4a25',.012,.08+u*.04,-.8+u*.02,.09+u*.045,-.18-noise(u)*.32)
            }else if(ice){
              form('M-1 0 L-.69 -.35 L-.53 -.43 L-.22 -.82 L-.15 -.82 L0 -1 L.38 -.53 L.47 -.48 L1 0Z',col)
              form('M-.9 -.07 L-.55 -.42 L-.22 -.82 L-.15 -.82 L0 -1 L-.09 -.67 L-.25 -.45 L-.18 -.6 L-.46 -.34 L-.57 -.23Z','#fffaff')
              form('M0 -1 L.4 -.5 L.2 -.63 L.21 -.55 L.07 -.68 L.03 -.62 L.05 -.75 L-.14 -.56Z','#cceefa')
            }else{
              form('M-1 0 L-.51 -.34 L-.43 -.74 L-.32 -.77 L-.2 -.99 L.15 -1 L.27 -.95 L.43 -.43 L1 0Z',col)
              form('M-.49 -.4 L-.43 -.74 L-.3 -.77 L-.21 -.98 L.13 -1 L.07 -.93 L-.08 -.9 L-.21 -.48 L-.28 -.52 L-.4 -.19Z','#ffb15d')
              form('M.12 -.91 L.28 -.9 L.39 -.53 L.36 -.18 L.21 -.51Z','#763747')
            }
          },h)
        }
        box(0,145+b*60,skyline,176,sky(145+b*60,343,'#fff2ba00',color('#d1f2d4','#cceafa','#ffc371','#ffdfab')))
      }
    }
    if(!city)for(const x of [75,486,819,1203,1430]){
      const y=260+noise(x)*60
      if(!sand)cottage(x,y,ink?.83:1)
      treetop(x-49,y,.7+noise(x+3));treetop(x+58,y,.85+noise(x+4)*.3)
    }
    if(sand){
      form('M0 301 Q321 213 601 275 T1095 269 Q1255 206 1540 289 V415 H0Z','#f78e4a')
      form('M0 314 Q368 229 755 326 Q1210 259 1540 332 V415 H0Z','#ffca6b')
      form('M375 265 L392 211 L426 176 L498 173 L531 190 L552 247 L511 262 C490 189 433 194 396 278Z','#973e42')
    }
    for(let j=-1;j<=16;j++)cloud(j*105,358+noise(j+319)*33,1.2+noise(j+89),color('#e1eddc','#eefbff','#ffdfa7','#bb87dc'))
    box(0,0,skyline,147,sky(0,147,'#101d3a48','#101d3a00'))
  }

  function worldArt(scroll){
    if(!layer&&typeof OffscreenCanvas==='function'){
      const surface=new OffscreenCanvas(skyline,415)
      const ctx=surface.getContext('2d',{willReadFrequently:true})
      if(ctx){
        const old=g;g=ctx
        try{g.lineCap='round';g.lineJoin='round';landscape();layer=surface}finally{g=old}
      }
    }
    for(let x=-mod(scroll*.16+seed%71,skyline);x<960;x+=skyline){
      if(layer)g.drawImage(layer,floor(x),0)
      else local(x,0,1,0,landscape)
    }
    const t=s.time
    if(city){
      box(0,246,960,9,'#35235c');box(0,244,960,3,'#66fff0')
      const x=1220-mod(scroll*.32+t*103+123,1530)
      for(let j=0;j<4;j++){
        const u=x+72*j
        block(u,219,71,24,8,'#553176','#fea1ed',2)
        for(let k=0;k<5;k++)box(u+8+k*12,224,9,10,'#7ceaff')
        box(u+5,238,57,2,'#ffe6a0')
      }
    }else if(ice){
      line('#385070',2,-15,17,977,181)
      for(let j=0;j<3;j++){
        const x=mod(174+t*30+j*383-scroll*.29,1150)-55
        const y=17+(x+15)*164/992
        line('#223964',3,x,y,x,y+14)
        block(x-22,y+12,44,31,7,'#cc4f45','#3b2d4e',2)
        box(x-19,y+15,38,14,'#345571');box(x,y+15,2,14,'#75d7fc');box(x-16,y+35,32,3,'#ffd780')
      }
    }else if(ink){
      for(let i=0;i<8;i++){
        const x=mod(689+i*20-scroll*.2-t*25,1140)-83
        const y=103+sin(i)*15+cos(t+i)*4
        line('#314551',2,x-6,y+sin(i+t*3)*5-3,x,y,x+7,y+sin(i+t*3)*5-3)
      }
    }else for(let i=0;i<3;i++){
      const x=mod(829+i*105-scroll*.27+t*8,1210)-62
      local(x,123+sin(t+i)*11+i*23,1-i*.18,.04*sin(t),()=>{
        form('M-6 23 C-56 -29 -11 -51 13 -41 Q45 -27 8 23Z','#b23848','#743749',2)
        form('M0 23 Q-25 -23 0 -42 Q22 -15 4 23Z','#ffc56b')
        line('#673544',2,-6,22,-4,33,4,33,7,22)
        box(-6,28,13,12,'#6e3343')
      })
    }
    for(let j=0;j<(ice?93:32);j++){
      const x=mod(noise(j+535)*1140+t*15-scroll*(.3+noise(j)*.5),1140)-75
      const y=mod(noise(j+448)*358+t*(ice?36:13),358)
      if(ice)dot(x,y,1+noise(j+18)*2,'#fffdfabc')
      else if(city)flash(x,y,4+2*sin(t+j),'#fcdeffbb')
      else oval(x,y,5,1.9,ink?'#fba89fd9':'#ffefa3a3',null,1,t+j)
    }
  }
  function platform(x,y,k,active){
    const edge=active?'#ffdc6a':'#97e3cb'
    local(x,y,k,0,()=>{
      oval(0,8,153,34,'#31253f')
      form('M-152 0 Q-147 44 -108 47 L-89 81 L-44 71 L-11 100 L36 68 L87 86 L107 49 Q147 43 153 0Z',
        sky(5,91,'#976559','#4b455e','#263050'),night,3)
      form('M-114 16 L-90 67 L-47 66 L-54 20Z M36 12 L74 72 L92 33Z','#c49362')
      oval(0,0,153,29,color('#69bb6d','#c3effe','#eca852','#7544a1'),night,4)
      oval(0,-4,145,22,color('#b6e68c','#fffaff','#ffe399','#c887ec'),edge,5)
      oval(0,-4,123,14,null,active?'#fffcc3':'#ffffff88',2)
      if(active)glow(0,-22,140,'#ffdf6b58')
      for(let d of [-1,1]){
        for(let j=0;j<5;j++)dot(d*(116-j*3),19+j*7,6-j*.6,j%2?'#418359':'#a9cf5d')
        for(let j=0;j<3;j++){
          const xx=d*(102+j*15),h=15+noise(j)*16
          line('#337461',2,xx,2,xx+d*3,-h)
          dot(xx+d*3,-h,5-j*.9,j===2?'#fc7044':warm)
        }
      }
    })
  }
  function groundArt(scroll){
    const trim=color('#499460','#5298bd','#b56439','#62459e')
    box(0,ground-8,960,96,sky(ground-8,463,trim,night))
    for(let j=0;j<20;j++){
      const x=j*57-mod(scroll,57)
      poly('#27193e63',x,ground+26,x+30,ground+25,x+51,ground+75,x+9,ground+104)
      strokeGrain(x,j)
    }
    box(0,ground-8,960,28,color('#a4d45a','#f1feff','#ffcb74','#865fc6'))
    box(0,ground+21,960,5,trim)
    box(0,ground+1,960,4,color('#dffe91','#96dcec','#fff0ae','#7efbff'))
    for(let j=0;j<23;j++){
      const x=j*48-mod(scroll,48)
      line('#fff8dc67',2,x,ground+12,x+20,ground+12)
      line('#2c345f71',2,x+23,ground+16,x+41,ground+16)
    }
    for(let i=0;i<11;i++){
      const x=i*133-mod(scroll,133)-45
      const n=i+floor(scroll/133)
      const k=noise(n+51)
      if(city){
        block(x-10,ground-27,30,23,5,'#412471')
        line('#f692fb',2,x-4,ground-21,x+1,ground-16,x-4,ground-11)
        line('#a9fff8',2,x+5,ground-21,x+10,ground-16,x+5,ground-11)
      }else{
        for(let j=0;j<6;j++){
          const h=8+noise(n+64*j)*23
          poly(ice?'#aae4fb':sand?'#9f7443':'#448d58',x+j*6,ground-6,x+j*9-7,ground-h,x+j*7+5,ground-6)
        }
        if(k>.46)dot(x+19,ground-25,5,ice?'#ffffff':sand?'#ff8b3d':'#fffd8b')
      }
    }
  }
  function strokeGrain(x,j){
    line('#dbc1926e',3,x+16,ground+38,x+25,ground+34,x+29,ground+43)
    if(j%2)line('#715081',2,x+32,ground+51,x+57,ground+48)
  }
  function head(id,joy,eyes,moving){
    const fur=roster[id].color
    const dark=['#713043','#226454','#81524e','#6d3b6a'][id]
    const shade=['#d95632','#37ad72','#e4aa6d','#e65d87'][id]
    const eyeColor=['#8a4730','#296059','#5c4266','#5963a5'][id]
    const time=s.time
    if(id===0){
      for(const side of [-1,1])local(side*33,-23,side,.08*side*sin(time*4),()=>{
        form('M-21 2 L-10 -42 L0 -35 L8 -49 Q25 -32 20 -2Z',fur,night,4)
        form('M-11 -4 L-5 -29 L3 -22 L10 -31 L12 -4Z','#813e49')
      },1)
    }
    if(id===3)for(const side of [-1,1])local(side*36,-4,side,side*(.12*sin(time*6)+moving*.19),()=>{
      for(let j=-1;j<=1;j++)local(3,j*12,1,j*.78,()=>{
        form('M0 -5 Q31 -20 40 -5 L36 0 L43 7 Q25 20 0 4Z',sky(-12,15,'#ff9dbb','#fa487b'),night,3.4)
        line('#ffcecb',2.8,9,0,29,-5)
      })
    },1)
    if(id===2){
      for(const d of [-1,1]){
        oval(d*46,-3,24,12,'#ffc99b',night,3,.4*d)
        dot(d*39,-21,24,'#e28b45',night,4)
        dot(d*39,-21,14,'#aa5638',night,2)
        dot(d*43,-16,8,'#ffb853',night,2)
        line('#ffe498',3,d*44,-39,d*52,-34,d*55,-27)
      }
      for(let j=0;j<12;j++){
        const a=j*tau/12,x=cos(a)*39,y=sin(a)*29
        dot(x,y,17,sky(y-16,y+14,'#fffcec','#f6d897'),night,2)
      }
    }
    if(id===1){
      for(const j of [-1,1])dot(j*30,-24,22,fur,night,4)
    }
    oval(0,0,id===2?42:53,id===1?37:42,sky(-42,38,fur,fur,shade),night,3.7)
    if(id===0){
      form('M-24 -32 L-20 -16 L-10 -34 L-6 -21 L1 -35Z','#bc442d')
      form('M-48 10 Q-28 -6 5 8 Q37 -7 49 6 Q48 35 6 41 Q-28 40 -48 10Z','#ffe5bb')
    }
    if(id===1){
      oval(4,17,42,17,'#e2f6ae')
      for(const d of [-1,1]){
        dot(d*30,-18,18,'#b4f292')
        dot(d*45,-5,3,'#3b9864')
      }
      local(-4,-39,1,.08*sin(s.time*7),()=>{
        line('#247552',4,0,2,0,-14)
        form('M0 -12 Q-25 -5 -24 -30 Q-5 -32 0 -12Z','#7fcd42',night,2.5)
        form('M0 -11 Q2 -38 25 -32 Q23 -9 0 -11Z','#ccdf48',night,2.5)
      })
    }
    if(id===2){
      for(let i=-2;i<=2;i++){
        const x=i*16,y=-30+3*abs(i)
        dot(x,y,14,'#fffae7')
        oval(x+1,y+6,8,4,'#ebd8ad')
      }
    }
    if(id===3){
      oval(4,18,37,19,'#ffe2cb')
      for(let j=-1;j<=1;j++)oval(3+j*11,-21,3,5,'#ea4e83',null,0,.2*j)
    }
    for(const j of [-1,1]){
      const x=(id===1?30:21)*j+5,y=id===1?-19:-3
      if(joy||!eyes){
        local(x,y,1,0,()=>form('M-8 3 Q0 -9 8 3',null,night,4))
      }else{
        oval(x,y,10,13.5,'#fff9ec',night,1.7)
        oval(x+1,y,8,12,eyeColor)
        oval(x+2,y-2,6.8,9,night)
        dot(x-2,y-6,3.6,'#fff')
        dot(x+3,y+4,1.8,'#fff8d7')
      }
      oval(32*j+5,id===1?2:12,8,4,'#fa80859e')
      line('#fff3d899',1.4,33*j+4,id===1?4:14,33*j+6,id===1?0:10)
      if(id===3)dot(40*j-1,6,2.5,'#ffe7e9')
    }
    if(id!==1)oval(7,10,5,3.5,dark)
    if(joy)form('M-4 14 Q9 16 19 14 Q8 35 -4 14Z','#eb5556',dark,2.2)
    else if(id===1)form('M-17 7 Q7 20 26 7',null,dark,3)
    else form('M-4 14 Q2 20 7 13 Q13 20 19 14',null,dark,2.3)
    if(id===0)local(-22,-37,1,-.31,()=>{
      form('M-26 2 Q-24 -26 0 -24 Q18 -22 23 -4 L34 0 Q20 7 -26 2Z','#38a899',night,3)
      line('#ffe6a0',4,-24,-4,21,-8)
      dot(-3,-24,5,'#ffdd56',night,2)
    })
    if(id===3)local(6,-37,1,.15,()=>{
      line(night,9,-48,3,42,3)
      for(const j of [-1,1]){
        dot(j*19,-1,16,'#ffbc57',night,3)
        dot(j*19,-1,11,sky(-11,12,'#1e476c','#2b89b2','#8bede9'),night,2)
        strokeGlass(j*19)
      }
    })
  }
  function strokeGlass(x){line('#fff9d7',2,x-7,0,x-4,-6,x,-8)}
  function critter(id,x,y,k,d,mode,delay=0){
    const t=s.time+delay,run=mode==='run',jump=mode==='jump',celebrate=mode==='joy'
    const f=sin(t*(run?17:4.3)),ranked=rank(id)
    const rise=jump?5:run?abs(f)*6:celebrate?abs(sin(t*5))*10:f*1.7
    const coat=['#278f93','#c67836','#a74d75','#594ca0'][id]
    const scarf=['#ffbd2f','#ff7156','#1ca898','#ffb43b'][id]
    local(x,y,k*d,0,()=>{
      if(ranked>1||celebrate)glow(0,-65,91,ranked===3?'#fff37599':'#fff4bf54')
      for(let j=0;j<ranked-1;j++)flash(-54+102*j,-113+8*sin(t*5+j),7,gold,t)
      local(0,-rise,1,run?.09:jump?-.12:.025*f,()=>{
        if(id===0)local(-26,-31,1,-.12+.1*sin(t*6),()=>{
          form('M4 18 C-61 37 -84 -12 -61 -52 C-43 -83 -9 -65 -18 -41 C-22 -24 -43 -31 -41 -43 C-53 -25 -39 -10 -11 -10Z',sky(-60,23,'#ffb453','#dc532f'),night,3.5)
          form('M-63 -45 Q-78 -19 -48 -2 Q-66 -21 -54 -52Z','#ffe097')
          form('M-65 -22 Q-53 13 -17 10 Q-52 7 -65 -22Z','#a54128')
        })
        if(id===3)form('M-23 -18 Q-64 -6 -83 -43 Q-57 -35 -44 -48 L-21 -33Z','#f274aa',night,3.2)
        block(-48,-66,34,48,10,'#975337',night,3)
        block(-53,-69,44,13,6,'#e6af54',night,3)
        for(const j of [-1,1]){
          const angle=jump?j*.83:run?j*f*.82:.15*j
          local(j*13,-22,1,angle,()=>{
            block(-10,0,20,20,6,coat,night,2.7)
            block(-12,10,29,13,6,'#683857',night,2.8)
            box(-10,18,24,3,'#e8b868')
          })
        }
        form('M-28 -26 Q-34 -57 -19 -65 H20 Q37 -48 30 -21 Q-4 -12 -28 -26Z',coat,night,3.4)
        line('#e0a664',6,-13,-63,21,-26)
        local(-21,-58,1,sin(t*6)*.11,()=>{
          form('M1 -4 Q-33 -2 -41 -14 L-37 0 L-46 4 Q-30 14 3 5Z',scarf,night,2.6)
        })
        for(const j of [-1,1]){
          const r=celebrate?j*-1.8:jump?j*-1.24:run?f*j*1.17:-.32*j
          local(24*j,-49,1,r,()=>{
            block(-8,-1,17,20,7,coat,night,2.6)
            oval(1,20,9,8,'#fff0ce',night,2.7)
          })
        }
        local(0,-89,1,f*.042,()=>head(id,celebrate,(t+id*.7)%3.4<3.24,run||jump))
        form('M-23 -57 Q-2 -48 26 -56 L20 -42 L5 -36 L-15 -43Z',scarf,night,2.8)
        if(ranked>1)star(3,-47,8)
        if(ranked===3){
          local(-10,-139,1,-.15,()=>{
            form('M-15 4 L-21 -16 L-6 -10 L0 -26 L8 -10 L21 -17 L15 4 Z','#ffca46',night,2.4)
            line('#fff1af',2.8,-12,-1,13,-1)
            dot(0,-8,4,'#ff7071')
          })
        }
      })
    },k)
  }

  function chip(str,x,y,w,px=30,tone=warm,bg='#25223ef2',edge='#ffffff70'){
    const h=px+18
    block(x-w/2,y-h/2,w,h,h/2,bg,edge,2)
    type(str,x,y+1,px,tone,w-21)
  }
  function arrow(x,y,d,col){
    line(col,7,x-6*d,y-11,x+5*d,y,x-6*d,y+11)
  }
  function ribbon(y){
    box(0,y,960,540-y,sky(y,540,'#463853',night,'#181932'))
    box(0,y,960,4,'#ffdb7a')
    box(0,y+5,960,2,'#9b775a')
  }
  function menuCard(o,i){
    const x=247+i*466,on=i===s.selected
    const y=on?402:410
    const fg=on?night:'#fff4db',accent=on?'#833746':aqua
    block(x-220,y+6,440,119,22,'#111529')
    block(x-220,y,440,119,22,on?sky(y,y+119,'#fffbd6','#ffda88'):'#383453',on?'#ffb838':'#71658a',4)
    if(on){
      dot(x-181,y+58,23,'#f78542','#9b4135',2)
      line('#fffee0',6,x-191,y+58,x-184,y+66,x-170,y+50)
    }else arrow(x-179,y+58,i?1:-1,fg)
    const u=x+16
    type(o.label,u,y+34,37,fg,319)
    if(o.job){
      const a=o.job.fruit
      star(u-(a?88:36),y+85,20,-.14)
      type('× '+o.job.stars,u-(a?32:-22),y+86,32,fg)
      if(a){
        apple(u+37,y+84,19,.1)
        type('× '+a,u+92,y+86,32,fg)
      }
    }else{
      const text=o.kind==='train'?(s.bank<o.cost?'需'+o.cost+'经验 · 暂不足':'耗'+o.cost+'经验 · 空中双收'):
        o.kind==='rest'?'体力 +3':o.kind==='drill'?'全员经验 +2':roster[o.id].trait
      type(text,u,y+84,31,accent,335)
    }
  }
  function campArt(){
    const report=s.phase==='report',pair=s.phase==='pair'
    const duo=report||pair
    const ids=report?s.active:pair?s.options[s.selected].ids:s.options.map(o=>o.id)
    const joined=skills(ids)
    const heading=report?s.detail:pair?'搭档 '+(s.selected+1)+' / '+s.options.length:
      s.phase==='contract'?region+'委托':s.phase==='recruit'?'邀请同行':'出发前整备'
    const t=s.time
    chip(heading,480,121,284,36,gold,night,'#ffde7f')
    ids.forEach((id,i)=>{
      const x=219+i*522,lit=duo||i===s.selected
      const y=304+sin(t*2+i)*3
      if(lit){
        glow(x,y-83,164,'#fff3b19c')
        for(let n=0;n<6;n++){
          const q=t*1.6+n*tau/6
          flash(x+cos(q)*124,y-98+sin(q)*85,9+cos(2*q)*4,'#fffac9',sin(q)*.3)
        }
      }
      platform(x,y+4,1,lit)
      oval(x,y,69,11,'#33273c46')
      const size=(lit?1.26:1.12)+(s.event==='select'&&s.eventAge<13&&lit?.06*sin(s.eventAge/13*PI):0)
      critter(id,x,y,size,i?-1:1,report?'joy':'idle',i*.36)
      const leveled=report&&rank(id)>s.arrival.before[i]
      const label=roster[id].name+'  '+(leveled?s.arrival.before[i]+'→':'')+rank(id)+'级'
      chip(label,x,346,leveled?265:214,31,lit?night:warm,lit?roster[id].color:night,night)
    })
    if(report){
      for(let j=0;j<48;j++){
        const x=noise(607+j)*960
        const y=mod(noise(644+j)*410+s.age*1.7,450)-57
        local(x,y,1,t*4+j,()=>box(-3,-7,6,14,[gold,aqua,'#fff5cd','#ff728e'][j%4]))
      }
    }
    if(s.phase==='supply'){
      chip('体力 '+s.hp+' / '+skills(ids).capacity,480,214,224,32)
      chip('经验 '+s.bank,480,277,204,32,gold)
      if(s.event==='locked')chip(s.detail,480,343,294,30,'#ffa683')
    }else{
      const y=217+sin(t*3)*5
      glow(480,y,87,'#ffffb798')
      dot(480,y,48,'#322641d9',warm,3)
      dot(480,y,42,null,'#ffd485a6',2)
      if(friends||pair)heart(480,y,31,'#ff6387')
      else star(480,y,31,.12*sin(t*2))
      const note=pair?'默契 '+joined.bond:report&&training?'经验 '+s.bank:
        report&&travel&&s.latest!==null?roster[s.latest].name+'入队':'伙伴 '+s.team.length+' / 4'
      chip(note,480,313,211,30)
    }
    ribbon(388)
    if(!duo){s.options.forEach(menuCard);return}
    if(pair){
      for(const d of [-1,1]){
        const x=480+391*d
        dot(x,462,32,gold,'#ffefb0',3)
        arrow(x,462,d,night)
      }
      type(ids.map(id=>roster[id].trait).join('  +  '),480,434,35,warm,671)
      type('体力 '+joined.capacity+'  ·  '+(joined.link?'默契首摘双星':'结伴一次点亮双星'),480,495,32,aqua,678)
    }else{
      star(246,431,22)
      type('× '+s.stars,310,433,34,warm)
      apple(430,431,22)
      type('× '+s.fruits,492,433,34,warm)
      heart(605,433,22,'#ff6686')
      type('余力 '+s.hp,691,433,32,warm)
      const gain=s.active.map(id=>roster[id].name+' +'+(s.stars+Number(id===0))).join('    ')
      const toll=s.arrival.fatigue?'    翻山消耗 '+s.arrival.fatigue:''
      type('经验    '+gain+toll,480,497,32,aqua)
    }
  }

  function beacon(x){
    local(x,ground,1,0,()=>{
      oval(0,3,70,9,'#3824493b')
      block(-8,-221,16,221,6,'#844d49',night,3)
      box(-4,-210,4,205,'#e8a96a')
      const a=sin(s.time*6)*6
      poly('#d63c59',5,-211,106,-207+a,87,-170+a,102,-143+a,5,-148)
      line('#ffd978',4,7,-206,102,-202+a)
      star(48,-179+a*.55,18,.2)
      dot(0,-221,12,gold,night,3)
      block(-38,-65,76,65,9,'#984d40',night,4)
      block(-43,-68,86,23,6,'#eea14d',night,3)
      box(-7,-67,14,63,gold)
      box(-37,-42,74,6,'#582f43')
    })
  }
  function nodeArt(x,index){
    const current=index===s.cursor
    const t=s.time*4+index,high=171+sin(t)*4,low=298+cos(t)*4
    for(let i=0;i<5;i++)dot(x,210+i*12,3,night,warm,1.2)
    for(const y of [high,low]){
      if(current)glow(x,y,65,'#fff7b2ec')
      dot(x,y,36,'#402c4fc2',current?'#fff5ca':'#ffefdd9a',3)
      if(current)flash(x+26,y-27,9+sin(t*1.6)*4,'#fffeea',.1)
    }
    star(x,high,26,sin(t)*.15)
    if(s.link)star(x-28,high-15,15,-.35)
    apple(x,low,24,.13*sin(t))
    if(current&&s.stars<s.mission.stars){
      const dx=x-103
      const go=abs(s.x-camera()-dx)<48&&s.height===0
      block(dx-45,367,90,49,15,go?'#fffbd5':gold,night,3)
      line(night,5,dx-30,392,dx-21,382,dx-12,392)
      line(night,5,dx-21,383,dx-21,400)
      type('跳',dx+16,394,30,night)
    }
  }
  function onFoot(scroll){
    const t=s.time
    const trace=s.past[max(0,s.past.length-23)]||{x:s.x,h:0,face:s.face}
    const x=s.x-scroll,y=ground-s.height
    const bx=clamp(min(x-95,trace.x-scroll),42,960)
    const by=ground-trace.h
    const moving=abs(s.vx)>12
    if(moving&&s.height===0){
      for(let i=0;i<6;i++){
        const f=mod(t*1.8+i/6,1)
        dot(x-(f*91+23)*s.face,ground-6-f*(18+sin(i)*8),7-f*5,'#fff3d88e')
      }
    }
    oval(bx,ground+1,38,7,'#26194058')
    oval(x,ground+1,50-s.height*.12,8,'#26194065')
    critter(s.active[1],bx,by,.72,trace.face,trace.h?'jump':moving?'run':'idle',.24)
    if(s.armed){
      glow(x,y-60,111,'#6affdfcf')
      for(let j=0;j<3;j++){
        const a=t*6+j*tau/3
        flash(x+cos(a)*76,y-66+sin(a)*76,15,'#fff9af',a*.3)
      }
    }
    critter(s.active[0],x,y,.9,s.face,s.height?'jump':moving?'run':'idle')
    if(['star','both','fruit','cast'].includes(s.event)&&s.eventAge<28){
      const p=s.eventAge/28
      for(let i=0;i<14;i++){
        const a=i*tau/14
        const d=52+noise(i+7)*67*p
        flash(x+cos(a)*d,y-68+sin(a)*d-p*16,(1-p)*14,i%2?warm:s.event==='fruit'?aqua:gold,a+p)
      }
    }
  }
  function runArt(scroll){
    groundArt(scroll)
    if(s.finish-scroll<1010)beacon(s.finish-scroll)
    for(let i=s.cursor;i<s.nodes.length;i++){
      const x=s.nodes[i].x-scroll
      if(x>1040)break
      nodeArt(x,i)
    }
    onFoot(scroll)
    ribbon(422)
    const fruit=s.mission.fruit
    const bonus=training?'双收 '+(s.armed?'就绪':'×'+s.charges):friends?
      (s.link?'默契双星':'默契 '+skills(s.active).bond):s.mission.kind==='fruit'?'果园采收':'追星快递'
    const danger=s.hp<=1
    const reminder=advice()
    const event=['star','both','fruit','cast'].includes(s.event)&&s.eventAge<31
    heart(66,461,24,'#ff6582')
    type(s.hp+' / '+s.energyCap,159,462,36,danger?'#ff9787':warm)
    star(312,459,23)
    type(s.stars+' / '+s.mission.stars,405,462,36,s.stars>=s.mission.stars?aqua:warm)
    if(fruit){
      apple(554,458,23)
      type(s.fruits+' / '+fruit,643,462,36,s.fruits>=fruit?aqua:warm)
    }
    chip(bonus,fruit?829:755,460,fruit?203:283,30,gold,'#3f3658','#78608c')
    type(reminder,480,515,31,danger&&!s.reason?'#ffc287':'#caf7fa')
    if(event)chip(s.detail,480,114,s.event==='fruit'?306:244,31,warm,night,gold)
  }
  function draw(ctx){
    g=ctx
    g.save()
    try{
      g.lineJoin='round';g.lineCap='round'
      box(0,0,960,540,night)
      const running=s.phase==='run',scroll=running?camera():s.score*317
      worldArt(scroll)
      if(running)runArt(scroll)
      else campArt()
    }finally{g.restore();g=null}
  }
  return {step,draw,snapshot,reset}
}
