// 仅供本地试片。原场景函数直接取自对应交付版本，未重写玩法。
const rescueGames={quest:function nativeClip(config){
    const create=(function createScene(config){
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
})
    const bind=(function withQuestArt(create,options={}){
  return function make(config){
    const {world,composition}=config
    const requested=config.engine==='quest'&&(
      (world==='ink'&&composition==='waterwheel')||(world==='neon'&&composition==='station'))
    const core={...config}
    delete core.composition
    const scene=create(core)
    if(!requested)return scene
    if(options.quality==='off'||typeof OffscreenCanvas!=='function'||typeof Path2D!=='function'||typeof Proxy!=='function'){
      options.onFallback?.()
      return scene
    }
    const ratio=options.quality==='low'?.625:options.quality==='high'?1.5:1
    const still=!!(config.reducedMotion||options.still||ratio<1)
    const H=388,pad=still?0:104,span=960+2*pad
    const {sin,cos,PI}=Math
    let g,cache,time=0
    function put(x,y,k,fn,angle=0,ky=k){
      g.save();g.translate(x,y);g.rotate(angle);g.scale(k,ky);fn();g.restore()
    }
    function fill(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
    function shape(c,d){g.fillStyle=c;g.fill(new Path2D(d))}
    function line(c,w,d){g.strokeStyle=c;g.lineWidth=w;g.stroke(new Path2D(d))}
    function oval(c,x,y,w,h,a=0){
      g.beginPath();g.ellipse(x,y,w,h,a,0,2*PI);g.fillStyle=c;g.fill()
    }
    function band(y,h,...colors){
      const ramp=g.createLinearGradient(0,y,0,y+h)
      colors.forEach((c,i)=>ramp.addColorStop(i/(colors.length-1),c))
      return ramp
    }
    function light(x,y,r,c){
      const ramp=g.createRadialGradient(x,y,0,x,y,r)
      ramp.addColorStop(0,c);ramp.addColorStop(1,c.slice(0,7)+'00')
      fill(ramp,x-r,y-r,2*r,2*r)
    }
    function sky(...colors){fill(band(0,H,...colors),-pad,0,span,H)}
    function shore(y,col,glint,x){
      fill(col,-pad,y,span,H-y)
      for(let i=0;i<15;i++){
        const v=i*4+i*i*.34
        fill(glint,x-46+40*sin(i*5.8)-i*3,y+v,76+cos(i*2.4)*54+i*5,1+i*.24)
      }
    }
    function bamboo(x,y,a,k){
      put(x,y,k,()=>{
        for(let i=0;i<6;i++){
          const b=-i*77
          fill('#163e41',-9,b-74,18,76)
          fill('#346558',2,b-73,5,75)
          fill('#558367',-11,b-78,22,5)
          if(i<2)continue
          const d=i%2?1:-1
          put(0,b,d,()=>{
            line('#153842',3,'M0 0Q47 -48 102 -36')
            shape('#19504c','M22 -15Q39 -2 75 -1Q59 -17 22 -15M46 -26Q44 -49 75 -74Q72 -47 46 -26M60 -33Q102 -36 113 4Q83 -6 60 -33M84 -36Q115 -62 152 -47Q111 -34 84 -36')
          },0,1)
        }
      },a)
    }
    let wheel
    function rotor(){
        for(let i=0;i<14;i++){
          put(0,0,1,()=>{
            shape('#874539','M-4 2L-6 -87L4 -87L4 2Z')
            fill('#efb376',0,-80,2,72)
            shape('#824438','M-7 -77L-13 -87L13 -93L13 -84L7 -77Z')
            shape('#ffc975','M-14 -88L13 -94L14 -90L-12 -84Z')
          },i*PI/7)
        }
        for(const [rad,w,c] of [[79,10,'#753e31'],[81,3,'#ffd189'],[65,6,'#874732'],[16,9,'#6b3a31']]){
          g.beginPath();g.arc(0,0,rad,0,2*PI);g.strokeStyle=c;g.lineWidth=w;g.stroke()
        }
    }
    function scaffold(){
      shape('#603631','M-8 0L-39 131H-22L1 38L20 131H37L7 0Z')
      shape('#b16a40','M-8 0L-39 131H-31L-3 0ZM4 0L22 118H29Z')
      shape('#754435','M-22 65H21V73H-22Z')
      oval('#ffc476',0,0,12,12);oval('#694134',0,0,6,6)
      shape('#3d5144','M-88 134L-67 126L-20 120L68 124L86 131L47 135Z')
      fill('#7d4835',-52,114,102,14);fill('#e5995b',-58,113,116,5)
      fill('#ffedadb0',-87,136,120,2)
    }
    function mill(){
      const x=208,y=107,r=84
      sky('#358790','#b7dfbd','#fff1c9','#69bbc1')
      light(547,82,194,'#fff2b5bf')
      oval('#fff3cd',544,82,44,44)
      shape('#719f8e85','M-110 180L-110 76Q26 -74 108 120Q190 24 296 136Q345 -20 397 64Q463 160 563 133Q623 28 687 116Q818 -20 868 84Q985 -26 1070 84V253H-110Z')

      shape(band(36,180,'#347f7e','#9cc5a5'),'M-110 40L83 131L237 128L341 196L521 207L663 149L735 134L800 85L857 121L943 58L1070 12V270H-110Z')
      for(const [xx,yy,k] of [[-38,192,1.3],[656,183,.85],[844,147,1]]){
        put(xx,yy,k,()=>{
          shape('#276365','M-118 0L-78 -22H20L60 -32L180 -29V101H-92Z')
          shape('#699b57','M-129 -2L-75 -31H19L75 -42L165 -39L178 -29L31 -17H-75Z')
          shape('#b9cf6b','M-90 -25L-76 -32L16 -34L98 -43L29 -26Z')
          shape(band(-18,116,'#eaffd1','#66bfc1','#f7ffce'),'M-47 -19H-10Q-28 39 -8 90H-82Q-38 43 -47 -19')
          line('#ffffddae',3,'M-60 63Q-44 32 -43 -1M-30 71Q-25 8 -26 -2')
          oval('#b6e2c6',-47,90,56,6)
        })
      }
      const h=226
      shore(h,band(h,H-h,'#afddac','#469fa0','#246b73'),'#ffe8a4a1',523)

      put(x,y,r/85,()=>{
        shape('#235d58','M-369 38L-150 66L-99 67L-70 122L-88 133H-369Z')
        shape('#88ac66','M-318 19L-186 41L-162 30L-95 59L-123 72L-305 63Z')
        shape('#734534','M-290 -77L-73 -57L-67 -46L-280 -59Z')
        shape('#72dfd0','M-294 -82L-66 -65Q-42 -38 -48 113L-80 130Q-28 -50 -67 -54L-267 -72Z')
        shape('#beddb5','M-294 -87L-66 -68L-59 -61L-300 -78Z')
        shape('#d9fff4','M-285 -85L-64 -65Q-25 -31 -43 117Q-40 -26 -67 -63Z')
        oval('#ccf3d8',-62,124,33,8)
      })

      put(x,y,r/85,()=>{
        if(still)rotor()
        else{
          wheel={x,y,k:r/85}
          const back=g
          wheel.canvas=new OffscreenCanvas(192*ratio,192*ratio)
          g=wheel.canvas.getContext('2d',{willReadFrequently:true})
          if(!g)throw Error()
          g.scale(ratio,ratio);g.translate(96,96)
          rotor()
          g=back
        }
        if(still)scaffold()
      })
      for(const [u,k] of [[-55,1],[720,.7],[899,1]]){
        put(u,h,k,()=>{
          fill('#fff3cb',-75,-54,150,54)
          for(let j=-60;j<=54;j+=32){fill('#7d4430',j,-48,18,28);fill('#f0b45c',j+2,-45,8,17)}
          shape('#164447','M-95 -73Q-42 -57 -12 -96H12Q46 -56 92 -73L78 -49H-82Z')
          line('#5fa78b',6,'M-95 -75Q-40 -59 -13 -96H14Q42 -62 91 -74')
        })
      }
      for(const a of [[-30,402,.28,1.1],[23,415,-.16,.88],[959,412,-.26,.97],[999,408,-.02,1.15]])bamboo(...a)
    }
    function metropolis(){
      sky('#171542','#5043a0','#df63aa','#282265')
      light(391,133,221,'#4eddf684')
      light(731,96,152,'#ff5e91a8')

      for(let i=0;i<13;i++){
        const x=-117+99*i,y=86+sin(i*3.71)*38
        fill('#35246185',x,y,86,235)
        fill('#34225577',x+8,y-15,38,17)
        for(let j=0;j<4;j++)fill('#f5ade65a',x+8,y+11+j*10,53,3)
      }
      const x=484
      put(x,0,1.14,()=>{
        shape('#221846','M-88 315L-19 -30H17L78 315Z')
        shape('#463082','M-43 318L-12 -18H2L26 315Z')
        fill('#8ba3df',-9,0,4,305)


        for(const [y,a,k] of [[57,-.19,1],[107,-.19,.77]]){
          put(0,y,k,()=>{
            shape('#1a1745','M-147 0C-95 20 95 20 147 0L142 12Q119 49 0 44Q-119 49 -142 12Z')
            shape('#316ab4','M-148 0C-115 32 123 24 147 0Q94 43 -95 33 -148 0')
            line('#5eecff',6,'M-147 0C-110 35 129 26 147 0')
            line('#ff86cc',4,'M-129 22Q-60 62 111 31')
            for(let i=-5;i<=5;i++)fill('#a7ebfc',i*18,34-i*i*.32,11,4)
            shape('#6159aa','M-149 0Q-106 -49 145 -19L147 0Q95 23 -146 0Z')
            shape('#66dbe9','M-135 0Q-94 -39 139 -16Q90 15 -135 0')
            shape('#292358','M-113 1Q-86 -29 103 -14Q64 3 -113 1')
            shape('#302061','M-59 -2L-36 -39H48L67 -6Z')
            line('#ff80b4',4,'M-35 -33L45 -33')
          },a)
        }
      },0,.78)
      for(const side of [-1,1]){
        put(480,0,side,()=>{
          for(const [u,y,w,col] of [[204,21,81,'#403080'],[287,77,102,'#281856'],[365,-37,159,'#201747']]){
            shape(col,'M'+u+' '+y+'l'+w+' -44v410l-'+w+' 30Z')
            fill('#241744',u+6,y-36,13,37)
            for(let i=0;i<9;i++){
              const z=y+22+i*22
              shape(i%3?'#5084c4':'#9c72eb','M'+(u+11)+' '+z+'l'+(w-22)+' -19v5l-'+(w-22)+' 20Z')
            }
            fill('#fc8dcb',u+2,y-1,4,125)
          }
          shape('#161541','M449 0H588V411H506L487 287L451 191Z')
          shape('#34234e','M334 34L388 21V145L334 138Z')
          shape('#2cbfda','M337 38L383 28V141L337 134Z')
          shape('#1e164b','M343 43L378 32V133L343 127Z')
          fill('#d77dcd',354,48,11,65)
        },0,1)
      }
      const h=244
      fill('#241953',-114,h,1198,10);fill('#62dde1',-114,h+1,1198,2)
      shore(h+10,band(h+10,H-h,'#191444','#5f4194','#301b56'),'#ce8fdc66',566)
      for(const [u,c] of [[15,'#a963ce'],[299,'#49c5e0'],[754,'#eb709c']]){
        for(let i=0;i<7;i++)fill(c,u+13*sin(i),h+14+i*10,86-9*i,3)
      }
    }
    function prepare(){
      cache=new OffscreenCanvas(Math.ceil(span*ratio),Math.ceil(H*ratio))
      g=cache.getContext('2d',{willReadFrequently:true})
      g.scale(cache.width/span,cache.height/H)
      g.translate(pad,0);g.lineCap='round';g.lineJoin='round'
      if(world==='ink')mill()
      else metropolis()
      const fog=world==='ink'?'#c1ead2':'#18183f'
      fill(band(76,309,fog+'00',fog+'58',fog+'80',fog+'2f'),-pad,76,span,312)
    }
    let dest,proxy,waiting,first,start,applied,off=false
    function abandon(){
      cache=wheel=dest=proxy=null
      off=true
      options.onFallback?.()
    }
    function bind(ctx){
      // In the studio this calls the native background first. Install only
      // after a complete 1540x415 sky, before the actors and targets.
      function drawImage(image,...args){
        ctx.drawImage(image,...args)
        if(!waiting)return
        waiting=false
        const [x,y]=args
        if(args.length!==2||!Number.isInteger(x)||y!==0||image.width!==1540||image.height!==415)return
        if(first){
          if(first!==image||x!==start+1540)return
        }else{
          if(x>0||x< -1540)return
          start=x
          if(x+1540<960){waiting=true;first=image;return}
        }
        const dx=pad?Math.round(pad*sin(start*PI/770)):0
        ctx.drawImage(cache,dx-pad,0,span,H)
        if(wheel){
          g=ctx
          try{
            put(wheel.x+dx,wheel.y,wheel.k,()=>{
              put(0,0,1,()=>g.drawImage(wheel.canvas,-96,-96,192,192),-.18*time)
              scaffold()
            })
          }finally{g=null}
        }
        applied=true
      }
      return new Proxy({drawImage},{
        get(o,k){
          if(Object.hasOwn(o,k))return o[k]
          const v=ctx[k]
          return typeof v==='function'?(o[k]=v.bind(ctx)):v
        },
        set(_,k,v){ctx[k]=v;return true}
      })
    }
    return {...scene,
      step(dt,input){time+=dt;return scene.step(dt,input)},
      reset(){time=0;return scene.reset()},
      draw(ctx){
        if(off||options.enabled&&!options.enabled())return scene.draw(ctx)
        if(!cache){
          try{prepare()}catch{abandon();return scene.draw(ctx)}finally{g=null}
        }
        if(dest!==ctx){dest=ctx;proxy=bind(ctx)}
        waiting=true;first=null;applied=false
        try{scene.draw(proxy)}finally{waiting=false;first=null}
        if(applied)options.onDraw?.()
        else abandon()
      }
    }
  }
})
    let draws=0
    const scene=bind(create,{})(config)
    if(!config.composition||!false)return scene
    return {...scene,draw(ctx){
      const old=draws
      scene.draw(ctx)
      if(draws!==old+1)throw Error("实景构图未绘制")
    }}
  },
relay:function nativeClip(config){
    const create=(function createScene(config){
  const {engine,pattern,feel,world,difficulty,seed,target}=config||{}
  const kind=['sweep','switch','pulse'].indexOf(pattern)
  const hand=['snap','flow','weight'].indexOf(feel),rank=['easy','normal','hard'].indexOf(difficulty)
  if(engine!=='relay'||kind<0||hand<0||rank<0||!['ink','alpine','dusk','neon'].includes(world)||
    !Number.isInteger(seed)||seed<1||seed>9999||!Number.isInteger(target)||target<3||target>7)
    throw new TypeError('双桨灯会配置不完整')
  const gate=kind===0,pass=kind===1,row=kind===2,names=['阿栗','团团']
  const {abs,min,max,round,floor,sin,cos,PI}=Math,tau=2*PI
  const clamp=(x,l=0,r=1)=>min(r,max(l,x)),lerp=(a,b,t)=>a+(b-a)*t
  const travel=[7,12,19][hand],delay=[15,24,34][hand],gap=[9,15,23][hand],windup=[0,4,9][hand]
  const cols=gate?6:5,edge=cols-1
  function hash(n){
    let x=seed+Math.imul(n+91,0x9e3779b9)
    x=Math.imul(x^(x>>>16),0x7feb352d)
    x=Math.imul(x^(x>>>15),0x846ca68b)
    return ((x^(x>>>16))>>>0)/4294967296
  }
  const pos=(lane,i)=>({x:88+i*(784/edge),y:(lane?414:213)+
    (gate?[0,8,-6,7,-5,0]:[0,-4,7,-4,0])[i]*(lane?-1:1)})
  let s
  function report(event,message=''){
    s.event=event;s.message=message;s.serial++;s.age=0
  }
  function turn(){
    const t=s.turns++
    s.window=[.187,.157,.135][rank]
    s.center=.22+hash(301+t*7)*.56
    s.period=[125,108,97][rank]+floor(hash(304+t*7)*22)
    s.deadline=2*s.period+[65,45,30][rank]
    s.clock=0;s.pending=0
    s.reverse=!!s.active
  }
  function segment(){
    const n=s.score*43,previousActor=s.active
    const side=hash(2+n)<.5?1:-1
    const along=i=>side===1?i:edge-i
    const leader=Number(hash(n+3)<.5)
    s.direction=side;s.start=along(0);s.finish=along(edge);s.leader=leader
    s.active=leader;s.carrier=leader;s.handed=false;s.transfer=0;s.cross=-1
    s.previous=null;s.move=0;s.queued='';s.hold=0;s.repeat=0;s.stalled=false
    s.steps=0;s.cost=0;s.latched=[false,false];s.plates=[];s.gates=[];s.roads=[];s.fares=[]
    s.positions=[s.start,s.start]
    if(gate){
      const one=1+floor(hash(n+4)*2),two=3+floor(hash(n+5)*2)
      s.plates[leader]=along(one);s.plates[1-leader]=along(two)
      s.gates[leader]=along(3+floor(hash(n+6)*2))
      s.gates[1-leader]=along(1+floor(hash(n+7)*2))
      s.capacity=10+[10,7,4][rank]
    }else if(pass){
      s.positions[1-leader]=s.finish
      // 路费全部可见。步行、过桥、接应者返回灯亭都扣同一袋路钱。
      for(let id=0;id<2;id++){
        s.roads[id]=Array.from({length:edge},(_,i)=>1+floor(hash(n+9+id*4+i)*(id===leader?4:2)))
      }
      s.fares=[0,1+floor(hash(n+17)*4),1+floor(hash(n+18)*4),1+floor(hash(n+19)*4),0]
      const fare=(id,i,j)=>s.roads[id].slice(min(i,j),max(i,j)).reduce((a,b)=>a+b,0)
      const total=i=>fare(leader,s.start,i)+s.fares[i]+2*fare(1-leader,s.finish,i)
      const best=min(total(1),total(2),total(3))
      // 给最省路线留出试错余量。若三条路太接近，拉开一座较贵渡口的费用。
      const slack=[6,4,2][rank],end=[1,2,3].sort((i,j)=>total(j)-total(i))[0]
      s.fares[end]+=max(0,best+slack+1-total(end))
      s.capacity=best+slack
    }else{
      s.active=s.turns?previousActor:leader
      s.capacity=[9,7,6][rank]
      s.rest=true;s.streak=0;turn()
    }
    if(!row||!s.score)s.energy=s.capacity
    s.phase='play'
  }
  function reset(){
    s={status:'playing',score:0,phase:'play',tick:0,serial:0,held:0,event:'ready',age:200,message:'',
      rounds:[],wait:0,switches:0,bumps:0,reason:'',opens:0,passes:0,moves:0,walking:0,
      turns:0,streak:0,misses:0,strokes:0,perfect:0,rests:0,rest:false,clock:0,
      pending:0,lastStroke:null,beatAge:100,reverse:false,period:0,center:0,window:0,deadline:0}
    segment()
  }
  reset()
  const isOpen=id=>s.latched[id]||s.positions[1-id]===s.plates[1-id]
  const meet=()=>pass&&!s.handed&&s.positions[0]===s.positions[1]&&s.fares[s.positions[0]]>0
  const meter=(clock=s.clock)=>{
    if(!row)return 0
    const fraction=1-abs(clock%s.period/(s.period/2)-1)
    return s.reverse?1-fraction:fraction
  }
  const landing=()=>meter(s.clock+(s.pending||windup))
  function lose(reason,text){
    s.status='lost';s.phase='end';s.reason=reason;s.move=0;s.queued='';s.transfer=0
    report('lost',text)
  }
  function success(){
    s.score++
    s.rounds.push({score:s.score,cost:s.cost,left:s.energy,steps:s.steps,cross:s.cross,
      carrier:s.carrier,active:s.active,positions:s.positions.slice(),strokes:s.strokes,rests:s.rests,misses:s.misses})
    s.queued='';s.stalled=true
    if(s.score>=target){
      s.status='won';s.phase='end';report('won','两位搭档把灯送到了！')
    }else{
      s.phase='celebrate';s.wait=39
      report('lit',row?'双桨合拍，又亮起一盏灯':'两人接力，灯笼点亮了')
    }
  }
  function pay(amount){
    if(s.energy<amount){
      lose('fare','路钱不够了，记得给回程留钱')
      return false
    }
    s.energy-=amount;s.cost+=amount
    return true
  }
  function land(){
    if(gate&&s.positions.every(i=>i===s.finish)||pass&&s.handed&&s.positions[s.carrier]===s.finish){
      success();return
    }
    if(s.energy===0)lose(gate?'steps':'fare',gate?'脚力用完了，先让同伴踩住踏板':'路钱用完了，换座渡口试试')
  }
  function choose(id){
    if(s.active===id)return
    if(pass&&s.handed){report('stay','灯已交接，送回灯亭就好');return}
    s.active=id;s.switches++;s.stalled=true
    report('change')
  }
  function command(key){
    if(key==='u'||key==='d'){choose(+(key==='d'));return}
    if(key==='a'){
      if(meet()){
        const i=s.positions[0],price=s.fares[i]
        if(!pay(price))return
        s.carrier=1-s.leader;s.active=s.carrier;s.handed=true;s.passes++
        s.cross=i;s.transfer=24;s.stalled=true
        report('pass','灯交到'+names[s.carrier]+'手里，沿原路送回灯亭')
      }else if(pass&&s.handed)command(s.finish?'r':'l')
      else choose(1-s.active)
      return
    }
    const id=s.active,from=s.positions[id],to=from+(key==='l'?-1:1)
    if(to<0||to>=cols){s.stalled=true;return}
    if(gate&&s.gates[id]===to&&!isOpen(id)){
      s.bumps++;s.stalled=true;pay(1)
      report('closed','桥没开，换'+names[1-id]+'去踩踏板')
      land();return
    }
    const price=gate?1:s.roads[id][min(from,to)]
    if(!pay(price))return
    s.steps++;s.moves++;s.previous=from;s.positions[id]=to;s.move=travel
    if(gate&&to===s.gates[id]&&!s.latched[id]){
      s.latched[id]=true;s.opens++;report('crossed','过桥后门会保持开启')
    }else if(gate&&to===s.plates[id]&&!s.latched[1-id])report('plate','踩住了！换'+names[1-id]+'过桥')
    else if(meet())report('meet')
    else report('walk')
  }
  function walk(held,pressed){
    const axis=Number(!!(held&2))-Number(!!(held&1))
    if(!axis||s.repeat!==axis){s.hold=0;s.stalled=false}
    s.repeat=axis
    const heldTicks=s.hold++
    const direct=pressed&16?'a':pressed&4?'u':pressed&8?'d':pressed&3&&axis?axis<0?'l':'r':''
    const auto=axis&&!s.stalled&&heldTicks>=delay&&(heldTicks-delay)%gap===0?(axis<0?'l':'r'):''
    if(s.move>0||s.transfer>0){
      if(direct)s.queued=direct
      if(s.move)s.walking++
      if(s.move>0&&!--s.move)land()
      else if(s.transfer>0&&!--s.transfer)land()
      if(s.phase!=='play'||s.move||s.transfer)return
    }
    const cmd=direct||s.queued||auto
    s.queued=''
    if(cmd)command(cmd)
  }
  function stroke(late=false){
    const mark=meter(),delta=abs(mark-s.center)
    const ok=!late&&delta<=s.window,perfect=ok&&delta<=s.window*.44
    s.lastStroke={id:s.active,mark,center:s.center,grade:late?'late':perfect?'perfect':ok?'good':'miss'}
    s.beatAge=0;s.active=1-s.active;s.pending=0
    if(ok){
      s.streak++;s.strokes++
      if(perfect){
        s.perfect++
        report('perfect',s.energy===s.capacity?'正中金心，体力已满':'正中金心，补一点体力')
        s.energy=min(s.capacity,s.energy+1)
      }
      else{s.energy--;report('good','接住了，换'+names[s.active]+'划桨')}
    }else{
      s.streak=0;s.misses++;s.energy=max(0,s.energy-2)
      report(late?'late':'miss',late?'错过了，换搭档再来':'划空了，连划重算')
    }
    if(s.streak===2){
      success()
      if(s.status==='won'||s.energy>0)return
      s.wait=0
    }
    if(s.energy===0){lose('tired','体力用完了，划进金心或按 ↓ 休息');return}
    turn()
  }
  function paddle(pressed){
    if(s.pending){
      s.clock++
      if(!--s.pending)stroke(s.clock>=s.deadline)
      return
    }
    if(pressed&8){
      if(s.rest){
        s.rest=false;s.rests++;s.streak=0;s.active=1-s.active
        const gain=min(2,s.capacity-s.energy)
        s.energy+=gain
        report('rest',(gain?'换手休息，体力 +'+gain:'体力已满，换手休息')+'，连划重算')
        turn();return
      }
      report('used','每盏灯只能休息一次')
    }else if(pressed&(16|4|(s.active?2:1))){
      if(windup){s.pending=windup;report('swing')}
      else stroke()
      return
    }else if(pressed&3)report('other','轮到'+names[s.active]+'了')
    s.clock++
    if(s.clock>=s.deadline)stroke(true)
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    const h=(input.left?1:0)|(input.right?2:0)|(input.up?4:0)|(input.down?8:0)|(input.action?16:0)
    const press=h&~s.held;s.held=h;s.tick++;s.age++;s.beatAge++
    if(s.wait){
      if(!--s.wait){segment();s.stalled=true;s.repeat=Number(!!(h&2))-Number(!!(h&1));report('ready')}
      return
    }
    if(row)paddle(press)
    else walk(h,press)
  }
  const role=()=>names[s.active]
  const action=()=>row?'划桨':meet()?'交灯':pass&&s.handed?'回亭':'换人'
  function hint(){
    if(s.status!=='playing'||s.wait)return s.message
    if(row){
      if(s.pending)return '正在落桨'
      if(s.message&&s.age<43)return s.message
      if(s.energy<=2&&s.rest)return '体力低，按 ↓ 休息或瞄准金心'
      return role()+'来划，白箭头进绿区就按，金心能回体'
    }
    if(s.message&&s.age<50)return s.message
    if(gate){
      if(s.latched.every(Boolean))return '桥都通了，让两人走到'+(s.finish?'右':'左')+'边灯亭'
      if(isOpen(1-s.active)&&!s.latched[1-s.active])return '保持踩住，换'+names[1-s.active]+'过桥'
      if(s.latched[s.active]||s.active===s.leader&&!s.latched[1-s.active])
        return '走到发光踏板，帮'+names[1-s.active]+'开桥'
      if(!isOpen(s.active)&&!s.latched[s.active])return '换'+names[1-s.active]+'踩亮踏板'
      return role()+(s.latched[1-s.active]?'过桥去灯亭':'先过桥，再帮同伴开路')
    }
    if(s.handed)return '把灯送回'+(s.finish?'右':'左')+'边的灯亭'
    if(meet())return '两人对齐，按交灯花 '+s.fares[s.positions[0]]+' 枚'
    return '两人走到同一渡口。数字是路费，留钱回亭'
  }
  function pose(id){
    if(row)return {x:id?615:345,y:298+sin(s.tick*.06)*4}
    const dest=pos(id,s.positions[id])
    if(id!==s.active||!s.move)return dest
    const src=pos(id,s.previous),p=1-s.move/travel
    const k=hand===2?p*p*(3-2*p):hand===1?(1-cos(p*PI))*.5:1-(1-p)**2
    return {x:lerp(src.x,dest.x,k),y:lerp(src.y,dest.y,k)-sin(PI*p)*[13,21,29][hand]}
  }
  function snapshot(){
    const states=names.map((name,id)=>({id,name,col:s.positions[id],active:s.active===id,...pose(id)}))
    return {engine,world,pattern,difficulty,feel,target,seed,status:s.status,score:s.score,hint:hint(),tick:s.tick,
      phase:s.phase,event:s.event,serial:s.serial,age:s.age,reason:s.reason,held:s.held,
      active:s.active,actors:states,action:action(),leader:s.leader,carrier:s.carrier,direction:s.direction,
      start:s.start,finish:s.finish,cols:row?0:cols,rows:2,move:s.move,queued:s.queued,
      travel,repeatDelay:delay,repeatGap:gap,energy:s.energy,capacity:s.capacity,cost:s.cost,steps:s.steps,
      moves:s.moves,walking:s.walking,switches:s.switches,bumps:s.bumps,opens:s.opens,wait:s.wait,
      platforms:row?[]:states.map(({id})=>Array.from({length:cols},(_,i)=>pos(id,i))),
      plates:s.plates.slice(),gates:s.gates.slice(),open:gate?[isOpen(0),isOpen(1)]:[],latched:s.latched.slice(),
      roads:s.roads.map(r=>r.slice()),fares:s.fares.slice(),canPass:meet(),handed:s.handed,transfer:s.transfer,
      passes:s.passes,cross:s.cross,clock:s.clock,deadline:s.deadline,period:s.period,center:s.center,
      window:s.window,meter:meter(),landing:landing(),pending:s.pending,reverse:s.reverse,windup,rest:s.rest,rests:s.rests,
      streak:s.streak,misses:s.misses,strokes:s.strokes,perfect:s.perfect,turns:s.turns,
      lastStroke:s.lastStroke&&{...s.lastStroke},history:s.rounds.map(r=>({...r,positions:r.positions.slice()}))}
  }
// 河谷、栈道与角色均按逻辑像素手绘。风景只取当前时钟，不修改玩法状态。
  const alpine=world==='alpine',ink=world==='ink',night=world==='neon'
  const palette={
    ink:['#69bfc5','#ffeabe','#538f94','#176670','#4c9d96','#24605a','#1f5459','#94be6a','#fff3bd'],
    alpine:['#429fe9','#fff4d0','#64b2d7','#275e95','#83b6d9','#3c719e','#285780','#f3ffff','#fff4b6'],
    dusk:['#9e6eae','#ffcf8d','#e4826d','#8d4566','#df8060','#a84952','#783648','#ffce6c','#fff09e'],
    neon:['#211750','#c348a3','#824aa5','#201344','#693596','#392267','#271a56','#5ae9e5','#ffbf7f']
  }[world]
  const [skyTop,skyLow,waterTop,waterLow,far,mid,near,leaf,sun]=palette
  const navy='#15293c',paper='#fff7db',honey='#ffc746',mint='#8cf7bc',red='#fc4f41'
  const hue=['#ff8939','#5ee2d3'],shade=['#bf3f2b','#11637c']
  let c,t
  const rnd=n=>hash(8000+n)
  function grad(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
    return g
  }
  function paint(fill,stroke,width=2){
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function box(x,y,w,h,r,f,l,b){
    c.beginPath();c.roundRect(x,y,w,h,r);paint(f,l,b)
  }
  function oval(x,y,a,b,f,l,w,ang=0){
    c.beginPath();c.ellipse(x,y,a,b,ang,0,tau);paint(f,l,w)
  }
  function path(f,l,w,...p){
    c.beginPath();c.moveTo(p[0],p[1])
    for(let k=2;k<p.length;k+=2)c.lineTo(p[k],p[k+1])
    if(f)c.closePath()
    paint(f,l,w)
  }
  function curve(x,y,bx,by,ex,ey,color,width){
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(bx,by,ex,ey);paint(null,color,width)
  }
  function local(x,y,k,theta,fn){
    c.save();c.translate(x,y);c.rotate(theta);c.scale(k,k);fn();c.restore()
  }
  function text(v,x,y,size,color=paper,width=500,stroke=null){
    c.font='900 '+size+'px "Microsoft YaHei UI","PingFang SC",sans-serif'
    c.textAlign='center';c.textBaseline='middle'
    if(stroke){c.strokeStyle=stroke;c.lineWidth=5;c.strokeText(v,x,y,width)}
    c.fillStyle=color;c.fillText(v,x,y,width)
  }
  function spark(x,y,k,f){
    local(x,y,k,0,()=>path(f,null,0,0,-11,3,-3,10,0,3,3,0,11,-3,3,-10,0,-3,-3))
  }
  function halo(x,y,r,col){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col+'c0');g.addColorStop(1,col+'00')
    oval(x,y,r,r,g)
  }
  function pine(x,y,k){
    local(x,y,k,0,()=>{
      box(-2,-25,4,26,2,'#5c4a49')
      for(let j=0;j<3;j++){
        const a=20-4*j,b=-8-j*16
        path(j===2?'#2e7080':'#1c5362',null,0,-a,b,0,b-35,a,b,0,b-5)
        if(alpine)path('#f6ffff',null,0,-a*.86,b-5,0,b-35,a*.82,b-4,1,b-13,-5,b-9)
      }
    })
  }
  function roof(x,y,k){
    local(x,y,k,0,()=>{
      box(-16,-88,32,88,1,near)
      for(let j=0;j<3;j++){
        const h=-27-j*25,w=36-j*5
        for(let i=-1;i<=1;i++)box(i*9-2,h+2,4,13,1,sun)
        path(near,null,0,-w,h-8,-w*.72,h-5,-8,h-17,0,h-25,9,h-17,w*.72,h-5,w,h-8,w*.72,h,-w*.72,h)
        curve(-w,h-8,0,h+3,w,h-8,'#d4b576',2)
      }
      path(null,near,3,0,-122,0,-90)
    })
  }
  function palm(x,y,k){
    local(x,y,k,0,()=>{
      curve(0,0,4,-38,-8,-71,near,7)
      for(const side of [-1,1])for(let i=0;i<4;i++)local(-8,-70,1,side*(i*.43-.79),()=>{
        path(i%2?near:'#6c4454',null,0,0,0,side*24,-12,side*45,0,side*48,10,side*23,-1)
      })
    })
  }
  function scenery(){
    const horizon=row?245:292
    box(0,0,960,540,0,grad(0,horizon,skyTop,skyLow))
    const sx=night?315:alpine?665:ink?583:397,sy=night?102:ink?103:112
    halo(sx,sy,146,sun)
    oval(sx,sy,night?57:43,night?57:43,sun)
    if(night)for(let i=0;i<6;i++)box(sx-58,sy+5+i*8,116,2+i*.65,0,'#b04994')
    for(let j=0;j<11;j++){
      const x=(rnd(j)*1290+t*(2+j%4))%1290-165,y=68+rnd(j+59)*91
      if(night){spark(x,y,.48,'#fff2b7');continue}
      for(let r=0;r<4;r++)oval(x+29*r,y+sin(r*2)*5,21+r*5,4+rnd(j*5+r)*7,'#fff7dc54')
    }
    if(ink){
      for(let j=0;j<2;j++)for(let i=0;i<15;i++){
        const x=i*79-70+j*27,y=horizon+8,h=67+136*rnd(200+i+j*29)-j*44,w=39+rnd(i+140)*38
        c.beginPath();c.moveTo(x-w,y);c.bezierCurveTo(x-w*.5,y-h*.3,x-w*.64,y-h,x-6,y-h)
        c.bezierCurveTo(x+w*.68,y-h-11,x+w*.34,y-h*.19,x+w,y);paint(grad(y-h,h,j?mid:far,'#a9d4bc'))
        for(let r=0;r<5;r++)oval(x+8*r-22,y-h+4+sin(r)*6,9,5,j?'#327876':'#669b87')
      }
      for(let j=0;j<8;j++)oval(105*j+40,horizon-39-rnd(j+22)*31,125,9,'#ecffe45e')
      roof(793,horizon-9,1.5);roof(154,horizon-5,.8)
      for(let j=0;j<3;j++){
        const x=349+35*j+sin(t*.21)*16,y=89+sin(3*j+1)*13
        for(const k of [-1,1])curve(x,y,x+5*k,y-6,x+12*k,y-6+sin(t*2+j)*5,near,2)
      }
    }else if(alpine){
      for(let j=0;j<2;j++)for(let i=-1;i<8;i++){
        const x=i*161+70+j*32,y=horizon+8,h=88+123*rnd(250+i)-j*61,w=148
        path(j?mid:far,null,0,x-w,y,x,y-h,x+w,y)
        path(j?near:'#6697c4',null,0,x-25,y,x,y-h,x+w,y)
        path('#fffaf0',null,0,x-w*.49,y-h*.51,x,y-h,x+w*.46,y-h*.54,x+25,y-h*.69,x+7,y-h*.6,x-6,y-h*.76,x-32,y-h*.58,x-38,y-h*.66)
        path('#cee5f4',null,0,x,y-h,x+w*.46,y-h*.54,x+25,y-h*.69,x+7,y-h*.6)
      }
      for(let j=0;j<33;j++)pine(j*32,horizon-rnd(j+820)*12,.38+rnd(j+350)*1.05)
      for(const x of [301,734]){
        box(x-36,horizon-42,72,41,4,'#804738')
        box(x-16,horizon-34,32,23,3,honey)
        path('#ab4452',null,0,x-49,horizon-41,x,horizon-89,x+49,horizon-41)
        path(null,'#fffae8',10,x-49,horizon-41,x,horizon-89,x+49,horizon-41)
      }
    }else if(night){
      for(let j=0;j<2;j++)for(let i=-1;i<21;i++){
        const x=i*54+j*19,y=horizon-18-rnd(i+j*31+465)*(j?112:178)
        box(x,y,56,290-y,3,j?near:far)
        if(i%4===0)path(null,mid,6,x+10,y-37,x+10,y)
        box(x+6,y,5,43,1,i%2?'#fd8dca':'#84f7ff')
        for(let u=0;u<4;u++)for(let v=0;v<6;v++)if(rnd(i*36+u*6+v+900)>.43)
          box(x+14+u*10,y+10+v*16,6,7,1,v%2?'#ffe99f':'#73c6ff')
      }
      const x=716
      path(near,null,0,x-45,horizon,x-12,117,x-4,57,x+4,57,x+12,117,x+45,horizon)
      for(let j=0;j<2;j++)oval(x,115+13*j,42-j*8,9,near,j?'#fe77ce':'#90ffff',4)
      curve(-10,173,468,280,970,172,near,16);curve(-10,171,468,278,970,170,'#ff83cf',3)
    }else{
      for(let j=0;j<3;j++)for(let i=-1;i<4;i++){
        const x=i*395+j*137,y=horizon-129+j*39+rnd(78+i)*32
        c.beginPath();c.moveTo(x-356,horizon);c.quadraticCurveTo(x-133,y+53,x,y)
        c.quadraticCurveTo(x+110,y+73,x+423,horizon);paint(j===2?mid:j?'#d96a55':'#ea9a63')
        curve(x-300,horizon-7,x-128,y+53,x,y,'#ffe591',3)
      }
      for(const x of [146,740]){
        const y=horizon-97
        box(x,y,56,102,3,'#a04446')
        for(let i=0;i<3;i++)box(x+9+i*14,y+9,8,20,4,sun)
        oval(x+28,y,28,23,'#963d46')
        path(null,'#963d46',3,x+28,y-18,x+28,y-40)
        for(let i=0;i<4;i++)box(x+40+i*22,y+42+7*i,33,100,4,'#a84b44')
        palm(x-22,horizon,1.27);palm(x+124,horizon,.73)
      }
    }
    box(0,horizon,960,540-horizon,0,grad(horizon,540-horizon,waterTop,waterLow))
    for(let i=0;i<95;i++){
      const y=horizon+4+rnd(1200+i)*(537-horizon)
      box(rnd(1300+i)*960+13*sin(i+t),y,9+rnd(i+1410)*49,1.8,1,'#d6fffb47')
    }
    for(let i=0;i<19;i++)oval(sx+sin(i*99+t*.8)*23,horizon+6+9*i,8+rnd(i+777)*36,1.7,'#ffe09183')
    for(let i=0;i<18;i++){
      const x=(rnd(i+1900)*1100+t*8)%1100-70,y=(rnd(i+1970)*590+t*(alpine?19:5))%590-25
      oval(x,y,alpine?3:4,alpine?3:1.9,alpine?'#ffffffcb':'#ffdf87bf',null,0,t+i)
    }
  }
  function lantern(x,y,k,lit=true){
    local(x,y,k,sin(t*3+x)*.055,()=>{
      const dark='#883229'
      if(lit)halo(0,0,52,'#ffe067')
      path(null,dark,4,0,22,0,36)
      path(null,honey,4,-3,32,-4,43,4,43,3,32)
      oval(0,0,25,26,lit?'#ff7840':'#576577',dark,3)
      oval(0,0,16,25,lit?'#ffbd39':'#839296',dark,2)
      oval(0,0,9,24,lit?'#ffed83':'#8ea8ae')
      for(const y of [-27,21])box(-13,y,26,7,3,dark,honey,2)
      spark(0,-1,.87,lit?'#fffde2':navy)
    })
  }
  function friend(id,x,y,k,active,face,paddle=false){
    const fox=!id,sway=sin(t*3+id)*2,blink=sin(t*1.72+id*34)>.985
    const happy=s.wait||s.status==='won',tired=s.status==='lost'
    const hop=happy&&!tired?abs(sin(s.tick*.17+id)) *10:0
    local(x,y-hop,k,0,()=>{
      if(active)halo(0,-40,85,hue[id])
      if(fox){
        local(-face*17,-20,1,-face*(.48+sin(t*4)*.12),()=>{
          c.scale(face,1)
          c.beginPath();c.moveTo(9,4);c.bezierCurveTo(-34,21,-55,-3,-41,-43)
          c.bezierCurveTo(-38,-24,-11,-35,9,4);paint('#f76c20','#783440',3)
          path('#fff2d4',null,0,-42,-39,-30,-29,-23,-25,-33,-24,-29,-17,-41,-21,-46,-12)
        })
      }else oval(-face*25,-24,13,14,paper,'#2a6c79',3)
      for(const d of [-1,1]){
        const step=s.move&&active?sin(t*37)*d*5:0
        oval(14*d,-6+step,12,7,'#394463',navy,2)
      }
      oval(0,-28,29,24,grad(-50,47,hue[id],shade[id]),navy,3)
      oval(1,-25,19,16,fox?'#ffcd72':'#baffeb')
      for(const d of [-1,1])oval(26*d,-28+sway,9,13,fox?'#b6452c':'#3da7ad',navy,2,d*.35)
      local(0,sway+(paddle&&active?sin(t*8)*1.5:0),1,sin(t*2+id)*.045,()=>{
        const scarf=fox?'#a51d35':'#fa9e27'
        path(scarf,navy,2,-face*12,-45,-face*58,-49+sway,-face*52,-39,-face*57,-35+sway,-face*19,-30)
        box(-30,-51,60,15,7,scarf,navy,2)
        oval(12*face,-38,6,6,honey,'#84322c',2)
        if(fox){
          for(const d of [-1,1]){
            path('#ff8732','#773633',3,d*42,-62,d*38,-111,d*9,-90)
            path('#a43b46',null,0,d*35,-77,d*34,-99,d*18,-82)
          }
        }else{
          for(const d of [-1,1])local(18*d,-91,1,d*.24+.055*sin(t*4),()=>{
            oval(0,-11,13,27,'#fff5d6','#145875',3)
            oval(0,-11,6,18,'#ffcabf')
          })
        }
        const border=fox?'#863739':'#155976'
        oval(0,-69,43,33,grad(-106,68,fox?'#ffba40':'#7dfff1',fox?'#f86921':'#22a3ae'),border,3)
        if(fox){
          path('#fff3ce',null,0,-39,-71,-24,-67,-9,-62,0,-68,11,-62,26,-67,39,-71,30,-51,8,-39,-9,-39,-32,-50)
          oval(0,-55,31,15,'#fff3ce')
          path('#f07928',null,0,-10,-75,0,-63,11,-75)
        }else{
          oval(face*2,-66,36,26,'#fff6df')
          local(-24,-94,1,sin(t*3)*.12,()=>{
            for(let j=0;j<5;j++)oval(9*cos(tau*j/5),9*sin(tau*j/5),6,6,'#ffe07f','#c55d26',1)
            oval(0,0,5,5,'#ed7545')
          })
        }
        local(face*5,tired?4:0,1,0,()=>{
          for(const d of [-1,1]){
            oval(d*23,-57,7,3,'#f99479')
            if(blink||happy||tired)curve(d*15-5,-68,d*15,tired?-61:-77,d*15+5,-68,navy,3)
            else{
              oval(d*15,-69,5.8,8.3,navy)
              oval(d*15+1,-72,2.6,3,'white')
              oval(d*15-2,-65,1.5,1.5,'#96ccc9')
            }
          }
          oval(0,-59,4,2.9,fox?'#533040':'#cb6952')
          if(tired)curve(-5,-50,0,-57,5,-50,navy,2)
          else for(const d of [-1,1])curve(0,-57,2*d,-50,7*d,-55,navy,2)
        })
      })
    })
  }
  function island(x,y,id){
    local(x,y,1,0,()=>{
      oval(0,31,62,12,'#102f4844')
      path(grad(2,37,'#d08850','#82444a'),navy,3,-61,-1,-50,29,-28,33,-12,43,14,37,32,40,50,24,60,1)
      for(let j=0;j<5;j++)path(null,'#5e344468',3,-40+j*20,8,-35+j*20,21,-37+j*20,27)
      oval(0,3,63,18,night?'#365183':'#568a60',navy,3)
      oval(0,-3,63,17,grad(-20,35,leaf,alpine?'#b5e5ed':night?'#407ac6':'#78a55c'),navy,3)
      oval(0,-4,51,12,night?'#4d6192':'#fff0b6b8')
      for(const side of [-1,1]){
        for(let j=0;j<3;j++)oval(side*(49+j*4),3-j*4,4,8,j%2?leaf:'#388e73',null,0,side*j*.5)
        oval(side*51,3,4,4,id?paper:honey)
      }
    })
  }
  function jetty(x,y,k){
    local(x,y,k,0,()=>{
      box(-45,-75,90,79,6,'#a84639',navy,3)
      box(-30,-59,60,60,2,grad(-55,55,'#ed712e','#ffcf53'),navy,4)
      for(const d of [-1,1]){
        box(d*37-4,-74,8,76,2,'#f88d49',navy,2)
        box(d*40-8,-9,16,12,2,navy)
      }
      path(grad(-110,41,'#30748c','#193b56'),navy,3,-61,-81,-42,-83,0,-113,42,-83,61,-81,42,-68,-42,-68)
      path(null,honey,5,-61,-81,-40,-75,40,-75,61,-81)
      oval(0,-114,6,7,honey,navy,2)
      lantern(0,-44,.68,s.wait||s.status==='won')
    })
  }
  function coin(x,y,price,scale=1,highlight=false){
    local(x,y,scale,0,()=>{
      oval(0,3,21,21,'#af5027',navy,3)
      oval(0,0,21,21,highlight?mint:honey,navy,3)
      oval(0,-1,16.5,16.5,null,highlight?'#f1fff4':'#fff2b2',2)
      text(price,0,0,31,navy,30)
    })
  }
  function arrow(x,y,dir,col,scale=1){
    local(x,y,scale,0,()=>{
      c.scale(dir,1)
      path(col,navy,3,-18,-7,0,-7,0,-16,20,0,0,16,0,7,-18,7)
    })
  }
  function bridge(a,b){
    for(const n of [-9,7])curve(a.x,a.y+n,b.x-(b.x-a.x)/2,(a.y+b.y)/2+20+n,b.x,b.y+n,'#52353a',6)
    for(let i=0;i<=10;i++){
      const v=i/10
      local(lerp(a.x,b.x,v),lerp(a.y,b.y,v)+v*(1-v)*42,1,(b.y-a.y)/(b.x-a.x)+(.5-v)*.31,()=>{
        box(-8,-13,16,23,3,i%2?'#d58d4f':'#f6bb73','#63383b',2)
        box(-4,-8,8,3,1,'#ffe5ac')
      })
    }
  }
  function gateway(i){
    const a=pos(i,s.gates[i]),up=isOpen(i)
    local(a.x,a.y,1,0,()=>{
      if(!up)box(-34,-83,68,78,5,'#531f30ad',navy,3)
      for(const d of [-1,1]){
        box(d*41-7,-89,14,92,4,'#b8483c',navy,3)
        box(d*41-8,-79,16,9,2,honey)
        box(d*41-9,-12,18,16,2,navy)
      }
      box(-55,-99,110,15,6,up?mint:'#f96248',navy,3)
      if(up){
        if(s.positions[i]!==s.gates[i])arrow(0,-42,s.direction,mint,.94)
      }else{
        for(let j=0;j<4;j++)box(-32+j*19,-84,7,78,2,'#872e3a','#e45a38',2)
        c.beginPath();c.arc(0,-52,13,PI,tau);paint(null,paper,8)
        box(-23,-52,46,36,7,hue[1-i],navy,3)
        oval(0,-38,5,6,navy);box(-3,-38,6,14,2,navy)
      }
    })
  }
  function drawRoutes(){
    if(pass)for(let i=1;i<edge;i++){
      const a=pos(0,i),b=pos(1,i),active=meet()&&i===s.positions[0]
      const x=a.x
      for(const d of [-1,1])path(null,active?mint:'#473343',4,x+13*d,a.y,x+13*d,b.y-12)
      for(let j=1;j<10;j++)box(x-16,a.y+18*j,32,6,3,active?mint:'#f1bc7b','#473343',1.8)
    }
    for(let i=0;i<2;i++){
      for(let j=0;j<edge;j++)bridge(pos(i,j),pos(i,j+1))
      for(let j=0;j<=edge;j++){
        const {x,y}=pos(i,j)
        island(x,y,i)
        if(j===s.finish&&(gate||i!==s.leader))jetty(x,y-5,.9)
        if(gate&&j===s.plates[i]){
          const lit=s.positions[i]===j||s.latched[1-i]
          oval(x,y+1,44,14,lit?mint:honey,navy,3)
          oval(x,y-4,39,12,lit?mint:hue[i],navy,3)
          if(!lit){
            halo(x,y-28,46,honey)
            local(x,y-43+sin(t*4)*5,1,PI/2,()=>arrow(0,0,1,honey))
          }
        }
      }
      if(gate)gateway(i)
      if(pass)for(let j=0;j<edge;j++){
        const a=pos(i,j),b=pos(i,j+1)
        coin((a.x+b.x)/2,(a.y+b.y)/2+3,s.roads[i][j])
      }
    }
    for(const i of [1-s.active,s.active]){
      const a=pose(i),active=s.active===i,face=gate?s.direction:i===s.leader?s.direction:s.handed?s.direction:-s.direction
      if(active){
        oval(a.x,a.y,49,13,'#ffe88060',paper,4)
        oval(a.x,a.y,44,9,null,honey,2)
      }
      friend(i,a.x,a.y-3,.87,active,face)
      if(active){
        const yy=max(84,a.y-(i?pass?109:127:115)+3*sin(t*5)),xx=pass&&i?a.x+50:a.x
        if(!s.move)path(honey,navy,3,xx-15,yy-7,xx+15,yy-7,xx,yy+9)
      }
      if(pass&&s.carrier===i&&!s.transfer)lantern(a.x+face*37,a.y-33,.61)
    }
    if(pass){
      for(let i=1;i<edge;i++){
        const joint=meet()&&s.positions[0]===i,x=pos(0,i).x
        const y=264
        if(joint)halo(x,y,53,mint)
        box(x-49,y-25,98,50,18,joint?'#126259':'#2a364b',joint?mint:paper,3)
        text('↕',x-23,y-1,36,joint?mint:paper,35)
        coin(x+15,y-2,s.fares[i],.94,joint)
      }
      if(s.transfer){
        const v=1-s.transfer/24,a=pose(s.leader),b=pose(1-s.leader)
        lantern(lerp(a.x,b.x,v)+s.direction*(37+sin(v*PI)*48),lerp(a.y,b.y,v)-33,.61+sin(v*PI)*.32)
      }
    }
  }
  function skiff(){
    const rock=sin(t*2.3)*4
    for(let j=0;j<3;j++){
      const x=112+j*361,y=268+9*sin(t*2+j)
      oval(x,y+21,60,7,'#a4faff66')
      path('#bd4540',navy,3,x-37,y,x+37,y,x+26,y+15,x-26,y+15)
      lantern(x,y-27,.9,true)
    }
    for(let j=0;j<6;j++)curve(196-j*9,339+j*3,480,352+j*3,766+j*8,338+j*3,waterTop,4)
    local(480,294+rock,1,.013*sin(t*2),()=>{
      path(grad(-20,80,'#8d4e33','#4d2840'),navy,5,-286,-26,-224,-5,224,-5,286,-26,233,34,143,55,-143,55,-233,34)
      box(-247,-22,494,34,12,'#663337',navy,4)
      for(let j=-5;j<=5;j++)box(j*42-15,-16,34,16,3,'#aa6242')
      for(const side of [-1,1]){
        const x=side*242
        path(null,navy,9,x,-17,x,-125,side*207,-144)
        lantern(side*209,-103,.81)
      }
      curve(-242,-125,0,-86,242,-125,navy,3)
      for(let j=-4;j<=4;j++)path(j%2?honey:'#dc5141',navy,2,j*41-13,-109-j*j*.5,j*41+13,-109-j*j*.5,j*41,-86-j*j*.5)
      for(let i=0;i<2;i++){
        const side=i?1:-1,x=side*137,active=i===s.active
        if(active){
          oval(x,-10,81,17,honey,navy,3)
          path(honey,navy,4,x-15,-180,x+15,-180,x,-162)
        }
        friend(i,x,-4,1.23,active,-side,true)
      }
      path(grad(1,46,'#f48942','#a33833'),navy,5,-277,-20,-219,2,219,2,277,-20,217,31,145,54,-145,54,-217,31)
      path(null,honey,5,-258,-6,-208,15,208,15,258,-6)
      for(let i=-3;i<=3;i++)spark(i*42,31,.95,honey)
      for(let i=0;i<2;i++){
        const d=i?1:-1,x=d*136
        const swing=s.beatAge<30&&s.lastStroke?.id===i?sin(s.beatAge/30*PI):0
        local(x,-28,1,-d*(.91-.56*swing+.07*sin(t*3)),()=>{
          box(-6,-25,12,135,6,'#e79b4d',navy,3)
          box(-16,76,32,64,13,hue[i],navy,4)
          box(-10,87,20,8,4,paper)
        })
        if(swing>0)for(let j=0;j<7;j++)oval(x+d*(48+j*12),66-swing*sin(j)*25,7,3,'#deffff')
      }
      lantern(0,-23,1.3,true)
    })
    // 两次连续命中点亮一盏灯，刻度与判定共用同一浮点位置。
    const start=100,w=760,cx=start+w*s.center,r=s.window*w
    box(62,365,836,85,37,navy+'ee','#fff0ce',3)
    box(start,398,w,20,10,'#52617a')
    for(let i=0;i<25;i++)box(start+w*i/24-1,393,3,29,1,'#b6c5d988')
    box(cx-r,386,2*r,44,15,mint,'#1b8e78',3)
    box(cx-r*.44,386,2*r*.44,44,15,honey,'#ffefb0',3)
    spark(cx,407,1.6,'#fff5c9')
    if(s.lastStroke&&s.beatAge<27){
      const v=s.lastStroke
      text(({perfect:'金心',good:'好桨 −1',miss:'划空 −2',late:'错过 −2'})[v.grade],480,244-s.beatAge,33,paper,213,navy)
    }
    const mx=start+w*meter()
    halo(mx,406,36,hue[s.active])
    oval(mx,407,17,26,hue[s.active],navy,5)
    oval(mx,404,8,15,paper)
    const px=start+w*landing()
    path(null,paper,3,mx,379,px,379)
    path(paper,navy,3,px-15,365,px+15,365,px,387)
    box(112,438,736,5,2,'#405164')
    box(112,438,max(1,736*(1-s.clock/s.deadline)),5,2,s.clock>s.deadline*.72?red:paper)
  }
  function display(){
    const active=s.active
    box(16,14,215,57,22,navy+'f0',paper,2)
    oval(45,42,16,16,hue[active],paper,2)
    text(role()+(row?'划桨':active?' · 下路':' · 上路'),139,43,29,paper,150)
    box(754,14,190,57,22,navy+'f0',paper,2)
    if(pass)coin(787,40,1,.67)
    else{
      path(honey,null,0,790,22,771,45,785,45,778,64,804,37,791,37,798,22)
    }
    text((gate?'脚力 ':pass?'路钱 ':'体力 ')+s.energy,868,43,30,s.energy<=2?'#ffb29d':paper,134)
    const title=row?'连划 '+s.streak+' / 2':gate?(s.latched.every(Boolean)?'两桥已通':s.latched.some(Boolean)?'还差一座桥':'踩盘开桥'):(s.handed?'送灯回亭':'渡口交灯')
    box(360,14,240,54,23,navy+'e6')
    text(title,480,41,30,paper,208)
    const actionLabel=action()
    box(764,468,177,60,26,'#83442a',navy,3)
    box(764,462,177,60,26,honey,navy,3)
    text(actionLabel,852,493,34,navy,146)
    const middle=row?480:385
    if(row){
      box(19,462,177,60,26,s.rest?mint:'#8999a6',navy,3)
      text(s.rest?'↓ 休息 +2':'已休息',107,493,29,navy,148)
    }
    const note=s.wait?'接力成功，下一盏！':s.status==='won'?'灯会开场！':s.status==='lost'?s.message:
      row?(s.pending?'正在落桨':s.energy<=2&&s.rest?'体力低 · 可休息':'白箭进绿区 · 金心补体'):
      gate?(s.latched.every(Boolean)?'两人都到灯亭':
        s.positions[active]===s.plates[active]&&!s.latched[1-active]?'踩住了 · 换搭档过桥':
        isOpen(active)&&!s.latched[active]?(s.latched[1-active]?'过桥走到灯亭':'过桥后踩另一块彩盘'):'踩住彩盘 · 让搭档过桥'):
      s.handed?'沿路返回灯亭':meet()?'对齐了 · 交灯花 '+s.fares[s.positions[0]]+' 枚':'走到同一列 · 记得留回程路费'
    box(middle-(row?256:357),465,row?512:714,56,22,navy+'e5')
    text(note,middle,493,30,paper,row?483:555)
    if(!row&&s.status==='playing')for(const d of [-1,1])arrow(middle+d*308,493,d,d===(pass&&active!==s.leader&&!s.handed?-s.direction:s.direction)?honey:paper,1.15)
    if(s.wait||s.status==='won')for(let i=0;i<20;i++){
      const a=i*2.4,r=51+(39-s.wait)*3+rnd(i)*60
      spark(480+cos(a)*r*1.7,211+sin(a)*r,1+rnd(i),i%2?paper:honey)
    }
  }
  function draw(ctx){
    c=ctx;t=s.tick/60
    c.save()
    try{
      c.lineCap='round';c.lineJoin='round'
      scenery()
      if(row)skiff()
      else drawRoutes()
      display()
    }finally{c.restore()}
  }
  return {step,draw,snapshot,reset}
})
    const bind=(function withQuestArt(create,options={}){
  return function make(config){
    const {world,composition}=config
    const requested=config.engine==='quest'&&(
      (world==='ink'&&composition==='waterwheel')||(world==='neon'&&composition==='station'))
    const core={...config}
    delete core.composition
    const scene=create(core)
    if(!requested)return scene
    if(options.quality==='off'||typeof OffscreenCanvas!=='function'||typeof Path2D!=='function'||typeof Proxy!=='function'){
      options.onFallback?.()
      return scene
    }
    const ratio=options.quality==='low'?.625:options.quality==='high'?1.5:1
    const still=!!(config.reducedMotion||options.still||ratio<1)
    const H=388,pad=still?0:104,span=960+2*pad
    const {sin,cos,PI}=Math
    let g,cache,time=0
    function put(x,y,k,fn,angle=0,ky=k){
      g.save();g.translate(x,y);g.rotate(angle);g.scale(k,ky);fn();g.restore()
    }
    function fill(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
    function shape(c,d){g.fillStyle=c;g.fill(new Path2D(d))}
    function line(c,w,d){g.strokeStyle=c;g.lineWidth=w;g.stroke(new Path2D(d))}
    function oval(c,x,y,w,h,a=0){
      g.beginPath();g.ellipse(x,y,w,h,a,0,2*PI);g.fillStyle=c;g.fill()
    }
    function band(y,h,...colors){
      const ramp=g.createLinearGradient(0,y,0,y+h)
      colors.forEach((c,i)=>ramp.addColorStop(i/(colors.length-1),c))
      return ramp
    }
    function light(x,y,r,c){
      const ramp=g.createRadialGradient(x,y,0,x,y,r)
      ramp.addColorStop(0,c);ramp.addColorStop(1,c.slice(0,7)+'00')
      fill(ramp,x-r,y-r,2*r,2*r)
    }
    function sky(...colors){fill(band(0,H,...colors),-pad,0,span,H)}
    function shore(y,col,glint,x){
      fill(col,-pad,y,span,H-y)
      for(let i=0;i<15;i++){
        const v=i*4+i*i*.34
        fill(glint,x-46+40*sin(i*5.8)-i*3,y+v,76+cos(i*2.4)*54+i*5,1+i*.24)
      }
    }
    function bamboo(x,y,a,k){
      put(x,y,k,()=>{
        for(let i=0;i<6;i++){
          const b=-i*77
          fill('#163e41',-9,b-74,18,76)
          fill('#346558',2,b-73,5,75)
          fill('#558367',-11,b-78,22,5)
          if(i<2)continue
          const d=i%2?1:-1
          put(0,b,d,()=>{
            line('#153842',3,'M0 0Q47 -48 102 -36')
            shape('#19504c','M22 -15Q39 -2 75 -1Q59 -17 22 -15M46 -26Q44 -49 75 -74Q72 -47 46 -26M60 -33Q102 -36 113 4Q83 -6 60 -33M84 -36Q115 -62 152 -47Q111 -34 84 -36')
          },0,1)
        }
      },a)
    }
    let wheel
    function rotor(){
        for(let i=0;i<14;i++){
          put(0,0,1,()=>{
            shape('#874539','M-4 2L-6 -87L4 -87L4 2Z')
            fill('#efb376',0,-80,2,72)
            shape('#824438','M-7 -77L-13 -87L13 -93L13 -84L7 -77Z')
            shape('#ffc975','M-14 -88L13 -94L14 -90L-12 -84Z')
          },i*PI/7)
        }
        for(const [rad,w,c] of [[79,10,'#753e31'],[81,3,'#ffd189'],[65,6,'#874732'],[16,9,'#6b3a31']]){
          g.beginPath();g.arc(0,0,rad,0,2*PI);g.strokeStyle=c;g.lineWidth=w;g.stroke()
        }
    }
    function scaffold(){
      shape('#603631','M-8 0L-39 131H-22L1 38L20 131H37L7 0Z')
      shape('#b16a40','M-8 0L-39 131H-31L-3 0ZM4 0L22 118H29Z')
      shape('#754435','M-22 65H21V73H-22Z')
      oval('#ffc476',0,0,12,12);oval('#694134',0,0,6,6)
      shape('#3d5144','M-88 134L-67 126L-20 120L68 124L86 131L47 135Z')
      fill('#7d4835',-52,114,102,14);fill('#e5995b',-58,113,116,5)
      fill('#ffedadb0',-87,136,120,2)
    }
    function mill(){
      const x=208,y=107,r=84
      sky('#358790','#b7dfbd','#fff1c9','#69bbc1')
      light(547,82,194,'#fff2b5bf')
      oval('#fff3cd',544,82,44,44)
      shape('#719f8e85','M-110 180L-110 76Q26 -74 108 120Q190 24 296 136Q345 -20 397 64Q463 160 563 133Q623 28 687 116Q818 -20 868 84Q985 -26 1070 84V253H-110Z')

      shape(band(36,180,'#347f7e','#9cc5a5'),'M-110 40L83 131L237 128L341 196L521 207L663 149L735 134L800 85L857 121L943 58L1070 12V270H-110Z')
      for(const [xx,yy,k] of [[-38,192,1.3],[656,183,.85],[844,147,1]]){
        put(xx,yy,k,()=>{
          shape('#276365','M-118 0L-78 -22H20L60 -32L180 -29V101H-92Z')
          shape('#699b57','M-129 -2L-75 -31H19L75 -42L165 -39L178 -29L31 -17H-75Z')
          shape('#b9cf6b','M-90 -25L-76 -32L16 -34L98 -43L29 -26Z')
          shape(band(-18,116,'#eaffd1','#66bfc1','#f7ffce'),'M-47 -19H-10Q-28 39 -8 90H-82Q-38 43 -47 -19')
          line('#ffffddae',3,'M-60 63Q-44 32 -43 -1M-30 71Q-25 8 -26 -2')
          oval('#b6e2c6',-47,90,56,6)
        })
      }
      const h=226
      shore(h,band(h,H-h,'#afddac','#469fa0','#246b73'),'#ffe8a4a1',523)

      put(x,y,r/85,()=>{
        shape('#235d58','M-369 38L-150 66L-99 67L-70 122L-88 133H-369Z')
        shape('#88ac66','M-318 19L-186 41L-162 30L-95 59L-123 72L-305 63Z')
        shape('#734534','M-290 -77L-73 -57L-67 -46L-280 -59Z')
        shape('#72dfd0','M-294 -82L-66 -65Q-42 -38 -48 113L-80 130Q-28 -50 -67 -54L-267 -72Z')
        shape('#beddb5','M-294 -87L-66 -68L-59 -61L-300 -78Z')
        shape('#d9fff4','M-285 -85L-64 -65Q-25 -31 -43 117Q-40 -26 -67 -63Z')
        oval('#ccf3d8',-62,124,33,8)
      })

      put(x,y,r/85,()=>{
        if(still)rotor()
        else{
          wheel={x,y,k:r/85}
          const back=g
          wheel.canvas=new OffscreenCanvas(192*ratio,192*ratio)
          g=wheel.canvas.getContext('2d',{willReadFrequently:true})
          if(!g)throw Error()
          g.scale(ratio,ratio);g.translate(96,96)
          rotor()
          g=back
        }
        if(still)scaffold()
      })
      for(const [u,k] of [[-55,1],[720,.7],[899,1]]){
        put(u,h,k,()=>{
          fill('#fff3cb',-75,-54,150,54)
          for(let j=-60;j<=54;j+=32){fill('#7d4430',j,-48,18,28);fill('#f0b45c',j+2,-45,8,17)}
          shape('#164447','M-95 -73Q-42 -57 -12 -96H12Q46 -56 92 -73L78 -49H-82Z')
          line('#5fa78b',6,'M-95 -75Q-40 -59 -13 -96H14Q42 -62 91 -74')
        })
      }
      for(const a of [[-30,402,.28,1.1],[23,415,-.16,.88],[959,412,-.26,.97],[999,408,-.02,1.15]])bamboo(...a)
    }
    function metropolis(){
      sky('#171542','#5043a0','#df63aa','#282265')
      light(391,133,221,'#4eddf684')
      light(731,96,152,'#ff5e91a8')

      for(let i=0;i<13;i++){
        const x=-117+99*i,y=86+sin(i*3.71)*38
        fill('#35246185',x,y,86,235)
        fill('#34225577',x+8,y-15,38,17)
        for(let j=0;j<4;j++)fill('#f5ade65a',x+8,y+11+j*10,53,3)
      }
      const x=484
      put(x,0,1.14,()=>{
        shape('#221846','M-88 315L-19 -30H17L78 315Z')
        shape('#463082','M-43 318L-12 -18H2L26 315Z')
        fill('#8ba3df',-9,0,4,305)


        for(const [y,a,k] of [[57,-.19,1],[107,-.19,.77]]){
          put(0,y,k,()=>{
            shape('#1a1745','M-147 0C-95 20 95 20 147 0L142 12Q119 49 0 44Q-119 49 -142 12Z')
            shape('#316ab4','M-148 0C-115 32 123 24 147 0Q94 43 -95 33 -148 0')
            line('#5eecff',6,'M-147 0C-110 35 129 26 147 0')
            line('#ff86cc',4,'M-129 22Q-60 62 111 31')
            for(let i=-5;i<=5;i++)fill('#a7ebfc',i*18,34-i*i*.32,11,4)
            shape('#6159aa','M-149 0Q-106 -49 145 -19L147 0Q95 23 -146 0Z')
            shape('#66dbe9','M-135 0Q-94 -39 139 -16Q90 15 -135 0')
            shape('#292358','M-113 1Q-86 -29 103 -14Q64 3 -113 1')
            shape('#302061','M-59 -2L-36 -39H48L67 -6Z')
            line('#ff80b4',4,'M-35 -33L45 -33')
          },a)
        }
      },0,.78)
      for(const side of [-1,1]){
        put(480,0,side,()=>{
          for(const [u,y,w,col] of [[204,21,81,'#403080'],[287,77,102,'#281856'],[365,-37,159,'#201747']]){
            shape(col,'M'+u+' '+y+'l'+w+' -44v410l-'+w+' 30Z')
            fill('#241744',u+6,y-36,13,37)
            for(let i=0;i<9;i++){
              const z=y+22+i*22
              shape(i%3?'#5084c4':'#9c72eb','M'+(u+11)+' '+z+'l'+(w-22)+' -19v5l-'+(w-22)+' 20Z')
            }
            fill('#fc8dcb',u+2,y-1,4,125)
          }
          shape('#161541','M449 0H588V411H506L487 287L451 191Z')
          shape('#34234e','M334 34L388 21V145L334 138Z')
          shape('#2cbfda','M337 38L383 28V141L337 134Z')
          shape('#1e164b','M343 43L378 32V133L343 127Z')
          fill('#d77dcd',354,48,11,65)
        },0,1)
      }
      const h=244
      fill('#241953',-114,h,1198,10);fill('#62dde1',-114,h+1,1198,2)
      shore(h+10,band(h+10,H-h,'#191444','#5f4194','#301b56'),'#ce8fdc66',566)
      for(const [u,c] of [[15,'#a963ce'],[299,'#49c5e0'],[754,'#eb709c']]){
        for(let i=0;i<7;i++)fill(c,u+13*sin(i),h+14+i*10,86-9*i,3)
      }
    }
    function prepare(){
      cache=new OffscreenCanvas(Math.ceil(span*ratio),Math.ceil(H*ratio))
      g=cache.getContext('2d',{willReadFrequently:true})
      g.scale(cache.width/span,cache.height/H)
      g.translate(pad,0);g.lineCap='round';g.lineJoin='round'
      if(world==='ink')mill()
      else metropolis()
      const fog=world==='ink'?'#c1ead2':'#18183f'
      fill(band(76,309,fog+'00',fog+'58',fog+'80',fog+'2f'),-pad,76,span,312)
    }
    let dest,proxy,waiting,first,start,applied,off=false
    function abandon(){
      cache=wheel=dest=proxy=null
      off=true
      options.onFallback?.()
    }
    function bind(ctx){
      // In the studio this calls the native background first. Install only
      // after a complete 1540x415 sky, before the actors and targets.
      function drawImage(image,...args){
        ctx.drawImage(image,...args)
        if(!waiting)return
        waiting=false
        const [x,y]=args
        if(args.length!==2||!Number.isInteger(x)||y!==0||image.width!==1540||image.height!==415)return
        if(first){
          if(first!==image||x!==start+1540)return
        }else{
          if(x>0||x< -1540)return
          start=x
          if(x+1540<960){waiting=true;first=image;return}
        }
        const dx=pad?Math.round(pad*sin(start*PI/770)):0
        ctx.drawImage(cache,dx-pad,0,span,H)
        if(wheel){
          g=ctx
          try{
            put(wheel.x+dx,wheel.y,wheel.k,()=>{
              put(0,0,1,()=>g.drawImage(wheel.canvas,-96,-96,192,192),-.18*time)
              scaffold()
            })
          }finally{g=null}
        }
        applied=true
      }
      return new Proxy({drawImage},{
        get(o,k){
          if(Object.hasOwn(o,k))return o[k]
          const v=ctx[k]
          return typeof v==='function'?(o[k]=v.bind(ctx)):v
        },
        set(_,k,v){ctx[k]=v;return true}
      })
    }
    return {...scene,
      step(dt,input){time+=dt;return scene.step(dt,input)},
      reset(){time=0;return scene.reset()},
      draw(ctx){
        if(off||options.enabled&&!options.enabled())return scene.draw(ctx)
        if(!cache){
          try{prepare()}catch{abandon();return scene.draw(ctx)}finally{g=null}
        }
        if(dest!==ctx){dest=ctx;proxy=bind(ctx)}
        waiting=true;first=null;applied=false
        try{scene.draw(proxy)}finally{waiting=false;first=null}
        if(applied)options.onDraw?.()
        else abandon()
      }
    }
  }
})
    let draws=0
    const scene=bind(create,{})(config)
    if(!config.composition||!false)return scene
    return {...scene,draw(ctx){
      const old=draws
      scene.draw(ctx)
      if(draws!==old+1)throw Error("实景构图未绘制")
    }}
  }}
const rescueClips=[{"clip":{"id":"clip-86","author":"stars","caption":"都摘两颗星了，怎么还欠个果子？","challenge":"按住右，贴地捡果。最后那颗星就让它挂着吧。","prompt":"一直按右，最后一处别跳。","main":"贴地捡果","other":"再跳一次","result":"两颗星、两个果子，刚好交单。","alternative":"摘到了第三颗星，果子却少一个。这单没送成。","tag":"别贪星","name":"溪畔水车","button":"跳跃","engine":"quest","pattern":"sweep","config":{"engine":"quest","pattern":"sweep","world":"ink","feel":"flow","difficulty":"normal","seed":324,"target":5,"composition":"waterwheel"},"sourceKeys":["quest.sweep","ink.base","flow.standard"],"video":"./reels/clip-86.mp4","poster":"./reels/clip-86.jpg","firstTick":94,"lastTick":430,"frames":169,"duration":5.633333333333334,"hero":{"tick":334,"frame":120,"seconds":4,"seek":4.016666666666667,"image":"./stills/clip-86.png"},"handoff":{"tick":236,"frame":71,"seconds":2.3666666666666667,"seek":2.3833333333333333,"image":"./stills/clip-86-play.png","prompt":"一直按右，最后一处别跳。"},"topic":"别贪星","recipe":{"version":1,"ids":["console-pokemon-lets-go-pikachu","E5","G7"],"options":{"difficulty":"normal","seed":324,"target":5,"picks":["quest.sweep","ink.base","flow.standard"],"composition":"waterwheel"}},"note":"造场出品 · 编辑部脚本操作，采用原创自选构图。"},"author":"摘星小卖部","timeline":{"firstTick":94,"lastTick":430,"frames":169,"stride":2,"ids":["console-pokemon-lets-go-pikachu","E5","G7"],"sig":"quest/ink/flow/sweep/normal/324/5/waterwheel","runs":[[0,20],[16,3],[0,7],[2,46],[18,3],[2,118],[18,3],[2,26],[0,56],[2,112],[0,36]]},"otherRuns":[[0,46],[2,34],[18,3],[2,62]]},{"clip":{"id":"clip-87","author":"steps","caption":"同一秒起跳，谁够得着第二颗星？","challenge":"往右选泡芙，确认后一直向右。第一处起跳，第三处试试早一点跳。","prompt":"右选泡芙再确认，跑起来。第一、三处跳。","main":"带泡芙","other":"带青豆","result":"泡芙这队跳得高，第三处还够得着星。两星到站。","alternative":"换青豆，同样早起跳，落下来只吃到果子。还差一星。","tag":"差一点点","name":"高架星站","button":"确认","engine":"quest","pattern":"switch","config":{"engine":"quest","pattern":"switch","world":"neon","feel":"flow","difficulty":"normal","seed":131,"target":5,"composition":"station"},"sourceKeys":["quest.switch","neon.base","flow.standard"],"video":"./reels/clip-87.mp4","poster":"./reels/clip-87.jpg","firstTick":0,"lastTick":450,"frames":226,"duration":7.533333333333333,"hero":{"tick":284,"frame":142,"seconds":4.733333333333333,"seek":4.75,"image":"./stills/clip-87.png"},"handoff":{"tick":32,"frame":16,"seconds":0.5333333333333333,"seek":0.55,"image":"./stills/clip-87-play.png","prompt":"右选泡芙再确认，跑起来。第一、三处跳。"},"topic":"差一点点","recipe":{"version":1,"ids":["B3","steam-1139900","G7"],"options":{"difficulty":"normal","seed":131,"target":5,"picks":["quest.switch","neon.base","flow.standard"],"composition":"station"}},"note":"造场出品 · 编辑部脚本操作，采用原创自选构图。"},"reprise":{"id":"clip-87","source":"alternate","start":220,"startHash":"6231bbbef8423a902119c160163c9ea32756874436e62d143a0439b59b1ce385","oldJump":262,"newJump":280,"runs":[[0,78],[1,3],[0,21],[16,3],[0,11],[2,40],[18,3],[2,120],[18,3],[2,118],[0,45]],"tick":445,"score":1,"status":"playing","hint":"确认去下一站","endHash":"466d451737da47752736fbe570729be7389780644d3e417ae45a3fb819de529a","prompt":"按住右，过了果子再等一小下，到黄标起跳。","result":"青豆也过了！晚跳了 0.3 秒，两颗星都拿到了。"},"author":"落脚点名册","timeline":{"firstTick":0,"lastTick":450,"frames":226,"stride":2,"ids":["B3","steam-1139900","G7"],"sig":"quest/neon/flow/switch/normal/131/5/station","runs":[[0,78],[2,3],[0,21],[16,3],[0,11],[2,40],[18,3],[2,102],[18,3],[2,144],[0,42]]},"otherRuns":[[0,46],[1,3],[0,21],[16,3],[0,11],[2,40],[18,3],[2,102],[18,3],[2,136]]},{"clip":{"id":"clip-88","author":"wick","caption":"团团离终点就一步，凭啥还得等？","challenge":"先让团团踩住踏板。按上换阿栗，向右走三格，再按下换团团走最后一格。","prompt":"先按上换阿栗，让团团留在踏板上。","main":"让阿栗先过","other":"团团先到","result":"阿栗过桥，团团再走。四步正好，两人一起点亮灯。","alternative":"团团先到，踏板一松桥就关了。阿栗没过桥，脚力见底。","tag":"作者改编","name":"双桨灯会","button":"换人","engine":"relay","pattern":"sweep","config":{"engine":"relay","pattern":"sweep","world":"dusk","feel":"flow","difficulty":"hard","seed":431,"target":5},"sourceKeys":["~relay.sweep","dusk.base","flow.standard"],"video":"./reels/clip-88.mp4","poster":"./reels/clip-88.jpg","firstTick":96,"lastTick":470,"frames":188,"duration":6.266666666666667,"hero":{"tick":372,"frame":138,"seconds":4.6,"seek":4.616666666666666,"image":"./stills/clip-88.png"},"handoff":{"tick":260,"frame":82,"seconds":2.7333333333333334,"seek":2.75,"image":"./stills/clip-88-play.png","prompt":"先按上换阿栗，让团团留在踏板上。"},"topic":"先别下班","recipe":{"version":1,"ids":["B4","F2","G7"],"options":{"difficulty":"hard","seed":431,"target":5,"picks":["~relay.sweep","dusk.base","flow.standard"]}},"note":"造场出品 · 作者改编。编辑部自行选择玩法，不代表参考作品的原有规则。"},"author":"灯油报销处","timeline":{"firstTick":96,"lastTick":470,"frames":188,"stride":2,"ids":["B4","F2","G7"],"sig":"relay/dusk/flow/sweep/hard/431/5","runs":[[8,3],[0,17],[2,3],[0,17],[2,3],[0,17],[2,3],[0,17],[2,3],[0,17],[2,3],[0,17],[4,3],[0,17],[2,3],[0,17],[2,3],[0,17],[8,3],[0,17],[2,3],[0,17],[2,3],[0,17],[2,3],[0,83],[4,3],[0,17],[2,3],[0,17],[2,3],[0,17],[2,3],[0,17],[8,3],[0,17],[2,3],[0,41]]},"otherRuns":[[0,46],[2,3],[0,17],[4,3],[0,17],[2,3],[0,17],[2,3],[0,17],[2,1]]}]
