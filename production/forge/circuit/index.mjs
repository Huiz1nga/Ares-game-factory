// 星灯工坊 · N E S W are bits 1 2 4 8. Only reciprocal ports carry light.
export function createScene(config){
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  if(engine!=='circuit'||!['ink','dusk','alpine','neon'].includes(world)||
    !['flow','snap','weight'].includes(feel)||!['sweep','switch','pulse'].includes(pattern)||
    !['easy','normal','hard'].includes(difficulty)||![3,5,7].includes(target)||
    !Number.isInteger(seed)||seed<1||seed>9999)throw new TypeError('机关配置有误')
  const {sin,cos,PI,abs,max,min,floor,ceil}=Math,tau=2*PI
  const slide=pattern==='pulse',mesh=pattern==='switch'
  const cols=slide?(target+7)/2:mesh?5:target===3?5:6,rows=mesh?4:3
  const total=cols*rows,rank=['easy','normal','hard'].indexOf(difficulty)
  const [delay,repeat,frames]={flow:[18,7,11],snap:[11,4,6],weight:[25,11,17]}[feel]
  const offsets=[-cols,1,cols,-1]
  const idx=(x,y)=>y*cols+x
  const inside=(i,d)=>d===0?i>=cols:d===1?i%cols<cols-1:d===2?i<total-cols:i%cols>0
  const spin=(n,k)=>((n<<(k&3))|(n>>>(4-(k&3))))&15
  function random(salt){
    let a=(Math.imul(seed,0x729d3b63)^salt)>>>0
    return ()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return a/4294967296}
  }
  function shift(board,col,n){
    const before=board.slice()
    for(let y=0;y<rows;y++)board[idx(col,(y+n)%rows)]=before[idx(col,y)]
  }
  function turn(board,index,n){
    const t=board[index]
    t.ports=spin(t.ports,n)
    if(t.partner>=0){
      const p=board[t.partner]
      p.ports=spin(p.ports,-n)
    }
  }
  function build(){
    const r=random(slide?18903:mesh?35127:11837)
    const board=Array.from({length:total},()=>({ports:0,source:0,goal:0,partner:-1}))
    const shuffle=a=>{
      for(let k=a.length-1;k>0;k--){
        const j=floor(r()*(k+1)),v=a[k]
        a[k]=a[j];a[j]=v
      }
      return a
    }
    function join(a,b){
      const d=offsets.indexOf(b-a)
      board[a].ports|=1<<d
      board[b].ports|=1<<((d+2)%4)
    }
    function distribute(path,n,color){
      for(let i=1;i<=n;i++)board[path[ceil(i*path.length/n)-1]].goal=color
    }
    let cursor,tip=-1,firstShift=0
    if(slide){
      // Independent non-crossing paths take turns using the middle lane.
      const tracks=[[],[]]
      let ys=[0,2]
      const upper=r()<.5?1:2
      board[0].source=upper;board[idx(0,2)].source=3-upper
      for(let x=1;x<cols;x++){
        let next=ys.slice()
        if(x<cols-1){
          if(ys[0]===0&&ys[1]===2){
            if(r()<.5)next[1]=1
            else next[0]=1
          }else if(r()<.72)next=[0,2]
        }
        if(x===1)firstShift=next[1]===1?1:2
        for(let k=0;k<2;k++){
          const a=idx(x,ys[k]),b=idx(x,next[k])
          join(a-1,a)
          if(x>1)tracks[k].push(a)
          if(a!==b){
            join(a,b)
            if(x>1)tracks[k].push(b)
          }
        }
        ys=next
      }
      // Both remote tips must light. Intermediate crystals move with their
      // entire column and may occupy either side of a vertical bend.
      const major=r()<.5?0:1
      for(const [k,path] of tracks.entries()){
        const count=k===major?ceil(target/2):floor(target/2)
        const last=path.pop()
        for(const id of [last,...shuffle(path).slice(0,count-1)])
          board[id].goal=k===0?upper:3-upper
      }
      cursor=idx(1,1)
    }else if(mesh){
      // The trunk and its alternating spurs form a tree. Two adjacent pairs
      // have meshed gears. Either member acts as the clockwise driving gear.
      const y=r()<.5?1:2
      board[idx(0,y)].source=1;cursor=idx(1,y)
      const ends=[],extra=[]
      for(let x=1;x<cols;x++){
        const main=idx(x,y)
        join(main-1,main)
        const dir=r()<.5?1:-1
        const sides=(x===2&&target>=5||x===4&&target===7)?[dir,-dir]:[dir]
        for(const side of sides){
          let at=main
          for(let j=y+side;j>=0&&j<rows;j+=side){
            const to=idx(x,j)
            join(at,to)
            if(at===main&&x%2===1){board[to].partner=at;board[at].partner=to}
            if(at!==main)extra.push(at)
            at=to
          }
          ends.push(at)
          if(x===cols-1)tip=at
        }
      }
      const order=[tip,...shuffle(ends.filter(i=>i!==tip)),...shuffle(extra)]
      for(const i of order.slice(0,target))board[i].goal=1
    }else{
      // One long ribbon; changing a bend affects the rest of the chain.
      let y=floor(r()*3)
      board[idx(0,y)].source=1;cursor=idx(1,y)
      const path=[]
      for(let x=1;x<cols;x++){
        join(idx(x-1,y),idx(x,y))
        path.push(idx(x,y))
        const next=y===1?(r()<.5?0:2):r()<.68?2-y:1
        while(y!==next){
          const a=idx(x,y)
          y+=Math.sign(next-y)
          join(a,idx(x,y));path.push(idx(x,y))
        }
      }
      tip=path.at(-1)
      distribute(path.slice(1),target,1)
    }
    // Construct a reachable position. Each independent move contributes its
    // inverse cost, including the option to drive the opposite gear. Do not
    // retain the original board or an answer sequence in the running scene.
    let cost=0
    if(slide){
      const others=shuffle(Array.from({length:cols-2},(_,i)=>i+2))
      const choices=[1,...others].map(col=>[col,col===1?firstShift:1+floor(r()*2)])
      const count=max(3,choices.length-2+rank)
      for(const [col,n] of choices.slice(0,count)){
        shift(board,col,n);cost+=rows-n
      }
    }else{
      const pool=[]
      for(let i=0;i<total;i++){
        const t=board[i]
        if(t.source||!t.ports||t.ports===15||t.partner>=0&&t.partner<i)continue
        if(i===tip||i===cursor||t.partner===cursor)continue
        pool.push(i)
      }
      const order=[cursor,tip,...shuffle(pool)]
      const count=2+ceil(pool.length*[.32,.60,.91][rank])
      for(const i of order.slice(0,count)){
        const t=board[i],pair=t.partner>=0,period=t.ports===5||t.ports===10?2:4
        const possible=[]
        for(let n=1;n<period;n++){
          const mask=spin(t.ports,n)
          if(i===cursor&&(mask&8))continue
          if(i===tip&&mask!==2)continue
          possible.push(n)
        }
        const n=possible[floor(r()*possible.length)]
        turn(board,i,n)
        cost+=pair?min(n,4-n):period-n
      }
    }
    return {board,cursor,limit:cost+[8,4,1][rank]}
  }
  function illuminate(board){
    const queue=[]
    for(let i=0;i<total;i++){
      const t=board[i]
      t.power=t.source;t.leaks=0
      if(t.source)queue.push(i)
    }
    for(let k=0;k<queue.length;k++){
      const i=queue[k],t=board[i]
      for(let d=0;d<4;d++){
        if(!(t.ports&(1<<d)))continue
        const v=board[i+offsets[d]]
        if(!inside(i,d)||!(v.ports&(1<<((d+2)%4)))){
          t.leaks|=1<<d
        }else if((v.power|t.power)!==v.power){
          v.power|=t.power;queue.push(i+offsets[d])
        }
      }
    }
    let lit=0
    for(const t of board){
      t.lit=!!t.goal&&t.power===t.goal
      if(t.lit)lit++
    }
    return lit
  }
  let board,cursor,limit,score,status,time,tick,moves,peak,event,serial,held,dir,age
  let lastTurn,lastMove,lastInvalid,lastIndex,previous,fresh
  function reset(){
    const p=build()
    board=p.board;cursor=p.cursor;limit=p.limit
    score=illuminate(board)
    status='playing';time=tick=moves=peak=serial=age=0
    lastTurn=lastMove=lastInvalid=-500;lastIndex=-1
    held=false;dir=-1;previous=cursor;event='ready';fresh=[]
  }
  reset()
  const fixed=t=>!slide&&(!t.ports||t.ports===15||!!t.source)
  function operate(){
    const t=board[cursor]
    if(fixed(t)){
      event='fixed';lastInvalid=tick
      return
    }
    const before=board.map(p=>p.lit)
    if(slide)shift(board,cursor%cols,1)
    else turn(board,cursor,1)
    moves++;serial++;lastIndex=cursor;lastTurn=tick
    const old=score
    score=illuminate(board);peak=max(peak,score)
    fresh=[]
    for(let i=0;i<total;i++)if(board[i].lit&&!before[i])fresh.push(i)
    event=score>old?'lit':score<old?'dimmed':slide?'shift':t.partner>=0?'linked':'turn'
    if(score===target)status='won'
    else if(moves>=limit)status='lost'
  }
  function step(dt,input={}){
    if(status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    time+=dt;tick++
    const dx=Number(!!input.right)-Number(!!input.left)
    const dy=Number(!!input.down)-Number(!!input.up)
    const d=dx?(dx>0?1:3):dy&&!slide?(dy>0?2:0):-1
    age=d===dir?age+1:0;dir=d
    if(d>=0&&(!age||(age>=delay&&(age-delay)%repeat===0))&&inside(cursor,d)){
      const next=cursor+offsets[d]
      if(!slide||next%cols!==0){
        previous=cursor;cursor=next;lastMove=tick
      }
    }
    if(input.action&&!held)operate()
    held=!!input.action
  }
  function hint(){
    if(status==='won')return '全部星灯同时亮起！'
    if(status==='lost')return '步数用尽，重开再试。'
    if(fixed(board[cursor]))return '固定格不耗步，另选一格'
    if(event==='dimmed'&&tick-lastTurn<69)return '有灯熄灭了，需同时接通'
    if(slide&&board.some(t=>t.goal&&t.power&&!t.lit))return '红叉表示接错光源 · 金星蓝月'
    if(slide)return '左右选列 · 金光接星，蓝光接月'
    if(mesh&&board[cursor].partner>=0)return '齿轮成对反转 · 选另一枚可反向'
    if(mesh)return '转动分支 · 同时点亮所有星灯'
    return '方向选格 · 顺时针转动接通星灯'
  }
  function snapshot(){
    return {status,score,target,hint:hint(),time,tick,event,serial,pattern,cols,rows,
      x:cursor%cols,y:floor(cursor/cols),cursor,moves,limit,remaining:limit-moves,peak,
      repeatDelay:delay,repeatInterval:repeat,turnFrames:frames,animating:status==='playing'&&tick-lastTurn<frames,
      tiles:board.map(t=>({...t}))}
  }
  // The instrument floats in a complete landscape. Only the static vista is
  // cached. All moving details, connections and highlights use simulation time.
  const snow=world==='alpine',sand=world==='dusk',city=world==='neon',ink=world==='ink'
  const size=mesh?92:slide&&cols===7?111:119
  const bx=(960-cols*size)/2,by=269-rows*size/2
  const width=cols*size,height=rows*size
  const centerX=i=>bx+size*(i%cols+.5),centerY=i=>by+size*(floor(i/cols)+.5)
  const weather=random(9661),motes=Array.from({length:city?99:63},()=>[weather(),weather(),weather(),weather()])
  const [rim,metal,side,face,foot,jet,quiet]=({
    alpine:['#f3ffff','#86bad3','#2d5777','#355675','#183654','#0a213d','#87adca'],
    dusk:['#ffecad','#d98443','#703535','#70414b','#3b2439','#281a30','#cf9d99'],
    neon:['#b2ffff','#6096ed','#37358c','#333978','#1a1747','#0f1031','#979fe1'],
    ink:['#ffeab1','#a89061','#574438','#35504d','#182f31','#0d2124','#9cb7a6']
  })[world]
  const amber='#ffb831',ice='#25e7ff',cream='#fff4bf',white='#ffffff'
  let p,vista
  function fill(color,x,y,w,h){p.fillStyle=color;p.fillRect(x,y,w,h)}
  function oval(color,x,y,w,h=w,a=0){
    p.fillStyle=color;p.beginPath();p.ellipse(x,y,w,h,a,0,tau);p.fill()
  }
  function box(color,x,y,w,h,r=0,edge,line=1){
    p.beginPath();p.roundRect(x,y,w,h,r)
    if(color){p.fillStyle=color;p.fill()}
    if(edge){p.lineWidth=line;p.strokeStyle=edge;p.stroke()}
  }
  function poly(color,...v){
    p.fillStyle=color;p.beginPath();p.moveTo(v[0],v[1])
    for(let i=2;i<v.length;i+=2)p.lineTo(v[i],v[i+1])
    p.closePath();p.fill()
  }
  function line(color,w,...v){
    p.strokeStyle=color;p.lineWidth=w;p.beginPath();p.moveTo(v[0],v[1])
    for(let i=2;i<v.length;i+=2)p.lineTo(v[i],v[i+1])
    p.stroke()
  }
  function curve(color,w,x,y,a,b,u,v,c,d){
    p.strokeStyle=color;p.lineWidth=w;p.beginPath();p.moveTo(x,y)
    p.bezierCurveTo(a,b,u,v,c,d);p.stroke()
  }
  function arc(color,w,x,y,r,a=0,b=tau){
    p.strokeStyle=color;p.lineWidth=w;p.beginPath();p.arc(x,y,r,a,b);p.stroke()
  }
  function gradient(y1,y2,...colors){
    const g=p.createLinearGradient(0,y1,0,y2)
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
    return g
  }
  function glow(x,y,r,color){
    const g=p.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
    fill(g,x-r,y-r,r*2,r*2)
  }
  function star(color,x,y,r){
    poly(color,x,y-r,x+r*.28,y-r*.28,x+r*.84,y,x+r*.28,y+r*.28,x,y+r,x-r*.28,y+r*.28,x-r*.84,y,x-r*.28,y-r*.28)
  }
  function tree(x,y,h,col,light){
    p.save();p.translate(x,y);p.scale(h/100,h/100)
    line(col,3,0,0,0,-85)
    for(let k=0;k<7;k++){
      const w=20-2.35*k,b=-9-11*k
      poly(col,-w,b,-w*.5,b-13,0,b-28,w*.66,b-11,w,b-2,3,b-5,0,b,-6,b-5)
      if(light)poly(light,-w,b,-w*.6,b-10,0,b-28,-3,b-12,3,b-9,-7,b-9,-9,b-5)
    }
    p.restore()
  }
  function clouds(r,c){
    for(let i=0;i<21;i++){
      const x=r()*1050-75,y=r()*248,h=r()*16
      for(let j=0;j<6;j++)oval(c,x+j*17,y+sin(j*.72)*h,15+32*r(),4+r()*6,-.08)
      poly(c,x-32,y+14,x+93,y,x+143,y,x+67,y+8)
    }
  }
  function glacier(r,x,y,w,h,tone){
    p.save();p.translate(x,y);p.scale(w/180,h/200)
    const outline=[]
    for(let i=-16;i<=16;i++){
      const u=i*12,v=abs(i)*9.1+(i?r()*20-4:0)+7*sin(.95*i)
      outline.push(u,v)
    }
    poly(gradient(0,222,'#fff8d7','#b8dcf1',tone),...outline,205,225,-203,225)
    p.save();p.clip()
    poly(gradient(0,208,'#77b5d4',tone),-29,-40,-2,25,4,42,-17,66,-6,62,-34,123,-66,129,-78,147,-66,152,-118,208,222,225,216,-41)
    poly('#f2fffe',17,10,37,65,69,88,55,69,67,77,49,32)
    poly('#74a7cc',-49,19,-62,79,-99,122,-83,109,-68,74,-103,100)
    for(let j=0;j<45;j++){
      const a=r()*246-123,b=abs(a)*.88+r()*89,sh=r()*46
      poly(a<0?'#5888af46':'#dbffff66',a,b,a+sh*.5,b+sh*.35,a+sh,b+sh*1.4)
    }
    p.restore();p.restore()
  }
  function snowfield(r){
    fill(gradient(0,344,'#19649d','#51b7dc','#ffefd2','#86bace'),0,0,960,540)
    glow(144,70,141,'#ffeaaaab');oval('#fff8cf',144,70,38);arc('#fff7db88',2,144,70,48)
    clouds(r,'#f8fff85b')
    for(let i=0;i<7;i++)glacier(r,i*169,83+r()*70,155,217,'#91b7cf')
    glacier(r,48,98,203,224,'#3c709d')
    glacier(r,886,60,221,270,'#41699a')
    fill(gradient(148,304,'#cef8ff00','#d8e8ee'),0,148,960,392)
    for(let k=0;k<3;k++){
      const h=x=>305+81*k+41*sin(.012*x-k)+31*sin(x*.025)
      const a=[]
      for(let x=-8;x<=974;x+=9)a.push(x,h(x))
      const tones=['#75a5c4','#3a7394','#184569']
      poly(gradient(274+k*82,461+k*68,tones[k],'#152f51'),...a,970,560,-10,560)
      for(let x=0;x<968;x+=5+10*r())tree(x,h(x)+9,19+r()*(20+k*15),tones[k],k===2?'#85b5cf':null)
    }
    tree(13,553,217,'#0e304f','#85b2cf');tree(944,564,227,'#103453','#abcedb')
    tree(71,553,128,'#112c45','#639bbc')
    curve('#103454',2,-37,128,270,314,702,314,1021,103)
  }
  function sandstone(r,x,y,w,h){
    p.save();p.translate(x,y);p.scale(w/100,h/180)
    poly('#8e4346',-88,180,-53,138,-37,92,-35,24,-25,22,-21,0,17,0,19,11,36,16,38,91,59,143,89,180)
    p.save();p.clip()
    poly('#d45634',-20,-4,9,22,-2,85,17,133,18,190,-90,189,-105,-10)
    poly('#ff9e44',-21,0,-19,68,-38,137,-64,188,-101,182,-74,-18)
    for(let j=0;j<15;j++){
      fill('#49143327',r()*75-40,5+r()*39,5+r()*7,r()*98)
      line('#faa65362',r()*4,-76,j*12,73,j*12-3)
    }
    p.restore();p.restore()
  }
  function desert(r){
    fill(gradient(0,382,'#772e62','#f26843','#ffb044','#ffe192','#cc593b'),0,0,960,540)
    glow(143,110,179,'#ffdf77df');oval(gradient(34,195,'#fffad4','#ffcf62'),143,110,75)
    clouds(r,'#ffdf9b55')
    for(let i=0;i<11;i++)sandstone(r,i*94,143+r()*60,57+r()*64,143)
    fill(gradient(139,288,'#ffbb5300','#ffbf61eb'),0,139,960,335)
    sandstone(r,35,135,153,212);sandstone(r,132,193,44,162)
    sandstone(r,822,163,75,184);sandstone(r,953,118,134,217)
    for(let j=0;j<4;j++){
      const ridge=a=>283+j*60+42*sin(.012*a+2*j)+19*cos(.026*a+.5*j)
      const shape=[]
      for(let x=-8;x<986;x+=11)shape.push(x,ridge(x))
      poly(gradient(252+j*66,367+j*64,['#ffcf71','#f7943f','#ba4b31','#6d2d42'][j],
        ['#ec7635','#bd4131','#712943','#351b37'][j]),...shape,980,560,-9,560)
      for(let i=0;i<96;i++){
        const x=960*r(),b=ridge(x)+11+r()*55
        line('#ffd47844',1.1,x,b,x+r()*35,b+2)
      }
    }
    for(const x of [23,874,936]){
      const y=492+r()*50,h=34+r()*75
      line('#331e35',10,x,y,x,y-h)
      line('#331e35',8,x-21,y-.73*h,x-21,y-.51*h,x-17,y-.46*h,x,y-.46*h)
      line('#331e35',7,x+15,y-.57*h,x+15,y-.3*h,x,y-.27*h)
      line('#ed7842',2,x-4,y-.91*h,x-4,y-15)
    }
  }
  function tower(r,x,y,w,c){
    fill(c,x,y,w,555-y);fill('#14133762',x,y,w*.27,555-y)
    fill('#fa79edb0',x+w-2,y,2,555-y)
    fill(c,x+w*.17,y-10,w*.57,13)
    line(c,2,x+w*.37,y,x+w*.37,y-34)
    oval('#ff8a9c',x+w*.37,y-34,2.3)
    for(let i=4;i<w-2;i+=8)for(let b=y+6;b<540;b+=11)
      if(r()>.55)fill(r()>.74?'#feaa80ad':'#74f1ff7d',x+i,b,4,3)
    if(w>51){
      fill('#0e1337',x+8,y+22,15,82)
      for(let i=0;i<6;i++)fill('#f453ad',x+10,y+26+i*13,11,8)
    }
  }
  function metropolis(r){
    fill(gradient(0,320,'#080d28','#201c57','#604aa2','#fc60ae'),0,0,960,540)
    for(let j=0;j<184;j++)oval('#cff1ffae',r()*960,r()*250,r())
    glow(804,79,132,'#bf66ff8f')
    oval(gradient(20,138,'#ecffff','#7dd5f3','#ff66b3'),804,79,57)
    for(let i=0;i<8;i++){
      const w=Math.sqrt(57*57-(i*7)**2)
      fill('#573889',804-w,79+i*7,w*2,1+i*.48)
    }
    arc('#ee9ef97a',1.5,804,79,68)
    for(let i=0;i<3;i++)for(let x=-38;x<980;){
      const w=25+r()*53
      tower(r,x,80+r()*110+i*108,w,['#4f4787','#2d2b65','#131937'][i])
      x+=w+3
    }
    fill(gradient(91,500,'#9a39ff00','#5722c04e','#04112b54'),0,91,960,449)
    tower(r,896,186,86,'#111834');tower(r,-18,151,67,'#181b44')
    for(let k=0;k<3;k++){
      const h=347+k*68
      line('#131532',21,0,h,960,h-94)
      line(k%2?'#fa4dba':'#40e7ff',3,0,h-7,960,h-101)
      line('#5943a3',3,0,h+3,960,h-91)
    }
  }

  function mountain(r,x,y,w,h,col){
    const linework=[]
    for(let i=-29;i<=29;i++){
      const k=i/29
      const a=x+w*(k+.014*sin(i*1.5)),b=y+h*(1-(1-k*k)**3.3+.03*sin(i*.77)+r()*.032)
      linework.push(a,b)
      if(i%4===0&&abs(i)<21)tree(a,b+3,7+r()*17,col)
    }
    poly(gradient(y,y+h,col,'#f1ecd2'),...linework,x+w,y+h+36,x-w,y+h+36)
    for(let j=3;j<51;j++){
      const a=linework[2*j],b=linework[2*j+1]
      poly(j%3?'#164d4021':'#f2ecd33a',a,b+5,a+3,b+19,a-7,b+h*.5*r())
    }
  }
  function scroll(r){
    fill(gradient(0,432,'#bbd0c4','#efe7c9','#f7eed0','#75928b'),0,0,960,540)
    oval('#d74e36',129,77,48);clouds(r,'#fff5dc71')
    for(let j=0;j<11;j++)mountain(r,j*114,89+48*r(),96+r()*91,183,'#819f96')
    fill(gradient(111,222,'#f6efd600','#f4ecd5'),0,111,960,430)
    mountain(r,-8,146,158,191,'#3a6767');mountain(r,153,188,120,208,'#45665b')
    mountain(r,925,94,160,213,'#30575a')
    for(let i=0;i<4;i++){
      const a=886,w=28-i*4,b=198-i*20
      fill('#16353a',a-w*.58,b-17,w*1.16,21)
      poly('#16353a',a-w-9,b-23,a-w+6,b-19,a-4,b-28,a,b-34,a+4,b-28,a+w-6,b-19,a+w+9,b-23,a+w,b-14,a-w,b-14)
      fill('#eea549',a-2,b-11,3,9)
    }
    fill(gradient(192,347,'#faf5da00','#f9f1d9','#afbab0'),0,192,960,382)
    for(let i=0;i<150;i++){
      const a=r()*960,b=325+r()*171
      line('#fffae993',r()*1.6,a,b,a+r()*128,b-1)
    }
    mountain(r,970,341,192,312,'#173638');mountain(r,-6,389,138,218,'#284f50')
    for(const sign of [1,-1]){
      p.save()
      if(sign===-1){p.translate(960,0);p.scale(-1,1)}
      p.translate(0,sign<0?199:261)
      curve('#173337',11,-32,119,31,73,-3,38,63,13)
      for(let j=0;j<7;j++){
        const a=22+13*j,b=72-j*18
        curve('#253d40',2,9,73,a-6,b-5,a-16,b-4,a,b)
        for(let k=0;k<7;k++){
          const u=a+r()*28-15,v=b+r()*26-13
          oval(k%2?'#b13325':'#e47453',u,v,3.7,5.1,r()*3)
          oval('#fdea9c',u,v,1.4)
        }
      }
      p.restore()
    }
    for(let i=0;i<14247;i++)fill(i%2?'#151c1c0b':'#fffef025',r()*960,r()*540,r()*2,1)
  }
  function landscape(){
    const r=random(96834)
    if(snow)snowfield(r)
    if(sand)desert(r)
    if(city)metropolis(r)
    if(ink)scroll(r)
    fill(gradient(423,546,'#090f2600','#090f26a9'),0,423,960,117)
  }
  function weatherPass(){
    if(snow){
      const t=.08+.084*sin(time*.29)
      const a=(1-t)**3*-37+3*(1-t)**2*t*270+3*(1-t)*t*t*702+1021*t**3
      const b=(1-t)**3*128+3*(1-t)*t*314+103*t**3
      line('#142449',3,a,b,a,b+14)
      box('#ab3136',a-16,b+13,33,24,6,'#283151',2)
      box('#b9eaf6',a-13,b+16,27,10,2)
      line('#283151',2,a,b+15,a,b+26)
    }else if(sand||ink){
      for(let i=0;i<5;i++){
        const a=811+i*24+12*sin(time*.28),b=101+abs(i-2)*11+4*sin(time*.5+i)
        const h=sin(time*4+i)*5
        curve('#482841',1.8,a-8,b+h,a-5,b+h,a-4,b,a,b+2)
        curve('#482841',1.8,a,b+2,a+4,b,a+5,b+h,a+8,b+h)
      }
    }else{
      for(let j=0;j<6;j++){
        const a=(time*92+j*267)%1180-92,b=340+(j%3)*68-a*.098
        line(j%2?'#fff9ad':'#acfbff',3,a-38,b+4,a,b)
        glow(a,b,15,'#63bafe')
      }
    }
    for(const [u,v,r,k] of motes){
      const x=(u*1090+(time*(city?-92:21)*(r+.5)%1090)+1090)%1090-56
      const y=(v*596+time*(city?252:22)*(r+.4))%596-36
      if(city)line('#87c9ff5c',1.2,x,y,x-4,y+6+k*8)
      if(ink)oval('#b735237f',x,y,2+r*3,1.6,k*7+time)
      if(snow)oval('#ffffffcc',x,y,.5+r*1.85)
      if(sand)line('#ffda926f',1.4,x,y,x-4-r*12,y+1)
    }
  }
  const gearGold='#ffb85b'
  function panel(){
    const x=bx-16,y=by-16,w=width+32,h=height+32
    box('#0e0c22a3',x-6,y+8,w+12,h+9,33)
    box(gradient(y,y+h,side,jet),x-2,y+1,w+4,h+9,29,jet,4)
    box(gradient(y,y+h,rim,metal,side,metal),x,y,w,h,27,rim,1.3)
    box(gradient(y,y+h,side,jet,side),x+4,y+4,w-8,h-8,24)
    box(jet,x+12,y+12,w-24,h-24,15,metal,1.7)
    for(const sx of [1,-1])for(const sy of [1,-1]){
      p.save()
      p.translate(sx===1?x:x+w,sy===1?y:y+h)
      p.scale(sx,sy)
      line(rim,2.6,5,59,5,29,12,13,31,5,58,5)
      line(metal,2.5,5,75,5,68)
      oval(side,12,13,8);oval(rim,12,12,5.7);oval(metal,12,13,3)
      if(ink||sand)poly(rim,12,1,20,12,12,23,4,12)
      if(city){
        box(ice,3,32,4,33,2);box('#ff82f8',32,3,33,4,2)
        glow(4,32,18,'#72ebffa3')
      }
      p.restore()
    }
    if(snow){
      for(const a of [x+17,x+w-96]){
        for(let i=0;i<7;i++)oval(i%2?'#daeeff':'#f6fcff',a+10*i,y+1,12,4+3*sin(i))
        for(let i=0;i<4;i++)poly('#baedf2',a+i*13,y+h+5,a+13+i*13,y+h+4,a+5+i*13,y+h+21+i%2*13)
      }
    }else if(sand||ink){
      for(const a of [x+18,x+w-18]){
        line('#572225',4,a,y+h+3,a,y+h+35)
        oval(sand?'#fac365':'#a72f26',a,y+h+20,9,14)
        for(let k=0;k<5;k++)line(k%2?'#df4223':'#932a18',2,a-3+k*2,y+h+32,a-6+k*3,y+h+55+3*sin(k))
        box(rim,a-8,y+h+30,16,3)
      }
    }
  }
  function gear(r,color){
    for(let i=0;i<12;i++){
      p.rotate(tau/12);box(color,-4,-r-4,8,8,1)
    }
    arc(color,5.3,0,0,r-2)
  }
  function emblem(){
    if(snow)for(let j=0;j<6;j++){
      p.rotate(PI/3)
      line(quiet,1.9,0,0,0,-16)
      line(quiet,1.9,-5,-13,0,-8,5,-13)
    }
    if(sand){
      poly(quiet,0,-18,16,0,0,18,-16,0)
      poly(jet,0,-12,10,0,0,12,-10,0)
      oval(quiet,0,0,4)
    }
    if(ink){
      for(let j=0;j<5;j++){p.rotate(tau/5);oval(quiet,0,-8,6,9)}
      oval(jet,0,0,5)
    }
    if(city)for(let i=-1;i<=1;i++)line(quiet,4,i*10-4,8,i*10+4,-8)
  }
  function lamp(power){
    const light=power===1?amber:ice
    glow(0,0,57,light+'c6')
    p.save()
    p.rotate(time*.38)
    for(let j=0;j<12;j++){
      p.rotate(tau/12)
      poly(light,-4,-26,0,-36-(j%2)*3,4,-26)
    }
    p.restore()
    oval(light,0,0,26);oval(jet,0,0,22)
    arc(power===1?cream:white,2.2,0,0,23)
    oval(light,0,0,18);oval(white,0,0,12+sin(4*time))
    glow(0,0,31,light+'d5')
    if(power===2){
      oval('#063658',0,0,14);oval(ice,0,0,11);oval('#063658',5,-3,8)
      star(white,6,1,3.7)
    }else star(white,0,0,16)
  }
  function goal(t){
    const warm=t.goal===1,col=warm?amber:ice
    const wrong=t.power&&!t.lit
    const fillColor=t.lit?white:col
    if(t.lit)glow(0,0,47,col+'ea')
    oval(jet,0,0,23)
    arc(wrong?'#ff7673':col,t.lit?4:2.5,0,0,21)
    if(warm){
      star(fillColor,0,0,18)
      if(!t.lit)star(jet,0,0,7.5)
    }else{
      oval(fillColor,0,0,14.8);oval(jet,6,-4,11)
      star(fillColor,7,0,5)
    }
    if(t.lit){
      arc(white,2,0,0,25,-2,-.33)
      star(white,16,-15,6+1.2*sin(5*time))
    }
    if(wrong){
      oval('#ac2947',16,-16,10)
      line(white,2.7,12,-20,20,-12);line(white,2.7,20,-20,12,-12)
    }
  }

  function wires(t){
    const lit=!!t.power,beam=t.power===1?amber:t.power===2?ice:'#ff6981'
    const dirs=[]
    for(let j=0;j<4;j++)if(t.ports&(1<<j))dirs.push(j)
    const bend=dirs.length===2&&dirs[1]-dirs[0]!==2&&!t.goal
    function track(color,width){
      if(bend){
        const a=dirs[0]*PI/2,b=dirs[1]*PI/2
        p.strokeStyle=color;p.lineWidth=width;p.beginPath()
        p.moveTo(sin(a)*50,-cos(a)*50)
        p.lineTo(sin(a)*21,-cos(a)*21)
        p.quadraticCurveTo(0,0,sin(b)*21,-cos(b)*21)
        p.lineTo(sin(b)*50,-cos(b)*50);p.stroke()
      }else{
        for(const d of dirs){
          const a=d*PI/2
          line(color,width,0,0,sin(a)*50,-cos(a)*50)
        }
      }
    }
    p.lineCap='butt'
    track(jet,20)
    track(lit?beam:quiet,13)
    track(lit?white:'#e1eafb',lit?5.6:3)
    p.lineCap='round'
    if(!bend&&dirs.length>=3){oval(lit?beam:quiet,0,0,10);oval(lit?white:jet,0,0,5)}
    for(const d of dirs){
      p.save();p.rotate(d*PI/2)
      if(lit){
        const pos=19+((29*time+11*d)%31)
        oval('#fffdf1',0,-pos,3.5)
        if(t.leaks&(1<<d)){
          glow(0,-49,24,beam+'d6')
          star(white,0,-47,8+sin(time*6)*2)
        }
      }else{
        line('#e2f7ff',2.4,-6,-45,6,-45)
      }
      p.restore()
    }
  }
  function stone(i,cx,cy,f){
    const t=board[i],selected=slide?cursor%cols===i%cols:i===cursor
    const paired=board[cursor].partner===i
    const active=!!t.power
    const warm=t.power===1
    const pairedGear=t.partner>=0
    const recent=tick-lastTurn
    const turn=slide||f===1?0:i===lastIndex?f-1:lastIndex>=0&&board[lastIndex].partner===i?1-f:0
    p.save();p.translate(cx,cy);p.scale(size*.01,size*.01)
    if(!t.ports){
      box(foot,-46,-46,92,92,13,face,1.6)
      p.globalAlpha*=.46
      box(jet,-43,-42,86,86,11)
      emblem();p.restore()
      return
    }
    const tileLight=active?(warm?'#87571e':'#145c79'):face
    const tileDark=active?(warm?'#492c25':'#0b364e'):foot
    box('#060f1c',-48,-46,96,95,13)
    box(gradient(-46,46,quiet,side,jet),-47,-47,94,92,12)
    box(gradient(-43,41,tileLight,tileDark),-44.5,-43,89,86,11)
    box(null,-41,-40,82,80,9,'#ffffff21',1.2)
    poly('#ffffff0b',-42,-31,-34,-41,36,-41,43,-32,43,-15,-43,4)
    if(active)box(null,-44,-44,88,88,12,warm?'#f9bd67a1':'#87ebfb8f',2)
    if(selected||paired)box(selected?'#ffe77714':'#ffb85218',-45,-45,90,90,11)
    if(pairedGear){
      p.save();p.rotate(turn*PI/2);gear(33,gearGold);p.restore()
    }
    if(turn){
      p.save();p.rotate(turn*PI/2)
      const reduce=1-.24*sin(f*PI)
      p.scale(reduce,reduce)
    }
    wires(t)
    if(turn)p.restore()
    if(t.source)lamp(t.source)
    if(t.goal)goal(t)
    if(t.ports===15){
      box(jet,17,-38,19,20,4)
      arc(rim,2.2,26,-29,4,PI,tau)
      box(rim,20,-29,12,8,1.6)
    }
    if(!t.goal&&!t.source&&[1,2,4,8].includes(t.ports)){
      oval(jet,0,0,11);oval(active?cream:quiet,0,0,7)
    }
    if(fresh.includes(i)&&recent<39){
      const d=status==='playing'?recent/39:.32
      p.save();p.globalAlpha=1-d
      for(let k=0;k<7;k++){
        p.rotate(tau/7)
        star(k%2?white:cream,0,-22-d*24,4+4*sin(PI*d))
      }
      p.restore()
    }
    p.restore()
  }
  function focus(cx,cy,w,h,paired){
    const pulse=sin(5*time)
    const col=paired?'#ff9352':'#ffde57'
    p.save()
    p.translate(cx,cy)
    box(null,-w/2,-h/2,w,h,14,'#221e2dd6',8)
    box(null,-w/2,-h/2,w,h,14,col,4.6)
    for(const dx of [-1,1])for(const dy of [-1,1]){
      p.save();p.scale(dx,dy);p.translate(-w/2,-h/2)
      line(paired?'#ffc17f':white,5.6,0,19,0,10,10,0,19,0)
      p.restore()
    }
    if(paired){
      const u=w/2-12,v=12-h/2
      p.save();p.translate(u,v);p.scale(-1,1)
      oval(jet,0,0,14);arc(col,3,0,0,8,-PI*.25,PI*1.56)
      poly(col,2,-7,12,-11,9,0)
      p.restore()
    }else if(!fixed(board[cursor])){
      if(slide){
        const b=h/2+7+pulse*2
        poly(jet,-18,b-3,18,b-3,0,b+18)
        poly(col,-12,b,12,b,0,b+13)
      }else{
        const u=w/2-12,v=12-h/2
        oval(jet,u,v,14);arc(col,3,u,v,8,-PI*.25,PI*1.56)
        poly(col,u+2,v-7,u+12,v-11,u+9,v)
      }
    }
    p.restore()
  }
  function panelContents(){
    const t=min(1,(tick-lastTurn)/frames)
    const f=status==='playing'?1-(1-t)**3:1
    for(let i=0;i<total;i++){
      if(slide&&f<1&&i%cols===lastIndex%cols)continue
      stone(i,centerX(i),centerY(i),f)
    }
    if(slide&&f<1){
      const x=lastIndex%cols
      p.save();p.beginPath();p.rect(bx+x*size,by,size,height);p.clip()
      for(let j=0;j<=rows;j++){
        const i=idx(x,j%rows)
        stone(i,centerX(i),by+(j-.5+f)*size,f)
      }
      p.restore()
    }
    if(mesh)for(let i=0;i<total;i++)if(board[i].partner>i){
      const a=centerX(i),b=centerY(i)+size/2
      for(const sign of [-1,1]){
        box(jet,a+sign*23-6,b-10,12,20,4)
        box(gearGold,a+sign*23-4,b-8,8,16,3)
        line(cream,2,a+sign*23-2,b-5,a+sign*23-2,b+4)
      }
    }
    const turnAge=tick-lastMove
    const amt=tick===lastTurn||status!=='playing'?1:min(1,turnAge/max(2,floor(frames*.51)))
    const ease=1-(1-amt)**3
    const ax=centerX(previous)+(centerX(cursor)-centerX(previous))*ease
    const ay=centerY(previous)+(centerY(cursor)-centerY(previous))*ease
    const partner=board[cursor].partner
    if(partner>=0)focus(centerX(partner),centerY(partner),size-6,size-6,true)
    const shake=tick-lastInvalid<13?sin((tick-lastInvalid)*1.95)*4:0
    focus(ax+shake,slide?by+height*.5:ay,size-2,slide?height:size-2,false)
  }
  function budget(){
    const left=limit-moves
    const kind=slide?'整列下移':fixed(board[cursor])?'固定不转':board[cursor].partner>=0?'双轮反转':'顺时针转'
    const warn=left<=3&&status!=='won'
    p.save();p.translate(480,501)
    box('#10152786',-178,-25,356,59,25)
    box(gradient(-28,28,'#253950','#101b32'),-177,-29,354,56,20,warn?'#ff8168':rim,2)
    line(metal,1.6,-4,-13,-4,13)
    p.font='bold 28px "Microsoft YaHei", sans-serif'
    p.textAlign='center';p.textBaseline='middle'
    p.fillStyle='#f2f5ff'
    p.fillText(kind,-91,0)
    p.fillStyle=warn?'#ff9c78':cream
    p.font='bold 32px "Microsoft YaHei", sans-serif'
    p.fillText('余 '+left+' 步',83,0)
    p.restore()
  }
  function paint(ctx){
    p=ctx;p.lineCap=p.lineJoin='round'
    if(typeof OffscreenCanvas!=='undefined'){
      if(!vista){
        vista=new OffscreenCanvas(960,540)
        p=vista.getContext('2d')
        p.lineCap=p.lineJoin='round'
        landscape()
        p=ctx
      }
      p.drawImage(vista,0,0)
    }else landscape()
    weatherPass()
    panel()
    panelContents()
    budget()
    p=null
  }
  function draw(ctx){
    ctx.save()
    paint(ctx)
    ctx.restore()
  }
  return {step,draw,snapshot,reset}
}
