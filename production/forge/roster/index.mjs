// 风铃球场。状态转换仅发生在 step，画面不读墙钟。
export function createScene(config) {
  const {engine,pattern,seed,target,world,difficulty,feel}=config||{}
  const hand=['snap','flow','weight'].indexOf(feel)
  const level=['easy','normal','hard'].indexOf(difficulty)
  if(engine!=='roster'||pattern!=='sweep'||!Number.isInteger(seed)||seed<1||seed>9999||
    ![3,5,7].includes(target)||!['alpine','dusk','ink','neon'].includes(world)||hand<0||level<0)
    throw new TypeError('风铃球场参数无效')
  const {sin,cos,PI,floor,min,max,abs}=Math
  const tau=2*PI,delay=[14,24,34][hand],gap=[8,14,20][hand],maxHearts=4-level
  const clamp=n=>min(1,max(0,n))
  const team=[
    {name:'小橘',skill:'冲刺',coat:'#ff9941',shadow:'#df592e',bib:'#e94839',rim:'#a42935',number:'7'},
    {name:'棉花',skill:'跳接',coat:'#fff8ed',shadow:'#eabbcb',bib:'#00ac91',rim:'#057171',number:'5'},
    {name:'阿栗',skill:'拦球',coat:'#ae6644',shadow:'#784039',bib:'#437ff1',rim:'#253f99',number:'3'}
  ]
  // 每次双选都避开上个单选的主力。下一次单选只需其中一人。
  function calendar(){
    let required=seed%3,bit=floor(seed/3)&1,n=seed
    const rounds=[]
    for(let i=0;i<target-1;i+=2){
      const spare=i===0?(required+1+bit)%3:3-required-rounds[i-1][0]
      rounds.push([required,spare].sort((a,b)=>a-b),[required])
      n=(Math.imul(n,1664525)+1013904223)>>>0
      required=(required+1+((n>>>16)&1))%3
    }
    rounds.push([required])
    return rounds
  }
  const rounds=calendar(),current=()=>rounds[s.score]||[],next=()=>rounds[s.score+1]||[]
  const blocked=()=>current().length===1&&s.resting===current()[0]
  let s
  function reset(){
    s={status:'playing',score:0,selected:0,resting:-1,hearts:maxHearts,
       tick:0,held:0,dir:0,repeat:0,event:'ready',serial:0,age:90,moveAge:90,
       history:[],reason:''}
  }
  reset()
  function hint(){
    if(s.status==='won')return '全队完成挑战，所有回合过关！'
    if(s.status==='lost')return '心用完了。双选时，留住下一轮需要的伙伴。'
    if(blocked())return s.hearts>1?'主力轮休。左右换人出场，花一颗心让主力归队。':'主力正在轮休，已没有多余的心可以换防。'
    if(s.event==='rescue'&&s.age<64)return '换防扣 1 心。'+team[current()[0]].skill+'已归队，左右切换。'
    if(s.selected===s.resting)return team[s.selected].skill+'轮休中，左右换人再确认。'
    if(!current().includes(s.selected))return '这位不擅长本轮任务。确认出场会扣一颗心，左右可换人。'
    if(next().includes(s.selected))return '下轮还要用这位。出场后要休一轮，左右可换人。'
    return '左右选人，确认出场。出场后休一轮，留好下轮人选。'
  }
  function play(){
    const id=s.selected
    s.age=0
    s.serial++
    if(s.resting===id){s.event='rest';return}
    const before=s.resting,round=s.score+1,hit=current().includes(id)
    s.event=hit?'point':blocked()?'rescue':'miss'
    s.resting=id
    if(hit)s.score++
    else s.hearts--
    if(s.score===target){s.status='won';s.reason='target'}
    else if(!s.hearts){s.status='lost';s.reason='hearts'}
    s.history.push({round,id,before,event:s.event,score:s.score,hearts:s.hearts})
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    const held=(input.left?1:0)|(input.right?2:0)|(input.action?16:0)
    const dir=Number(!!input.right)-Number(!!input.left)
    const fresh=held&~s.held
    s.held=held
    s.tick++
    s.moveAge++
    s.age++
    if(dir){
      if(s.dir!==dir||--s.repeat<=0){
        s.selected=(s.selected+dir+3)%3
        s.moveAge=0
        s.repeat=s.dir===dir?gap:delay
      }
    }else s.repeat=0
    s.dir=dir
    if(fresh&16)play()
  }
  function snapshot(){
    return {engine,pattern,world,difficulty,feel,seed,target,status:s.status,score:s.score,hint:hint(),
      tick:s.tick,phase:s.status==='playing'?'pick':'end',event:s.event,serial:s.serial,age:s.age,
      reason:s.reason,held:s.held,repeat:s.repeat,repeatDelay:delay,repeatGap:gap,
      selected:s.selected,resting:s.resting,hearts:s.hearts,maxHearts,round:min(target,s.score+1),
      current:[...current()],next:[...next()],needRescue:blocked(),action:'出场',
      players:team.map(({name,skill},id)=>({id,name,skill,available:s.resting!==id,
        matches:current().includes(id),neededNext:next().includes(id)})),
      history:s.history.map(v=>({...v}))}
  }
  const ink='#162d40',cream='#fffbee',sun='#ffdc49',wine='#a72d3f'
  const mountain=world==='alpine',night=world==='neon',desert=world==='dusk'
  const colors={
    alpine:['#2ba6ef','#f8f9be','#1cb486','#58cf85','#359667','#119986'],
    dusk:['#ff8d65','#ffefaa','#379a85','#b1d165','#87b659','#25806f'],
    neon:['#343070','#dc73bb','#08697e','#24a3a0','#208390','#135a7a'],
    ink:['#65b3b6','#fbefcf','#438884','#9ec279','#689c75','#356a60']
  }[world]
  const xs=[178,480,782]
  function draw(ctx){
    const c=ctx,t=s.tick/60
    c.save()
    c.lineCap='round'
    c.lineJoin='round'
    const grad=(y,h,...stops)=>{
      const g=c.createLinearGradient(0,y,0,y+h)
      stops.forEach((a,i)=>g.addColorStop(i/(stops.length-1),a))
      return g
    }
    function box(x,y,w,h,col,r=0,border='',bw=3){
      c.beginPath()
      if(r)c.roundRect(x,y,w,h,r)
      else c.rect(x,y,w,h)
      paint(col,border,bw)
    }
    function paint(fill,stroke,width=3){
      if(fill){c.fillStyle=fill;c.fill()}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
    }
    function oval(x,y,a,b,col,outline='',line=3,angle=0){
      c.beginPath();c.ellipse(x,y,a,b,angle,0,tau)
      paint(col,outline,line)
    }
    function poly(pts,fill,stroke,width=3){
      c.beginPath();c.moveTo(pts[0],pts[1])
      for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
      if(fill)c.closePath()
      paint(fill,stroke,width)
    }
    const line=(a,b,d,e,col,w=3)=>poly([a,b,d,e],null,col,w)
    function text(str,x,y,size,col,maxWidth=940,weight=900){
      c.fillStyle=col
      c.textAlign='center';c.textBaseline='middle'
      c.font=weight+' '+size+'px "Microsoft YaHei","PingFang SC",system-ui,sans-serif'
      c.fillText(str,x,y,maxWidth)
    }
    function star(x,y,r,col,arms=5,ratio=.46){
      const path=[]
      for(let i=0;i<arms*2;i++){
        const a=i*PI/arms-PI/2,rad=i%2?r*ratio:r
        path.push(x+rad*cos(a),y+rad*sin(a))
      }
      poly(path,col)
    }
    function flag(x,y,flip,col){
      line(x,y+38,x,y-8,cream,3)
      poly([x,y-8,x+flip*(29+2*sin(t*3)),y-1,x,y+7],col)
    }
    function ball(x,y,r,angle=0){
      c.save();c.translate(x,y);c.rotate(angle);c.scale(r/30,r/30)
      oval(0,0,30,30,'#e5eee3',ink,3.5)
      oval(-3,-4,25,24,'#fffdf0')
      const middle=[]
      for(let i=0;i<5;i++){
        const a=i*tau/5,l=cos(a),m=sin(a)
        middle.push(l*12,m*12)
        line(l*11,m*11,l*23,m*23,ink,1.8)
        poly([l*21,m*21,l*27-m*9,m*27+l*9,l*29,m*29,l*27+m*9,m*27-l*9],ink)
      }
      poly(middle,ink);oval(-12,-14,6,3,'#ffffffbb')
      c.restore()
    }
    function backdrop(){
      box(0,0,960,540,grad(0,245,colors[0],colors[1]))
      oval(710,133,55,55,'#ffefb336')
      oval(710,133,40,40,night?'#fff6b9':mountain?'#fffad6':desert?'#fff6b3':'#f37e5d')
      if(night){
        for(let i=0;i<35;i++)star(i*29,(i*23)%110+73,i%5===0?5:2,'#ffebb9',4)
        for(let i=0;i<30;i++){
          const x=i*34-10,y=114+(i*113%72)
          box(x,y,32,230-y,i%2?'#383866':'#524589')
          if(i%4===1)line(x+15,y-19,x+15,y,'#504178',3)
          for(let j=0;j<3;j++)box(x+6,y+5+10*j,16,4,j%2?'#7de6ef':'#ff90ba')
        }
      }else {
        for(let i=0;i<7;i++){
          const x=((i*193+20+t*5)%1160)-100,y=99+(i*17)%46
          oval(x,y,59,7,'#ffffff73')
          oval(x-11,y-6,24,11,'#ffffff69')
        }
        for(let j=0;j<2;j++)for(let i=0;i<8;i++){
          const x=i*162+96*j-100,y=98+((i*41+j*27)%54)+j*26
          if(mountain){
            poly([x-130,218,x,y,x+144,218],j?'#61abab':'#8acbd1')
            poly([x,y,x+143,218,x+33,218],j?'#418d9d':'#75b1ca')
            poly([x-49,y+(218-y)*.38,x,y,x+65,y+(218-y)*.45,x+24,y+26,x+11,y+34,x-9,y+21],cream)
          }else if(desert){
            oval(x,y+65,144,48,j?'#d8784e':'#eeb169')
            if(i%2)for(const dx of [-15,14]){
              box(x+dx,y+13,23,80,'#be6545',6)
              box(x+dx-3,y+26,29,8,'#f1a35e',4)
            }
          }else{
            c.beginPath();c.moveTo(x-90,225)
            c.bezierCurveTo(x-24,211,x-41,y,x,y)
            c.bezierCurveTo(x+34,y-13,x+41,188,x+95,225)
            paint(j?'#408780':'#7bb3a2')
            oval(x+17,y+52,95,8,'#fffcda5c')
          }
        }
      }
      for(const side of [-1,1]){
        const x=480+side*442
        line(x,200,x,111,'#174761',7)
        box(x-31,106,62,34,'#214662',6)
        for(let i=0;i<8;i++)oval(x-21+i%4*14,116+14*floor(i/4),5,5,'#fffcdc')
        flag(x-side*59,145,-side,'#ff634e')
        flag(x-side*102,157,-side,'#ffc52e')
      }
      // Curving bleachers and little waving spectators.
      c.beginPath();c.moveTo(0,159);c.quadraticCurveTo(480,240,960,159)
      c.lineTo(960,259);c.lineTo(0,259);paint('#225068','#fff7d6',5)
      for(let row=0;row<3;row++)for(let i=-1;i<55;i++){
        const x=18*i+8*row,y=197+12*row-37*((x-480)/480)**2
        const shade=[cream,'#ffb642','#70c4dc','#e85b64','#63d5ae'][(i*37+row*17+57)%5]
        oval(x,y+8,7,7,shade)
        oval(x,y+1+sin(i*12+row+3*t),5.4,5.4,shade)
      }
      box(0,222,960,22,night?'#23b9ce':'#1e776b',2,cream,4)
      for(let i=0;i<25;i++)poly([i*40,229,i*40+14,237,i*40+25,229],null,'#ffffff73',4)
      box(0,246,960,294,grad(246,294,colors[2],colors[3],colors[4],colors[5]))
      for(let i=-6;i<=6;i+=2)poly([480+i*80,246,480+(i+1)*80,246,480+(i+1)*192,498,480+i*192,498],'#ffffff16')
      line(0,264,960,264,'#fffce68c',4)
      line(480,248,480,476,'#fffce684',4)
      oval(480,321,236,51,null,'#f5ffec90',4)
      for(const x of [60,900])line(x,246,x+(x<500?-160:160),436,'#ffffe58c',5)
      for(let i=0;i<72;i++){
        const x=i*149%960,y=268+(i*71%195)
        line(x,y,x+6,y-2,i%2?'#feffaf42':'#1540392b',2)
      }
    }

    function athlete(id){
      const a=team[id],x=xs[id],selected=id===s.selected,benched=id===s.resting
      const wobble=sin(t*2.9+id*1.7),age=s.age
      const action=benched&&s.event==='point'&&age<34?sin(PI*age/34):0
      const shake=benched&&age<18&&s.event!=='point'?sin(age*1.3)*(18-age)*.42:0
      const leap=action*(id===1?40:13)
      const bench=benched&&action<.1
      const press=selected?sin(PI*clamp(s.moveAge/[6,10,16][hand])):0
      oval(x,339,109,16,'#092e383e')
      if(selected){
        oval(x,337,111,19,'#fff08b68',ink,9)
        oval(x,337,111,19,'',sun,5)
        const y=103+sin(4*t)*3
        poly([x-22,y,x+22,y,x,y+19],sun,ink,4)
      }
      if(bench){
        box(x-84,299,168,20,'#da8b4e',5,ink,4)
        box(x-69,317,13,24,'#714549',3,ink,3);box(x+57,317,13,24,'#714549',3,ink,3)
        line(x-80,304,x+80,304,'#ffd18c',4)
      }
      c.save()
      c.translate(x+shake+action*(id===0?17:0),338-leap-6*press+(bench?4:0))
      const scale=selected?1:.94
      c.scale(scale,scale)
      c.lineJoin='round'
      const limb=(u,v,p,q,color,w)=>{
        line(u,v,p,q,ink,w+7);line(u,v,p,q,color,w)
      }
      // Expressive silhouettes, contrasting shirts and cleats.
      if(id===0&&!bench){
        c.beginPath();c.moveTo(-22,-34);c.bezierCurveTo(-70,-28,-96,-38,-83,-72)
        paint(null,ink,23);paint(null,a.coat,16)
        line(-84,-56,-81,-69,cream,14)
      }
      for(const d of [-1,1]){
        const footX=d*(bench?40:30+action*(d===1?24:14)),footY=-11-(bench?5:0)-action*(d===1?18:0)
        limb(d*16,-40,footX,footY,a.coat,20)
        line(footX,footY-6,footX,footY,'#fff8db',18)
        oval(footX+4*d,footY,21,10,a.rim,ink,4)
        line(footX-11,footY+3,footX+16,footY+3,'#feffda',4)
      }
      box(-38,-61,76,33,ink,12)
      line(-30,-40,-16,-40,cream,4);line(16,-40,30,-40,cream,4)
      for(const d of [-1,1]){
        const reach=bench?0:id===2?19:id===1&&d===1?32:d===-1?11:0
        const px=d*(bench?43:62+action*18),py=-50-reach-action*(id===1?42:20)
        limb(d*28,-77,px,py,a.coat,20)
        line(d*31,-74,(d*30+px)/2,(-76+py)/2,a.bib,24)
        oval(px,py,id===2?18:14,id===2?17:14,id===2?'#ffdc5f':cream,ink,3.5)
        line(px-7,py-4,px-4,py-2,'#e2ac70',2.8)
      }
      box(-40,-91,80,53,a.bib,17,ink,4)
      box(-34,-57,68,13,a.rim,6)
      poly([-20,-88,0,-70,20,-88],cream,ink,2)
      line(-30,-72,-30,-51,'#ffffff83',4)
      text(a.number,0,-57,29,'white')
      c.save()
      c.translate(0,-126+wobble*2+(bench?8:0))
      c.rotate((id-1)*.037+wobble*.025+action*.1)
      for(const d of [-1,1]){
        if(id===0){
          poly([d*17,-38,d*52,-71,d*59,-14],a.coat,ink,5)
          poly([d*32,-37,d*49,-59,d*51,-25],'#fc866f')
        }else if(id===1){
          oval(d*26,-55,17,40,a.coat,ink,4,d*.23)
          oval(d*26,-57,8,28,'#ffa6ab','',0,d*.23)
        }else{
          oval(d*48,-34,23,22,a.coat,ink,4)
          oval(d*48,-34,13,13,'#743736')
        }
      }
      oval(0,0,67,54,grad(-50,100,a.coat,a.coat,a.shadow),ink,4.6)
      if(id===0){
        for(const d of [-1,1]){
          poly([d*62,-6,d*48,-2,d*65,5],a.shadow)
          line(d*54,14,d*75,10,ink,2.7);line(d*53,20,d*71,22,ink,2.7)
        }
        oval(0,21,41,28,'#ffefd1')
        for(let i=-1;i<=1;i++)poly([i*16-5,-49,i*16+5,-49,i*14,-31],a.shadow)
      }else if(id===1){
        oval(-38,10,24,19,'#fff8ef');oval(38,10,24,19,'#fff8ef')
      }else oval(0,19,30,22,'#fed69f')
      // Team headbands follow the arc of the brow.
      c.beginPath();c.moveTo(-61,-19);c.quadraticCurveTo(0,-9,61,-19)
      c.lineTo(52,-33);c.quadraticCurveTo(0,-25,-52,-33);c.closePath()
      paint(a.bib,ink,2.5)
      star(0,-22,9,sun)
      for(const d of [-1,1]){
        const ex=d*26,ey=4
        if(bench||((s.tick+61*id)%237>229)){
          c.beginPath();c.moveTo(ex-8,ey);c.quadraticCurveTo(ex,ey+(bench?8:-9),ex+8,ey)
          paint(null,ink,4)
        }else{
          oval(ex,ey,7.7,10.7,ink)
          oval(ex-1.5,ey-4,2.8,3.2,'white')
          if(id===2)line(ex-7*d,-7,ex+7*d,-10,ink,3)
        }
        oval(d*43,15,10,5,id===1?'#ff9ca8':'#ff886e')
      }
      oval(0,13,id===2?9:5.5,id===2?6:4,id===1?'#d65668':ink)
      c.beginPath();c.moveTo(-10,21);c.quadraticCurveTo(0,bench?23:34,10,21)
      paint(null,ink,3.5)
      if(!bench&&selected&&id===1)box(-4,26,8,7,'white',2,ink,1.6)
      if(bench){
        box(42,-67,90,39,ink,18,cream,3)
        text('轮休',87,-47,25,cream)
      }
      c.restore()
      c.restore()
      if(action){
        for(let j=0;j<6;j++){
          const a=j*tau/6+age*.01
          star(x+cos(a)*(76+action*47),237+sin(a)*88,action*14,sun)
        }
        ball(x+95-184*(age/34),292-116*action,23,age*.23)
      }else if(selected&&!bench){
        ball(x+83,312-abs(sin(t*3.5))*15,23,.12*sin(t*3.5))
      }
    }
    function heart(x,y,full){
      c.beginPath()
      c.moveTo(x,y+14);c.bezierCurveTo(x-32,y-7,x-11,y-26,x,y-11)
      c.bezierCurveTo(x+11,y-26,x+32,y-7,x,y+14)
      paint(full?'#ff655f':'#536473',full?'#fff7dc':'#94a4ad',2.6)
      if(full)line(x-10,y-6,x-6,y-9,'#ffb69e',3)
    }
    function board(){
      box(22,18,916,73,'#102e405a',28)
      box(20,12,920,73,cream,24,ink,5)
      box(29,21,145,55,ink,16)
      text('第 '+min(target,s.score+1)+' 轮',101,49,33,'#fffce6',128)
      const labels=ids=>ids.map(i=>team[i].skill).join(' / ')
      text(labels(current())||(s.status==='won'?'完成':'结束'),313,49,41,ink,251)
      line(451,26,451,71,'#ced7cf',3)
      poly([469,38,480,49,469,60],null,'#52897f',5)
      text('下轮',532,49,29,'#42786e')
      text(labels(next())||'终场',654,49,next().length>1?32:37,'#105975',164)
      box(750,21,180,55,ink,17)
      for(let i=0;i<maxHearts;i++)heart(840+(i-(maxHearts-1)/2)*41,50,i<s.hearts)
    }
    function cards(){
      for(const [i,x] of xs.entries()){
        const selected=s.selected===i,rest=s.resting===i,hit=current().includes(i)
        const y=selected?362:368
        const ended=s.status!=='playing'
        const fg=rest?'#dbe5ed':ink,tag=ended?team[i].name:rest?'轮休':hit?'得分':'扣心'
        box(x-138,y+5,276,81,'#153e45a1',22)
        box(x-138,y,276,80,rest?'#405666':selected?sun:cream,20,ink,4)
        if(selected)box(x-132,y+6,264,68,'',18,rest?sun:'#fff1a1',3)
        text(team[i].skill,x-64,y+42,40,fg,111)
        const dark=ended?team[i].rim:rest?'#1d3344':hit?'#096550':wine
        box(x-1,y+15,119,50,dark,15)
        if(ended)star(x+21,y+40,11,sun)
        else if(hit&&!rest)poly([x+10,y+39,x+19,y+48,x+33,y+30],null,'#f5ffde',5)
        else if(!rest)line(x+12,y+40,x+31,y+40,'#fff8eb',5)
        else{
          oval(x+20,y+40,10,10,'','#eff6fa',2.6)
          poly([x+20,y+34,x+20,y+41,x+25,y+44],null,'#eff6fa',2.6)
        }
        text(tag,x+73,y+40,31,'#fffdf2',73)
      }
      box(0,467,960,73,ink)
      line(0,467,960,467,'#fff4c7',4)
      const flash=s.event!=='ready'&&s.age<64
      const label=flash?({point:'得 1 分',rest:'轮休中',rescue:'扣 1 心',miss:'扣 1 心'})[s.event]:'选人'
      const active=s.selected,need=blocked()
      let tip='出场后休一轮，记得为下轮留人'
      if(s.status==='won')tip='最后一球拿下，全队完成挑战！'
      else if(s.status==='lost')tip='心用完了，下次留人给下一轮'
      else if(need)tip=s.hearts>1?'主力轮休，换人扣 1 心可救场':'主力轮休，换人会耗尽最后 1 心'
      else if(s.event==='rescue'&&s.age<64)tip=team[current()[0]].skill+'已归队，左右换人继续'
      else if(active===s.resting)tip='左右换一位，确认出场'
      else if(!current().includes(active))tip='能力不符，出场扣 1 心再试'
      else if(next().includes(active))tip='下轮还要用这位，出场后会轮休'
      else if(!next().length)tip='最后一轮，确认出场'
      box(32,480,157,47,flash&&s.event!=='point'?'#fda78d':sun,14)
      text(label,110,504,30,ink,141)
      text(tip,562,505,34,cream,715)
    }
    backdrop()
    for(let id=0;id<3;id++)athlete(id)
    board()
    cards()
    c.restore()
  }
  return {step,draw,snapshot,reset}
}
