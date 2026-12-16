// 守芽 · 一次确认推进一回合。格号从左上往右逐行 0..34。
export function createScene(config){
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
}
