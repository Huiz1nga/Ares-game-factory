// 仅供本地试片。原场景函数直接取自对应交付版本，未重写玩法。
const rescueGames={collect:function createScene(config) {
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  if(engine!=='collect'||!['alpine','dusk','neon','ink'].includes(world)||
     !['flow','weight','snap'].includes(feel)||!['sweep','pulse','switch'].includes(pattern)||
     !['easy','normal','hard'].includes(difficulty)||![3,5,7].includes(target)||
     !Number.isInteger(seed)||seed<1||seed>9999)throw new TypeError('小集配置有误')
  const {floor,abs,min,max,sin,cos,PI}=Math,TAU=PI*2
  const room=pattern==='sweep',pairs=pattern==='pulse',sort=pattern==='switch'
  const snow=world==='alpine',dusk=world==='dusk',city=world==='neon',ink=world==='ink'
  const easy=difficulty==='easy',hard=difficulty==='hard'
  const columns=room?7:pairs?hard?4:5:target,rows=room?3:pairs?Math.ceil(target*2/columns):2
  const lives=easy?3:hard?1:2
  const [delay,interval,travel]=({flow:[18,9,6],snap:[11,5,3],weight:[25,13,11]})[feel]
  const ids=Array.from({length:columns*rows},(_,i)=>i)
  const col=i=>i%columns,row=i=>floor(i/columns)
  const near=(a,b)=>abs(col(a)-col(b))+abs(row(a)-row(b))===1
  const items=['cat','lamp','tea','plant','cake','globe','books']
  const titles={cat:'小猫',lamp:'台灯',tea:'茶壶',plant:'盆栽',cake:'蛋糕',globe:'星球',books:'书本'}
  const host={cat:'mat',lamp:'chair',tea:'table'}
  const partner={cat:'软垫',lamp:'扶椅',tea:'茶桌'}
  function random(key){
    let n=Math.imul(seed,0x843ca9b5)^key
    return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
  }
  function mixed(list,r){
    const out=list.slice()
    for(let i=out.length-1;i>0;i--){
      const j=floor(r()*(i+1))
      const v=out[i];out[i]=out[j];out[j]=v
    }
    return out
  }
  let s
  function reset(){
    const r=random(152447),order=mixed(items,r).slice(0,target)
    const slots=Array.from({length:columns},(_,i)=>i)
    s={status:'playing',score:0,hp:lives,time:0,tick:0,turn:0,selected:null,cursor:0,
      board:ids.map(()=>null),requests:[],decor:[],samples:[],done:[],album:[],loose:null,adjust:null,
      event:'',message:'',age:1,motion:[],last:null,pressed:false,held:0,dir:'',slide:1}
    if(room){
      // 每列只设一个主人位，正对的中排格永远不会被别列的搭配占走。
      const kinds=mixed(items.slice(0,3),r),side=floor(r()*2)
      const hosts=mixed(slots,r).slice(0,target)
      for(let i=0;i<hosts.length;i++){
        const x=hosts[i],at=x+((x+side)%2)*14,kind=kinds[i%3]
        s.board[at]=host[kind]
        s.requests.push({at,kind})
      }
      s.cursor=10
    }else if(pairs){
      // 从后往前放，每对分占两列。移除任意露出的同款后，最后放下的剩余对仍可取。
      const height=slots.map(()=>0)
      for(const kind of order){
        const [a,b]=mixed(slots,r).sort((i,j)=>height[i]-height[j])
        for(const x of [a,b])s.board[x+columns*height[x]++]=kind
      }
      const active=ids.filter(accessible)
      s.cursor=active[floor(r()*active.length)]
    }else{
      // 两行活动摆件，底层固定样板。环移可保证每个架子都需要实际整理。
      s.samples=order
      for(const i of ids)s.board[i]=order[col(i)]
      const top=slots.map(()=>easy?0:floor(r()*2))
      const rotate=cells=>{
        const prev=s.board[cells.at(-1)]
        for(let i=cells.length-1;i>0;i--)s.board[cells[i]]=s.board[cells[i-1]]
        s.board[cells[0]]=prev
      }
      rotate(mixed(slots,r).map(x=>x+columns*top[x]))
      if(!easy){
        const extra=mixed(slots,r).slice(0,hard?columns:Math.ceil(columns/2))
        rotate(extra.map(x=>x+columns*(1-top[x])))
      }
      s.cursor=ids.find(accessible)
    }
    s.x=col(s.cursor);s.y=row(s.cursor)
  }
  function accessible(i){
    if(room)return !s.board[i]
    if(!s.board[i])return false
    if(sort)return s.board[i]!==s.samples[col(i)]
    if(easy)return true
    for(let j=i+columns;j<ids.length;j+=columns)if(s.board[j])return false
    return true
  }
  reset()
  function reject(reason){
    s.message=reason;s.age=0;s.event='blocked';s.motion=[]
  }
  function begin(event,from,to){
    s.turn++;s.age=0;s.message='';s.event=event;s.motion=[]
    s.last={turn:s.turn,event,from,to,gain:0,completed:[]}
  }
  function miss(from,i,message){
    begin('miss',from,i)
    s.message=message;s.hp--;s.selected=null
    if(!s.hp)s.status='lost'
  }
  function gain(value){
    s.score+=value;s.last.gain=value
    if(s.score===target){s.status='won';s.age=.48}
  }
  function choose(){
    const i=s.cursor,item=s.board[i],pick=s.selected
    if(room){
      if(s.adjust!==null){
        const entry=s.decor[s.adjust]
        if(entry.cell===i){begin('release',i,i);s.adjust=null;return}
        if(!accessible(i)||!near(i,entry.at)){reject('移到原家具旁，原位可取消。');return}
        begin('move',entry.cell,i)
        s.motion.push({kind:entry.kind,from:entry.cell,to:i})
        s.board[entry.cell]=null;entry.cell=i;s.board[i]=entry.kind;s.adjust=null
        return
      }
      const q=s.requests[s.score]
      if(!accessible(i)){
        const index=s.decor.findIndex(o=>o.cell===i)
        if(index!==-1&&s.loose===null){
          s.adjust=index;begin('lift',i,i)
        }else reject('另选空位放下。')
        return
      }
      const prev=s.loose
      if(prev!==null)s.board[prev]=null
      s.board[i]=q.kind
      if(!near(i,q.at)){
        miss(prev??q.at,i,'没靠在家具旁，换个空位。')
        s.loose=i
        return
      }
      begin('place',prev??q.at,i)
      s.loose=null;s.decor.push({...q,cell:i})
      s.motion.push({kind:q.kind,from:prev??i,to:i})
      gain(1);return
    }
    if(!accessible(i)){
      if(!item)reject('这里已经收好了。')
      else reject(pairs?'先拿每列最前面的摆件。':'带勾的已经放对了。')
      return
    }
    if(pick===null){
      begin('pick',i,i);s.selected=i;return
    }
    if(i===pick){
      begin('release',i,i);s.selected=null;return
    }
    const held=s.board[pick]
    if(pairs){
      if(item!==held){miss(pick,i,'请选两个相同的摆件。');return}
      begin('pair',pick,i)
      s.board[pick]=null;s.board[i]=null
      s.album.push(item)
      for(const k of [pick,i])s.motion.push({kind:item,from:k,to:s.score})
      s.selected=null;gain(1);return
    }
    if(held!==s.samples[col(i)]){
      miss(pick,i,'放到和手中摆件同款的那列。');return
    }
    begin('swap',pick,i)
    s.board[i]=held;s.board[pick]=item;s.selected=null
    s.motion.push({kind:held,from:pick,to:i},{kind:item,from:i,to:pick})
    for(const x of [col(i),col(pick)]){
      if(s.board[x]===s.samples[x]&&s.board[x+columns]===s.samples[x]){
        s.done.push(x);s.last.completed.push(x)
        s.board[x]=null;s.board[x+columns]=null
      }
    }
    gain(s.last.completed.length)
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    s.tick++;s.time+=dt;s.age+=dt
    const dx=Number(!!input.right)-Number(!!input.left)
    const dy=dx?0:Number(!!input.down)-Number(!!input.up)
    const direction=dx?dx>0?'right':'left':dy?dy>0?'down':'up':''
    if(s.dir!==direction){s.dir=direction;s.held=0}
    if(direction){
      if(!s.held||(s.held>=delay&&(s.held-delay)%interval===0)){
        const x=col(s.cursor)+dx,y=row(s.cursor)+dy
        if(x>=0&&x<columns&&y>=0&&y<rows){
          s.cursor=x+y*columns;s.slide=0;s.message=''
        }
      }
      s.held++
    }
    s.slide=min(1,s.slide+1/travel)
    const k=1-(1-s.slide)**2
    s.x+=(col(s.cursor)-s.x)*k;s.y+=(row(s.cursor)-s.y)*k
    if(input.action&&!s.pressed){
      s.x=col(s.cursor);s.y=row(s.cursor);s.slide=1
      choose()
    }
    s.pressed=!!input.action
  }
  function hint(){
    if(s.status==='won')return room?'布置完成！':pairs?'全部配齐了！':'都收好了！'
    if(s.status==='lost')return '爱心用完了，重新试试。'
    if(s.message&&s.age<1.15)return s.message
    if(room){
      if(s.adjust!==null)return '移到原家具旁，原位可取消。'
      if(s.loose===null&&s.decor.some(o=>o.cell===s.cursor))return '再确认可挪动这件摆设。'
      const k=s.requests[s.score].kind
      return titles[k]+'放在发光'+partner[k]+'旁，别放斜角。'
    }
    if(pairs)return s.selected!==null?'再选一个'+titles[s.board[s.selected]]+'，原位可放回。':
      easy?'确认两件同款，收进展示台。':'每列从下往上，选两件同款。'
    if(s.selected!==null)return '选底牌是'+titles[s.board[s.selected]]+'的列，换掉错件。'
    return '看底牌，选错位摆件交换。'
  }
  function snapshot(){
    const {status,score,hp,tick,time,turn,cursor,board,selected,requests,decor,album,samples,done,last,event}=s
    const req=room&&score<target?(s.adjust===null?requests[score]:decor[s.adjust]):null
    return {status,score,target,hint:hint(),pattern,hp,maxHp:lives,tick,time,turn,event,
      cols:columns,rows,cursor,selected,board:board.slice(),available:ids.filter(accessible),
      loose:s.loose,adjust:s.adjust,
      held:req?req.kind:selected===null?null:board[selected],
      request:req?{...req}:null,requests:requests.map(q=>({...q})),decor:decor.map(q=>({...q})),
      album:album.slice(),samples:samples.slice(),done:done.slice(),
      frontOnly:pairs&&!easy,repeatDelay:delay,repeatEvery:interval,
      last:last?{...last,completed:last.completed.slice()}:null}
  }


  // 桌面透视与手绘摆件。图形资源、地貌和光照全在本实例内。
  let c,roomLayer
  const vectors=new Map()
  const dark='#352539',ivory='#fff6d9',sun='#ffca54',teal='#40ffe2'
  function grad(x,y,u,v,...colors){
    const g=c.createLinearGradient(x,y,u,v)
    colors.forEach((z,i)=>g.addColorStop(i/(colors.length-1),z))
    return g
  }
  function shade(top,base,y=-35,bottom=35){return grad(-9,y,9,bottom,top,base)}
  function rect(z,x,y,w,h){c.fillStyle=z;c.fillRect(x,y,w,h)}
  function finish(f,e,t){
    if(f){c.fillStyle=f;c.fill()}
    if(e){c.lineWidth=t||1;c.strokeStyle=e;c.stroke()}
  }
  function shape(f,path,e,t=2){
    let p=vectors.get(path)
    if(!p){p=new Path2D(path);vectors.set(path,p)}
    if(f){c.fillStyle=f;c.fill(p)}
    if(e){c.strokeStyle=e;c.lineWidth=t;c.stroke(p)}
  }
  function poly(fill,...pts){
    c.beginPath();c.moveTo(pts[0],pts[1])
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
    c.closePath();finish(fill)
  }
  function line(z,t,...a){
    c.beginPath();c.moveTo(a[0],a[1])
    for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1])
    finish(null,z,t)
  }
  function oval(z,x,y,w,h=w,angle=0,e,t=1){
    c.beginPath();c.ellipse(x,y,w,h,angle,0,TAU);finish(z,e,t)
  }
  function box(f,x,y,w,h,r,e,t=1){
    c.beginPath();c.roundRect(x,y,w,h,r);finish(f,e,t)
  }
  function glow(z,x,y,r,p){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,z);g.addColorStop(1,z+'00')
    c.save();c.globalAlpha*=p;rect(g,x-r,y-r,2*r,2*r);c.restore()
  }
  function star(z,x,y,r){
    poly(z,x,y-r,x+r*.21,y-r*.24,x+r*.83,y,x+r*.21,y+r*.24,
      x,y+r,x-r*.21,y+r*.24,x-r*.83,y,x-r*.21,y-r*.24)
  }
  function cloud(y,scale,r){
    for(let j=0;j<12;j++){
      const x=r()*960
      oval('#fff6d970',x,y+r()*18,r()*92*scale+20,2+r()*6)
      oval('#fffff281',x-28,y+r()*14,9+r()*52,1.5)
    }
  }
  function pine(x,y,z){
    c.save();c.translate(x,y);c.scale(z,z)
    poly('#402f43',-4,0,0,-89,5,0)
    for(let j=0;j<4;j++){
      const a=-8-j*21,w=33-j*6
      poly('#244360',-w,a,0,a-44,w,a-1,13,a,5,a+3,-16,a-1)
      poly('#53879b',-w,a-4,0,a-43,-4,a-5,-14,a-2,-11,a-8)
      poly('#daeff2',-w,a-8,0,a-50,w,a-8,5,a-15,4,a-8,-6,a-12,-8,a-9)
      poly('#fffee9',-w,a-8,0,a-50,w*.63,a-19,1,a-25,-8,a-17,-5,a-23)
    }
    c.restore()
  }
  function skyline(r){
    const sky=city?['#231e52','#ce4b92','#ffab7c','#251942']:dusk?['#da6c52','#ffd379','#ed905a','#c45546']:
      snow?['#4f97c8','#b6ebff','#fffce0','#648cad']:['#abc8c4','#f3f2dc','#fff0d1','#95b7a6']
    rect(grad(0,0,0,355,...sky),0,0,960,540)
    const x=city?741:ink?636:dusk?163:248,y=city?77:dusk?57:55
    glow(ink?'#ffac83':'#fff29b',x,y,154,.74)
    oval(ink?'#d14c38':city?'#ffdc8f':'#fffae0',x,y,city?52:ink?35:42)
    if(city){
      for(let i=0;i<6;i++)rect('#b6427a',x-54,y+5+i*8,108,2+i*.7)
      for(let j=0;j<2;j++)for(let i=-5;i<970;i+=31+j*15){
        const a=i+16*r(),b=35+r()*97+50*j,w=25+25*r()
        rect(j?'#101a3e':'#3c295c',a,b,w,397)
        rect('#875a9d',a,b,w,2)
        for(let k=b+7;k<340;k+=8)for(let u=5;u<w-4;u+=7){
          if(r()<.45)rect(r()<.4?'#ff9d9e':'#80f6ff',a+u,k,3,2)
        }
        if(r()<.5){line('#413764',2,a+8,b,a+8,b-23);oval('#ff6888',a+8,b-24,2)}
      }
      for(let j=0;j<65;j++)star('#fff3ee',r()*960,r()*74,1+r()*2)
      for(const p of [59,906]){
        poly('#1c1d41',p-22,315,p-3,44,p+4,44,p+22,315)
        for(let i=0;i<3;i++){
          oval('#2a224c',p,99+i*12,21+5*i,7)
          oval('#5efdff',p,96+i*12,21+5*i,3)
        }
        glow('#4bdeee',p,114,56,.42)
      }
      return
    }
    for(let layer=0;layer<3;layer++){
      for(let i=-110;i<1070;i+=63){
        const a=i+r()*58,b=19+r()*95+68*layer,w=65+r()*60
        if(dusk){
          const hue=['#e0834f83','#b94845b2','#87304a'][layer]
          poly(hue,a-w,b+135,a-w*.45,b+67,a-w*.36,b,a+w*.28,b-8,a+w*.57,b+53,a+w,b+149)
          line('#ffc87a96',4,a-w*.39,b+14,a+w*.32,b+6)
          line('#ffe2885e',2,a-w*.42,b+37,a+w*.47,b+31)
        }else if(snow){
          poly(['#6fa2c7aa','#376794c2','#326183'][layer],a-w,b+112,a-25,b+18,a,b,a+w,b+110)
          poly('#f8ffff',a-w*.54,b+52,a,b-3,a+w*.47,b+52,a+w*.19,b+31,a+w*.24,b+45,a-5,b+25,a-22,b+43,a-20,b+34)
          poly('#bad9e4',a,b-3,a+w*.82,b+94,a+25,b+63)
        }else{
          const z=['#648c8f75','#3856519f','#273e43a4'][layer],pts=[]
          for(let j=-21;j<=21;j++)pts.push(a+j*w/21,b+125*(j/21)**2+9*r())
          poly(z,...pts,a+w,b+162,a-w,b+163)
          for(let j=0;j<22;j++){
            const u=a+(r()-.5)*w
            line('#faefcd44',r()*3,u,b+18+r()*39,u-16,b+121)
          }
        }
      }
      cloud(66+layer*67,1.4,r)
    }
    if(snow)for(const p of [0,1])for(let j=0;j<5;j++)pine(p*960+(p?-1:1)*r()*119,217+r()*100,.83+r()*.88)
    if(ink){
      for(let j=0;j<6;j++){
        const a=323+j*17,b=52-3*j+sin(j)*5
        line('#152c2f',1.9,a-6,b-3,a,b,a+7,b-5)
      }
      for(let j=0;j<4;j++){
        const x=39,y=183-j*15,w=32-4*j
        rect('#292d32',x-w*.61,y,w*1.2,16)
        poly('#152f30',x-w,y,x-w-8,y-7,x-w*.48,y-5,x,y-15,x+w*.48,y-5,x+w+8,y-7,x+w,y)
        rect('#ffb363',x-2,y+1,5,6)
      }
    }
  }
  function hanging(x,y,r){
    const hue=city?'#79f7ff':ink?'#f8513f':snow?'#ffc362':'#f4b035'
    line('#462d3b',3,x,0,x,y)
    glow(hue,x,y,51,.55)
    box('#4d3343',x-12,y-25,24,8,3)
    oval(grad(x-20,y,x+21,y,'#913b39',hue,'#fff6b5',hue,'#943637'),x,y,20,20,0,'#693038',1.6)
    for(let i=-2;i<3;i++)line('#98433981',1,x-17,y+6*i,x+17,y+6*i)
    box('#4d3343',x-11,y+17,22,6,2)
    line(hue,2,x,y+23,x,y+31)
    poly(hue,x-1,y+31,x+1,y+31,x+4,y+47,x-4,y+47)
  }
  function windowArt(){
    const r=random(6331)
    skyline(r)
    const wood=city?'#151632':snow?'#583840':ink?'#253d39':'#793639'
    for(const x of [0,91,861,948]){
      rect(wood,x,0,16,514);rect(city?'#5ac7ea':'#ffd2849a',x+3,0,2,514)
    }
    if(city){
      line('#997dcf',7,95,7,865,7);line('#82fcfd',3,95,7,865,7)
      for(const x of [110,855])glow('#4ef5ff',x,25,94,.51)
    }else if(dusk){
      for(let i=0;i<20;i++){
        const x=i*50-19
        rect(i%2?'#cd4537':'#f6b963',x,0,50,12)
        oval(i%2?'#cd4537':'#f6b963',x+25,12,25,13)
        line('#ffe3a8',2,x+6,16,x+25,21,x+43,16)
      }
    }else if(ink){
      for(let j=0;j<2;j++){
        c.save();if(j){c.translate(960,0);c.scale(-1,1)}
        for(let i=0;i<13;i++){
          const a=i*7
          line(wood,3,104+a,0,104+a,69-i*5)
          line(wood,3,104,a,190-a,a)
        }
        c.restore()
      }
    }
    for(const j of [0,1]){
      c.save();if(j){c.translate(960,0);c.scale(-1,1)}
      if(!ink&&!city){
        const col=snow?'#993e41':'#a33936'
        shape(col,'M0 0 H155 Q123 84 47 168 L81 404 H0Z')
        shape(snow?'#b85b4c':'#e07642','M22 0 H116 Q104 88 48 152 Q69 71 22 0')
        shape(null,'M138 0 Q112 92 44 156 L68 325','#f8c76a',5)
        line('#713137',8,1,14,24,90,39,161)
        line('#ffce72',9,0,163,50,153)
        line('#732638',3,0,163,50,153)
      }
      if(ink||dusk)hanging(j?49:134,ink?63:67,r)
      if(ink){
        for(let k=0;k<14;k++){
          const x=38+r()*68,y=72+r()*58
          line('#23413b',2,0,36,x,y)
          oval('#183935',x,y,18,4,.3+r())
        }
      }
      c.restore()
    }
    if(city||snow){
      const pts=[91,1]
      for(let j=0;j<=26;j++)pts.push(91+j*30,1+sin(j/26*PI)*31)
      line(wood,2,...pts)
      for(let j=0;j<=26;j++){
        const x=91+j*30,y=4+sin(j/26*PI)*31,z=city?(j%2?'#ff6cbd':'#54e7ff'):'#ffcf63'
        glow(z,x,y,13,.72);oval('#fffac0',x,y,3,4)
      }
    }
    rect(wood,0,322,960,222)
    rect(city?'#322e54':ink?'#52645a':'#af6445',0,335,960,204)
    for(let j=0;j<15;j++)line('#180d262b',2,j*66,330,j*74-34,540)
  }
  function deskPath(inset,dy){
    const left=99+inset,top=109+inset+dy,right=960-left,bottom=449-inset+dy
    c.beginPath();c.moveTo(left+13,top);c.lineTo(right-13,top)
    c.quadraticCurveTo(right,top,right+4,top+13)
    c.lineTo(right+58,bottom-16);c.quadraticCurveTo(right+62,bottom,right+39,bottom)
    c.lineTo(left-39,bottom);c.quadraticCurveTo(left-62,bottom,left-58,bottom-16)
    c.lineTo(left-4,top+13);c.quadraticCurveTo(left,top,left+13,top);c.closePath()
  }
  function desk(){
    const r=random(888)
    const trim=ink?'#d3ae70':snow?'#efc877':city?'#56e8f6':'#ffcb63'
    const side=city?'#151634':ink?'#223933':snow?'#5e3233':'#782f2b'
    const plank=city?['#424569','#2d3351','#202844']:snow?['#fae2b6','#dda56f','#b76642']:
      ink?['#f8eacf','#d4c39d','#a4835b']:['#e5a258','#c96b35','#904439']
    oval('#100f235b',480,504,477,33)
    for(const p of [101,780]){
      box(side,p,455,64,72,10,dark,3)
      rect(trim,p+4,509,56,7)
    }
    for(const [y,z] of [[53,side],[47,trim],[43,side],[9,plank[2]],[5,side],[0,trim]]){
      deskPath(0,y);finish(z,dark,1.6)
    }
    deskPath(4,0);finish(grad(200,68,456,488,...plank))
    c.save();c.clip()
    for(let j=0;j<10;j++){
      const y=110+j*39
      if(city){
        line('#91bdff20',1.7,24,y,937,y)
        line('#91bdff20',1.7,84+j*88,108,22+j*103,450)
      }else{
        line('#6d3f233d',2,0,y,960,y)
        line('#fff4c34c',1,0,y+2,960,y+2)
        for(let k=0;k<46;k++){
          const x=r()*946,v=y+r()*38
          c.beginPath();c.moveTo(x,v)
          c.bezierCurveTo(x+40,v-4,x+55,v+5,x+123*r()+90,v+1)
          finish(null,k%3?'#6d33171b':'#ffffdf3c',.5+r()*1.2)
        }
      }
    }
    if(!sort){
      const cloth=city?['#334165','#292b52','#211f42']:ink?['#769884','#537f74','#335b59']:
        snow?['#618ea0','#477b8b','#285064']:['#ac5154','#923d42','#742e3e']
      deskPath(18,0);finish(grad(190,141,470,462,...cloth),side,4)
      c.save();c.clip()
      if(snow){
        for(let j=0;j<24;j++)rect('#dfffff0f',j*44,115,21,327)
        for(let j=0;j<10;j++)rect('#c4faff12',30,113+j*37,900,13)
      }else if(city){
        for(let j=0;j<10;j++){
          const x=102+j*82
          line('#80b3ff21',2,x,106,x,234,x+43,277,x+43,436)
          oval('#99ceff5e',x,231,4)
        }
      }else if(ink){
        for(let i=0;i<27;i++){
          const x=r()*770+90,y=r()*306+121
          for(let j=0;j<4;j++)oval(null,x,y,26-j*6,8-j*1.5,-.13,'#f4ffdf1f',1)
        }
      }else{
        for(let j=0;j<7;j++)for(let k=0;k<18;k++){
          const x=k*48+56,y=j*48+139
          line('#ffde9630',1.3,x-24,y,x,y-20,x+24,y,x,y+20,x-24,y)
          star('#ffe2ad42',x,y,4)
        }
      }
      for(let j=0;j<6500;j++){
        const x=r()*920,y=111+r()*338
        rect(j%2?'#11152f17':'#ffefb91c',x,y,1+r()*3,.5+r())
      }
      c.restore()
      c.save();c.setLineDash([4,7]);deskPath(23,0);finish(null,city?'#80eaff':trim,2.1);c.restore()
    }
    const shafts=grad(110,120,779,440,'#fff4c21f','#ffeab500')
    for(let i=0;i<4;i++)poly(shafts,127+i*92,84,180+i*92,84,480+i*129,440,392+i*126,440)
    c.restore()
    for(const x of [82,877]){
      oval(side,x,466,11,10,0,trim,2)
      star(trim,x,466,7)
    }
    for(let j=0;j<2;j++){
      const x=j?688:136
      line(trim,2,x,472,x+138,472)
      for(let k=0;k<4;k++)star(trim,x+44+k*17,472,5)
    }
  }

  // 摆件以底座中心上方约 28 像素为原点。所有类别靠轮廓与构造辨认。
  function kitten(t){
    shape(null,'M15 18 Q40 24 31 -2','#673b3b',12)
    shape(null,'M15 18 Q40 24 31 -2','#f79b38',7)
    oval('#e9873a',0,11,22,19,0,dark,3)
    oval('#fff1cd',1,14,14,14)
    for(const d of [-1,1])oval('#fff7e1',d*11,25,8,5,0,dark,2.5)
    box('#d92e42',-18,5,36,9,5,dark,2)
    oval(sun,0,14,5,5,0,'#854828',1.7)
    shape(shade('#ffc05e','#e86328'),'M-24 -7 L-25 -32 Q-24 -37 -9 -24 Q0 -27 9 -24 Q25 -37 26 -31 L24 -8 Q30 12 0 10 Q-29 12 -24 -7Z',dark,3)
    for(const d of [-1,1]){
      poly('#f38173',d*13,-23,d*22,-29,d*20,-17)
      oval('#ffefd0',d*7,0,11,8)
      oval(dark,d*10,-8,3.3,t%4>3.83?1:4.5)
      if(t%4<3.83)oval('#fffafa',d*10+1,-10,1)
      line('#97472f',2,d*23,-5,d*18,-3)
      line('#97472f',2,d*23,0,d*19,1)
    }
    poly('#a94728',-5,-24,0,-13,5,-24)
    oval('#b04c43',0,-3,3,2)
    shape(null,'M-6 1 Q-2 5 0 1 Q3 5 6 1',dark,1.6)
  }
  function lamp(t,live){
    if(live)glow('#ffd24b',0,-2,73,.62+.11*sin(t*2))
    oval('#a25d32',0,22,23,9,0,dark,3)
    oval('#ffdc80',0,19,21,7,0,'#b16020',1.6)
    box('#ffc762',-5,-14,10,34,4,dark,2.5)
    line('#ffecad',2,-2,1,-2,17)
    oval('#f9ac3c',0,9,7,5,0,'#a85928',2)
    line('#64393a',2,17,-6,17,8);oval('#ff8f39',17,10,3,4,0,dark,1.5)
    oval('#ffdc63',0,-30,5,6,0,dark,2.5)
    shape(shade('#ffdb46','#ee572b',-28,4),'M-17 -28 Q0 -34 17 -28 L29 -1 Q26 6 0 6 Q-29 5 -29 -1Z',dark,3)
    for(let i=-2;i<=2;i++)line('#fff099ad',2,i*6,-26,i*10,-1)
    oval('#ffed9c',0,0,27,5,0,'#9f5323',2)
    oval('#fff9c1',0,1,8,6)
    if(live)glow('#ffffb4',0,4,26,.83)
  }
  function tea(t,live){
    shape(null,'M19 -10 Q40 -22 34 4 Q31 14 21 15',dark,10)
    shape(null,'M19 -10 Q40 -22 34 4 Q31 14 21 15','#60d9d1',5)
    shape('#73ddd3','M-15 -1 Q-27 2 -31 -13 L-42 -13 Q-33 -7 -31 7 Q-25 18 -13 18Z',dark,2.8)
    oval('#237674',1,25,17,5,0,dark,2)
    oval(shade('#bcffed','#179894',-15,26),1,6,26,21,0,dark,3)
    shape(null,'M-21 12 Q-1 26 24 12','#fff5c6',3)
    star('#fffae0',2,3,10)
    oval('#ffffffaa',-16,0,3,6,.6)
    oval('#fff1bd',1,-13,19,6,0,dark,2.3)
    shape('#3fe1ce','M-16 -14 Q0 -32 18 -14 Q2 -10 -16 -14Z',dark,2.4)
    oval('#ffbd53',1,-24,6,5,0,dark,2.2)
    if(live)for(let i=0;i<2;i++){
      const y=-17-(t*13+i*9)%21
      line('#fff7d9ae',2.6,-37+i*5,y,-34+i*5,y-6,-38+i*5,y-11)
    }
  }
  function plant(t){
    for(let j=0;j<8;j++){
      const a=(j/7-.5)*2.8+.06*sin(t*2+j)
      c.save();c.translate(0,-2);c.rotate(a)
      const h=j%2?37:30
      shape(j%2?'#4ebd66':'#79d875',j%2?'M0 3 Q-20 -26 0 -37 Q19 -24 0 3Z':'M0 3 Q-18 -17 0 -30 Q16 -18 0 3Z','#1f513d',2.5)
      line('#cbf587',1.8,0,-2,0,-h*.74)
      c.restore()
    }
    shape(shade('#fb8650','#b9393e',1,25),'M-23 1 Q-22 21 -15 28 Q1 34 16 28 L23 2Z',dark,3)
    box('#ffb962',-26,-4,52,12,5,dark,2.5)
    for(let j=-1;j<=1;j++)star('#ffefbc',j*10,18,5)
  }
  function cake(){
    oval('#84c2da',0,21,35,11,0,dark,3)
    oval('#fff7de',0,17,34,10)
    shape('#ea714c','M-27 -8 L27 -8 V15 Q0 29 -27 15Z',dark,2.5)
    shape('#ffefd2','M-26 4 Q0 14 26 4 L26 12 Q0 22 -26 12Z')
    shape('#ffa4b3','M-28 -7 Q0 -28 28 -7 V-1 Q23 10 15 2 Q5 15 -3 5 Q-11 12 -18 2 Q-28 7 -28 -7Z',dark,2.4)
    oval('#ffece2',0,-9,27,9,0,'#b45560',1.8)
    for(let j=-1;j<=1;j++)oval('#fff4c0',j*14,-14,8,7,0,'#ce7047',1.4)
    shape(null,'M0 -20 Q-3 -31 7 -35','#34613e',3)
    oval('#fc3056',0,-22,10,9,0,dark,2.3)
    oval('#ffecdf',-3,-25,3,2)
  }
  function globe(t){
    oval('#cb7a42',0,21,24,8,0,dark,2.5)
    box('#ffce69',-19,12,38,12,5,dark,2)
    oval(shade('#a290ff','#402489'),0,-6,26,26,0,dark,3)
    oval(null,0,-6,37,10,-.38,'#ffcb55',4.2)
    shape('#ffeb76','M-4 -22 Q-14 -5 7 -3 Q-13 10 -17 -10 Q-16 -20 -4 -22Z')
    star('#fffcca',10,-14,6+sin(t*2))
    star('#fffcca',3,5,5)
    oval('#ffffff99',-7,-26,7,2,-.55)
  }
  function books(){
    for(let i=0;i<3;i++){
      c.save();c.translate((i-1)*3,18-17*i);c.rotate(i===1?.065:-.06)
      const z=['#3685cd','#f7c252','#d34d4b'][i]
      box(z,-30,-9,60,18,5,dark,2.6)
      box('#fff0c9',-22,-5,48,10,2,'#9d7342',1.5)
      line('#b89464',1.5,-17,0,18,0)
      if(i===2)poly('#e9365c',8,0,15,0,15,15,11,10,8,15)
      line('#ffd26a',2,-26,-5,-26,4)
      c.restore()
    }
    poly('#d8444e',-26,-27,-18,-35,34,-34,30,-24)
    line(dark,2.5,-26,-27,-18,-35,34,-34,33,-20)
    line('#ffbb56',2,-13,-31,19,-30)
  }
  function mat(){
    oval('#67364e',0,10,39,21,0,dark,3)
    oval(shade('#fc9e9b','#c94c70',-15,20),0,4,39,21,0,dark,2)
    oval('#933451',0,1,26,12,0,'#ffbc93',2.5)
    for(let j=0;j<19;j++)oval('#ffd6b4',33*cos(j*TAU/19),4+16*sin(j*TAU/19),1.6)
    for(let j=-1;j<=1;j++)oval('#ffa4a5',j*7,-2+abs(j)*2,2)
    oval('#ffa4a5',0,5,5,3)
  }
  function chair(){
    for(const d of [-1,1])box('#9a5e35',d*25-4,16,8,19,3,dark,2.5)
    box('#644373',-33,-33,66,53,16,dark,3)
    box(shade('#e1b8fb','#9263ac'),-28,-32,55,45,13,dark,2.4)
    for(const x of [-13,0,13])oval('#7c457b',x,-20,2.4)
    box('#ac73b7',-34,2,68,24,10,dark,3)
    box('#e3b8f5',-26,-4,52,21,8,dark,2)
    for(const d of [-1,1])box('#bc83cb',d*29-8,-14,17,35,8,dark,2.6)
    c.save();c.rotate(.18)
    box('#ffbb5f',-14,-17,28,23,6,'#814553',2)
    star('#fff3ba',0,-6,7);c.restore()
  }
  function table(){
    for(const x of [-26,23])box('#955235',x-5,0,11,31,4,dark,2.6)
    oval('#995030',0,6,39,17,0,dark,3)
    oval(shade('#ffcf76','#db863e'),0,0,39,17,0,dark,2)
    shape('#fff2b6','M-16 -14 H9 L15 14 V28 L4 23 L-8 28 V15Z','#673548',2)
    oval('#f6b54d',-1,-4,13,6)
    oval('#e9f1e2',-2,-9,9,8,0,dark,2.2);oval('#7b4529',-2,-14,9,3.5,0,dark,2.3)
    oval(null,8,-9,5,4,0,dark,2)
    oval('#9f5434',22,1,8,5,0,'#653138',1.4)
    oval('#ffc96c',22,-1,8,5)
  }
  const renderers={cat:kitten,lamp,tea,plant,cake,globe,books,mat,chair,table}
  function item(kind,x,y,scale=1,live=false,shadow=true){
    c.save();c.translate(x,y);c.scale(scale,scale)
    if(shadow){
      oval('#150e2030',6,27,37,10)
      oval('#1c142345',2,26,28,7)
    }
    renderers[kind](s.time,live)
    c.restore()
  }
  function scenery(){
    if(!roomLayer){
      const layer=typeof OffscreenCanvas==='function'?new OffscreenCanvas(960,540):c.canvas.ownerDocument.createElement('canvas')
      layer.width=960;layer.height=540
      const out=c
      try{
        c=layer.getContext('2d');c.lineCap='round';c.lineJoin='round'
        windowArt();desk()
        for(const side of [0,1]){
          const x=side?929:30
          c.save();c.translate(x,365);c.scale(side?-1:1,1)
          for(let j=0;j<12;j++){
            const a=.7+j*.16
            oval(j%2?'#195951':'#28796a',cos(a)*54,-19-sin(a)*81,43,9,-a,'#133d44',2)
            line('#75b171',1,cos(a)*50,-16-sin(a)*81,cos(a)*90,-14-sin(a)*106)
          }
          shape('#e6b872','M-39 -26 L28 -26 L21 29 H-33Z',dark,3)
          box('#fff2c9',-38,-35,69,19,6,dark,2)
          c.restore()
        }
        roomLayer=typeof layer.transferToImageBitmap==='function'?layer.transferToImageBitmap():layer
      }finally{c=out}
    }
    c.drawImage(roomLayer,0,0)
    const r=random(983)
    for(let j=0;j<31;j++){
      const x=(r()*1000+sin(j+s.time*.44)*21+s.time*4)%1000-20
      const y=(r()*145+10*s.time)%145
      if(ink)oval('#ff938aab',x,y,4,1.7,s.time+j)
      else if(snow)oval('#ffffffbe',x,y,r()*2+.8)
      else if(city)line('#9ee9ff88',1.1,x,y,x-3,y+7)
      else star('#fff0c68a',x,y,r()*4)
    }
  }

  const pitch=sort?min(169,746/columns):room?106:135
  const px=(x,y)=>480+(x-(columns-1)/2)*pitch*(sort?1:.95+.042*y)
  const py=y=>room?173+y*103:sort?181+y*109:rows===4?151+y*70:rows===3?157+y*93:189+y*135
  const cx=i=>px(col(i),row(i)),cy=i=>py(row(i))
  const size=sort?1.14:pairs?(rows===4?.89:rows===3?1.08:1.32):1.04
  const albumX=i=>480+(i-(target-1)/2)*83
  const albumY=rows>2?419:412
  function check(x,y,k=1){
    c.save();c.translate(x,y);c.scale(k,k)
    oval('#058470',0,0,13,13,0,ivory,2)
    line(ivory,3.5,-6,0,-1,5,7,-5)
    c.restore()
  }
  function heartBar(){
    const n=lives
    box('#392439',480-n*19-14,455,n*38+28,38,17,'#ffdc8e',2.5)
    for(let i=0;i<n;i++){
      c.save();c.translate(480+(i-(n-1)*.5)*38,474)
      if(s.event==='miss'&&s.age<.36&&i===s.hp)c.translate(sin(s.age*49)*4,0)
      shape(i<s.hp?'#ff4563':'#674452','M0 12 C-31 -5 -9 -19 0 -8 C9 -19 31 -5 0 12Z',
        i<s.hp?'#fff4ce':'#946c75',2)
      if(i<s.hp)oval('#fff1b3',-7,-5,3,1.7,-.7)
      c.restore()
    }
  }
  function frame(x,y,w,h,col){
    for(const d of [-1,1])for(const k of [-1,1]){
      const u=x+d*w,v=y+k*h
      line(dark,9,u,v-15*k,u,v,u-d*15,v)
      line(col,5.4,u,v-15*k,u,v,u-d*15,v)
    }
  }
  function cursor(){
    const x=px(s.x,s.y)+(s.message&&s.age<.28?sin(57*s.age)*4:0),y=py(s.y)
    const w=room?45:sort?min(pitch*.43,53):rows===4?46:54
    const h=room?42:sort?45:rows===4?32:rows===3?41:50
    frame(x,y,w,h,s.message&&s.age<.6?'#ff5e6f':ivory)
    const v=y-h+3*sin(s.time*4)
    poly(dark,x-13,v-9,x+13,v-9,x,v+6)
    poly(sun,x-9,v-7,x+9,v-7,x,v+2)
  }
  function spaces(){
    const active=s.status==='playing'?(s.adjust!==null?s.decor[s.adjust]:s.requests[s.score]):null
    for(const o of s.decor){
      const x=cx(o.at),y=cy(o.at),u=cx(o.cell),v=cy(o.cell)
      c.save();c.translate((x+u)/2,(y+v)/2+12);c.rotate(Math.atan2(v-y,u-x))
      const rug=o.kind==='tea'?'#e3824d':o.kind==='cat'?'#df7088':'#6972c6'
      oval('#30193555',2,6,95,41)
      oval(rug,0,0,94,40,0,'#ffdb97',3)
      c.setLineDash([3,5]);oval(null,0,0,87,34,0,'#fffde7cc',1.6)
      c.restore()
    }
    for(const i of ids){
      const x=cx(i),y=cy(i)
      if(s.board[i])continue
      const valid=active&&near(i,active.at)
      if(valid&&(easy||!hard&&i===s.cursor)){
        oval('#1be5ba35',x,y+16,40,19,0,'#a4fff3',2.5)
      }
      star(valid&&easy?'#7affd0':'#fff7c695',x,y+10,valid&&easy?12:6)
      oval(null,x,y+10,12,6,0,'#ffefd953',1.5)
    }
    for(const i of ids){
      const kind=s.board[i],x=cx(i),y=cy(i)
      if(!kind)continue
      const isHost=active?.at===i,live=s.decor.some(o=>o.at===i||o.cell===i)
      if(isHost){
        glow('#ffc849',x,y,73,.85)
        frame(x,y,44,41,'#ffcf4d')
        oval('#ffcf5244',x,y+15,45,23,0,'#ffce59',4.5)
        for(let j=0;j<4;j++){
          const a=j*PI/2+s.time*1.7
          star('#fffbc7',x+cos(a)*45,y+sin(a)*35,7+sin(a))
        }
      }
      if(!s.motion.some(p=>p.to===i&&s.age<.28)){
        const lifted=s.adjust!==null&&s.decor[s.adjust].cell===i
        item(kind,x,y+(lifted?-10:0),size,live)
      }
      if(live&&s.decor.some(o=>o.cell===i))check(x+31,y+22,.81)
      if(i===s.loose){
        oval('#d83944',x+28,y-19,13,13,0,ivory,2)
        line(ivory,4,x+28,y-25,x+28,y-19);oval(ivory,x+28,y-13,2)
      }
    }
    if(active&&accessible(s.cursor)){
      const x=px(s.x,s.y),y=py(s.y)
      c.save();c.globalAlpha=.76
      item(active.kind,x,y-4+sin(s.time*3)*2,.87)
      c.restore()
      if(near(s.cursor,active.at))check(x+29,y+21,.88)
    }
  }
  function casework(){
    const w=target*83+38
    box('#352735',480-w/2,albumY-25,w,57,18,'#e5b569',3)
    for(let i=0;i<target;i++){
      const x=albumX(i)
      oval('#171d2e',x,albumY+4,28,22,0,'#a67855',1.7)
      if(s.album[i]&&!(s.motion.length&&s.age<.36&&s.motion[0].to===i)){
        item(s.album[i],x,albumY,.64,true,false)
        star('#ffdf94',x+24,albumY-16,5)
      }else star('#a07d5e',x,albumY+4,7)
    }
  }
  function exhibit(){
    // 收齐后把每对实物放进同一个玻璃罩，桌沿保留收集顺序。
    const first=floor(target/2)
    for(let j=0;j<2;j++){
      const lineItems=j?s.album.slice(first):s.album.slice(0,first)
      const v=187+j*132,span=174+j*8
      const w=lineItems.length*span
      box('#392230',480-w/2,v+31,w,24,10,dark,3)
      box(city?'#8de7ff':'#ffcd74',480-w/2,v+31,w,8,4)
      for(let a=0;a<lineItems.length;a++){
        const u=480+(a-(lineItems.length-1)/2)*span
        c.save();c.translate(u,v)
        const dome='M-69 20 V-3 C-69 -65 69 -65 69 -3 V20 Q0 48 -69 20 Z'
        shape(shade('#cfecffa5','#a7fff239',-46,19),dome,'#fff9cb',2.6)
        oval('#612e43',0,27,73,18,0,dark,2)
        oval('#ffc874',0,24,72,16,0,'#751f31',1.8)
        oval('#fff3d7',0,21,66,13)
        for(const k of [-1,1]){
          c.save();c.scale(-k,1)
          item(lineItems[a],-29,-2,.80,true)
          c.restore()
        }
        shape(null,'M-58 7 Q-60 -25 -26 -33','#ffffffdb',4)
        line('#ffffff99',2,63,1,63,13)
        star('#fffce0',55,-24,9);star('#ffffff',-39,-27,5)
        oval('#ffc86b',0,-48,9,6,0,'#673747',2)
        check(0,31,.8)
        c.restore()
      }
    }
    casework()
  }
  function display(){
    if(s.status==='won'){exhibit();return}
    const r=rows===4?.86:rows===3?1:1.16
    for(let j=0;j<rows;j++){
      const y=py(j),x=px(0,j)-66
      const depth=rows===4?33:rows===3?40:49
      box('#1d1b2d68',x+2,y+depth-9,964-2*x,16,8)
      box(city?'#101e40':'#8d5444',x,y+depth-11,960-2*x,15,7,'#322032',2)
      box(city?'#73fcfa':'#f9c06e',x,y+depth-10,960-2*x,6,3)
      for(let u=0;u<columns;u++){
        const i=u+j*columns,k=s.board[i],x=cx(i),open=accessible(i)
        oval('#221f334d',x,y+12,47*r,19*r)
        oval(k?open?'#fff4c1':'#a58c87':'#251c2c40',x,y+9,47*r,19*r,0,k?open?'#ffcc78':'#d3a88f':'#fffbe747',2)
        if(!k)continue
        if(!open){
          c.save();c.globalAlpha=.53
          item(k,x,y-6,size*.85)
          c.restore()
          box('#25223ec7',x-28,y+10,56,13,6,'#c6aa90',1.3)
          line('#ffe2b3',3,x-7,y+14,x,y+19,x+7,y+14)
          continue
        }
        const picked=i===s.selected
        if(picked||easy&&s.selected!==null&&s.board[s.selected]===k){
          glow('#ffcf61',x,y,59,.85)
          oval(null,x,y+9,46*r,19*r,0,sun,4.2)
        }
        const lift=picked?-11+sin(s.time*4)*3:0
        item(k,x,y-5+lift,size,true)
        if(picked)check(x+29,y-16,.97)
        else oval('#42ffe8',x,y+depth-5,7.5,5.7,0,'#043039',2.3)
      }
    }
    casework()
  }
  function gift(x,y,kind,w){
    c.save();c.translate(x,y);c.scale(w/100,1)
    oval('#18172a5e',0,62,45,16)
    box(shade('#fbac61','#be5454',-30,55),-39,-27,78,89,8,dark,3)
    box('#ffdc85',-9,-27,18,89,3)
    box('#e56b56',-44,-37,88,22,5,dark,3)
    box('#ffdd6d',-10,-36,20,20,1)
    for(const d of [-1,1]){
      c.save();c.scale(d,1)
      shape('#ffe179','M2 -39 C13 -78 51 -56 29 -42 Q19 -35 2 -39Z','#8a4634',2.5)
      oval('#ca6949',19,-49,9,3,-.38)
      c.restore()
    }
    oval('#ffed9b',0,-41,9,8,0,'#8f4533',2)
    oval('#ffefd3',0,18,25,25,0,'#9b5638',2)
    item(kind,0,18,.57,false,false)
    check(26,46,1.05)
    c.restore()
  }
  function trays(){
    const w=min(145,pitch-9)
    const selected=s.selected===null?null:s.board[s.selected]
    for(let x=0;x<columns;x++){
      const u=px(x,0),kind=s.samples[x],finished=s.done.includes(x)
      const match=kind===selected
      const trim=match?teal:finished?'#fff0a1':city?'#9ca3fe':'#ffcb79'
      const rim=city?'#313768':ink?'#47766b':snow?'#79433c':'#863139'
      box('#180f2980',u-w/2+3,130,w,311,15)
      box(rim,u-w/2,125,w,309,15,trim,match?4.5:2)
      if(finished){
        box('#29213a83',u-w/2+7,132,w-14,205,10)
        if(!s.last?.completed.includes(x)||s.age>=.3)
          gift(u,229,kind,min(w-13,112))
      }else{
        for(const i of [x,x+columns]){
          const k=s.board[i],y=cy(i),wrong=k!==kind,chosen=i===s.selected
          const ready=wrong&&match
          const f=ready?'#46b49d':chosen?'#edab5e':!wrong?'#46887a':city?'#1c2149':'#613942'
          box(f,u-w/2+7,y-45,w-14,91,10,ready?teal:'#191a344a',ready?3:1.7)
          if(chosen)glow('#ffcb57',u,y,58,.8)
          if(!s.motion.some(p=>p.to===i&&s.age<.28))
            item(k,u,y+(chosen?-11+sin(s.time*3)*2:0),min(size,(w-12)/76),true)
          if(!wrong||chosen)check(u+w/2-17,y+30,.86)
          if(ready)star('#fffca6',u-29,y-28,9)
        }
      }
      box('#2d2637',u-w/2+3,343,w-6,8,3)
      box(match?'#afffea':'#ffefca',u-w/2+7,354,w-14,69,14,match?teal:'#906638',match?3.5:2)
      for(const d of [-1,1])oval('#79533a',u+d*(w/2-13),389,3)
      item(kind,u,389,.82,false,false)
      if(match){
        poly('#115d5a',u-12,363,u,349,u+12,363)
        line(teal,3,u-12,363,u,349,u+12,363)
      }
    }
  }
  function animation(){
    const age=s.age
    if(age<.36){
      const t=min(1,age/(pairs?.36:.28)),u=t*t*(3-2*t)
      for(const m of s.motion){
        if(!pairs&&t===1)continue
        const a=cx(m.from),b=cy(m.from)
        const x=pairs?albumX(m.to):cx(m.to),y=pairs?albumY:cy(m.to)
        const lift=sin(t*PI)*48
        item(m.kind,a+(x-a)*u,b+(y-b)*u-lift,size*(1-(pairs?.46:0)*t),true)
      }
    }
    if(age>.7||!s.last?.gain||s.event==='blocked')return
    const t=age/.7
    const at=sort?s.last.completed.map(x=>[px(x,0),229]):pairs?[[albumX(s.score-1),albumY]]:
      [[cx(s.last.to),cy(s.last.to)]]
    c.save();c.globalAlpha=1-t
    for(const [x,y] of at){
      for(let j=0;j<13;j++){
        const a=j*2.4+t,r=27+(40+j%4*10)*Math.sqrt(t)
        star(j%3?'#fff2ae':'#68ffdf',x+r*cos(a),y+r*sin(a)*.7-20*t,9-6*t)
      }
    }
    c.restore()
  }
  function draw(ctx){
    c=ctx;c.save()
    try{
      c.beginPath();c.rect(0,0,960,540);c.clip();c.globalAlpha=1
      c.lineCap='round';c.lineJoin='round'
      scenery()
      if(room)spaces()
      else if(pairs)display()
      else trays()
      if(s.status==='playing')cursor()
      animation()
      heartBar()
    }finally{c.restore();c=null}
  }
  return {step,draw,snapshot,reset}
},
sport:function createScene(config){
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  if(engine!=='sport'||!['alpine','dusk','ink','neon'].includes(world)||
     !['flow','snap','weight'].includes(feel)||!['sweep','switch','pulse'].includes(pattern)||
     !['easy','normal','hard'].includes(difficulty)||!Number.isInteger(seed)||seed<1||seed>9999||
     ![3,5,7].includes(target))throw new TypeError('球场配置有误')
  const {min,max,abs,PI,cos,sin,hypot,sqrt,floor,exp,sign}=Math,TAU=PI*2
  const clamp=(x,a,b)=>max(a,min(b,x)),mix=(a,b,k)=>a+(b-a)*k
  const soccer=pattern==='sweep',tennis=pattern==='switch',golf=pattern==='pulse'
  const ink=world==='ink',city=world==='neon',snow=world==='alpine',sand=world==='dusk'
  const easy=difficulty==='easy',hard=difficulty==='hard',lives=easy?4:hard?2:3
  const [speed,drive,brake,rate,aid]={
    flow:[5.8,9,15,.68,.42],snap:[7.3,28,32,.86,.58],weight:[6.2,4.9,6,.56,.52]
  }[feel]
  const g=9.81,friction=7,ballR=soccer?.12:tennis?.057:.078
  const goalHalf=easy?4.4:hard?3.68:4.02,bar=2.58
  const wallHalf=easy?1.43:hard?2:1.72
  const cupRadius=easy?1.1:hard?.68:.89
  const receiveRadius=(easy?1.56:hard?.91:1.22)+(feel==='flow'?.09:0)
  const contactWidth=(easy?.23:hard?.125:.178)+(feel==='flow'?.04:0)
  function random(k){
    let n=Math.imul(seed,0x9e3779b1)^Math.imul(k,0x85ebca6b)
    return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
  }
  const first=random(596)()>.5?1:-1
  let s,goal
  function change(phase){s.phase=phase;s.age=0}
  function position(x,z,y){return {x,z,y}}
  function setup(){
    const r=random(991+s.attempt*43),side=first*(s.attempt%2?-1:1)
    s.aim=0;s.velocity=0;s.power=0;s.powerDir=1;s.launch=null;s.trail=[]
    s.player=0;s.rival=0;s.reply=0;s.progress=0;s.bounced=false;s.rebound=null
    if(soccer){
      const length=18+r()*3.4,from=(r()-.5)*1.8,aim=side*(2.55+r()*.44)
      goal={length,from,aim,side,wall:from*.55,wallZ:length*.45,wallHalf,goalHalf,bar,
        power:.60+(length-19.6)*.03,margin:easy?.17:hard?.095:.136}
      s.rival=-side*(1.15+r()*.48)
      s.ball=position(from,0,ballR)
      change('aim')
    }else if(golf){
      const length=12.4+r()*5.1,x=side*(2.6+r()*2.05)
      const bend=(r()<.5?-1:1)*(.36+r()*(hard?.9:.47))
      const power=(sqrt(2*friction*length)-7)/12
      const width=(sqrt(2*friction*length)-sqrt(2*friction*(length-cupRadius)))/12
      goal={length,x,bend,side,aim:x-bend,power,margin:width*.58,cupRadius,
        capture:sqrt(2*friction*cupRadius)*1.16,
        sand:[{x:-side*(2.68+r()),z:length*.47,rx:1.6,rz:1.78},
          {x:side*5.91,z:length*.66,rx:1.62,rz:2.03}]}
      s.ball=position(0,0,ballR)
      change('aim')
    }else{
      const receive=side*(2.92+r()*1.12),cross=easy||s.attempt%3!==2
      const open=cross?-side:side
      const from=-open*(2.15+r()*.6)
      const duration=(easy?1.94:hard?1.36:1.67)+.12*r()
      goal={length:22,from,receive,side,open,aim:receive,aimReturn:open*3.92,
        duration,bounce:duration*.745,reach:receiveRadius,window:contactWidth}
      s.rival=from
      s.ball=position(from,22,2.22)
      change('ready')
    }
  }
  function reset(){
    s={status:'playing',score:0,hp:lives,attempt:0,shots:0,time:0,tick:0,
      action:false,phase:'',age:0,last:null}
    setup()
  }
  reset()
  function finish(ok,reason){
    if(ok)s.score++;else s.hp--
    s.attempt++
    s.last={ok,reason,tick:s.tick,attempt:s.attempt,score:s.score,hp:s.hp,
      x:s.ball.x,y:s.ball.y,z:s.ball.z,aim:s.aim,power:s.power,reply:s.reply}
    change('result')
    if(s.score===target||!s.hp){
      s.status=s.score===target?'won':'lost'
      s.age=.32
    }
  }
  function steer(dt,direction){
    const limit=tennis?5.4:6.5
    const key=tennis?'player':'aim'
    s.velocity=mix(s.velocity,direction*speed,1-exp(-(direction?drive:brake)*dt))
    if(abs(s.velocity)<.004)s.velocity=0
    s[key]=clamp(s[key]+s.velocity*dt,-limit,limit)
    if(abs(s[key])>=limit)s.velocity=0
  }
  function trace(){
    s.trail.push({...s.ball})
    if(s.trail.length>15)s.trail.shift()
  }
  function charge(dt){
    // 穿过绿段边缘的那一帧也按剩余时间减速，保证窄窗口的实得时间。
    const slow=golf?aid*.31:aid
    const distance=(goal.power-s.power)*s.powerDir
    const approach=clamp(distance-goal.margin,0,dt*rate)
    const within=clamp(distance+goal.margin-approach,0,(dt*rate-approach)*slow)
    s.power+=s.powerDir*(dt*rate-within*(1/slow-1))
    if(s.power>1){s.power=2-s.power;s.powerDir=-1}
    if(s.power<0){s.power=-s.power;s.powerDir=1}
  }
  // 定点球的侧旋产生恒定横向加速度。纵向速度和仰角由松开时的蓄力共同决定。
  function shot(power,aim){
    if(soccer){
      const vz=15+13*power,vy=4.22+power*2.64
      const duration=goal.length/vz,curve=aim*.535
      return {duration,vz,vy,vx:(aim-goal.from+4*curve)/duration,ax:-8*curve/(duration*duration)}
    }
    const vz=7+12*power,duration=vz/friction
    return {duration,vz,range:vz*duration/2,slope:aim/goal.length}
  }
  function flight(t,a){
    if(soccer)return position(goal.from+a.vx*t+.5*a.ax*t*t,a.vz*t,ballR+a.vy*t-g*t*t/2)
    const z=a.vz*t-.5*friction*t*t
    return position(a.slope*z+goal.bend*(z/goal.length)**2,z,ballR)
  }
  function sandAt(p){
    return goal.sand.some(o=>((p.x-o.x)/o.rx)**2+((p.z-o.z)/o.rz)**2<=1)
  }
  function kick(dt){
    const a=s.launch,t=min(s.age,a.duration),prev=s.ball
    s.ball=flight(t,a)
    if(s.ball.y<ballR){
      s.ball=flight(2*a.vy/g,a)
      return finish(false,'short')
    }
    // 对防守线做交点判定，和帧内的轨迹绘制无关。
    if(prev.z<goal.wallZ&&s.ball.z>=goal.wallZ){
      const p=flight(goal.wallZ/a.vz,a)
      if(abs(p.x-goal.wall)<=wallHalf+ballR&&p.y<=2.34+ballR){
        s.ball=p
        return finish(false,'wall')
      }
    }
    if(t>.18){
      const maxStep=dt*(hard?2.35:easy?1.24:1.77)
      s.rival+=clamp(s.aim-s.rival,-maxStep,maxStep)
    }
    if(t<a.duration)return
    if(abs(s.ball.x)>goalHalf-ballR)return finish(false,'wide')
    if(s.ball.y>bar-ballR)return finish(false,'high')
    if(abs(s.ball.x-s.rival)<(hard?1.48:1.26)&&s.ball.y<2.24)return finish(false,'saved')
    finish(true,'goal')
  }
  function putt(){
    const a=s.launch,t=min(s.age,a.duration),old=s.ball,p=flight(t,a)
    // 球段到洞心的最近点与即时滚速共同判定；过快会越过杯口。
    const dx=p.x-old.x,dz=p.z-old.z
    const k=clamp(((goal.x-old.x)*dx+(goal.length-old.z)*dz)/(dx*dx+dz*dz||1),0,1)
    const d=hypot(old.x+k*dx-goal.x,old.z+k*dz-goal.length)
    const vz=max(0,a.vz-friction*t)
    s.ball=p
    if(sandAt(p))return finish(false,'sand')
    if(d<cupRadius&&vz<=goal.capture){
      s.ball=position(goal.x,goal.length,-.09)
      return finish(true,'cup')
    }
    if(p.z>goal.length+2.5||abs(p.x)>7.25)return finish(false,'over')
    if(t>=a.duration)finish(false,p.z<goal.length-cupRadius?'short':p.z>goal.length+cupRadius?'over':'wide')
  }
  function incoming(t){
    const f=t/goal.duration,b=goal.bounce,u=t-b
    const h0=2.22,vy=(ballR-h0+g*b*b/2)/b
    const y=u<=0?h0+vy*t-g*t*t/2:ballR+(g*b-vy)*.72*u-g*u*u/2
    return position(mix(goal.from,goal.receive,f),22*(1-f),max(ballR,y))
  }
  function contact(){
    return s.phase==='receive'&&abs(s.age-goal.duration)<=contactWidth
  }
  function returnBall(side){
    s.shots++;s.reply=side||-goal.side
    const start={...s.ball}
    const t=1.09
    const x=s.reply*(3.8+.45*(s.age-goal.duration)/contactWidth)
    s.rebound={start,duration:t,vx:(x-start.x)/t,vz:(20.35-start.z)/t,
      vy:(ballR-start.y+g*t*t/2)/t}
    s.trail=[];change('return')
  }
  function rally(dt,dir,press){
    if(s.phase==='ready'){
      if(!dir&&!press)return
      change('serve')
    }
    if(s.phase==='serve'||s.phase==='receive')steer(dt,dir)
    if(s.phase==='serve'){
      s.ball.y=2.22+sin(PI*min(1,s.age/.54))*.74
      if(s.age>=.54){s.ball=incoming(0);change('receive')}
    }else if(s.phase==='receive'){
      trace()
      s.ball=incoming(s.age);s.bounced=s.age>=goal.bounce
      s.progress=s.age/goal.duration
      if(press){
        if(s.age<goal.duration-contactWidth)return finish(false,'early')
        if(!contact())return finish(false,'late')
        if(abs(s.ball.x-s.player)>receiveRadius)return finish(false,'reach')
        return returnBall(dir)
      }
      if(s.age>goal.duration+contactWidth)finish(false,'late')
    }else if(s.phase==='return'){
      trace()
      const a=s.rebound,t=min(s.age,a.duration),old=s.ball
      s.ball=position(a.start.x+a.vx*t,a.start.z+a.vz*t,a.start.y+a.vy*t-g*t*t/2)
      if(old.z<11&&s.ball.z>=11&&s.ball.y<.98)return finish(false,'net')
      const maxStep=(hard?3.85:easy?2.28:3.2)*dt
      if(t>.16)s.rival+=clamp(s.ball.x+a.vx*(a.duration-t)-s.rival,-maxStep,maxStep)
      if(t>=a.duration){
        if(abs(s.ball.x)>4.99)return finish(false,'wide')
        const clear=abs(s.ball.x-s.rival)>1.16
        finish(clear,clear?'winner':'caught')
      }
    }
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    const down=!!input.action,press=down&&!s.action,release=!down&&s.action
    s.action=down;s.tick++;s.time+=dt;s.age+=dt
    const dir=Number(!!input.right)-Number(!!input.left)
    if(s.phase==='result'){
      if(s.age>=.93)setup()
      return
    }
    if(tennis)return rally(dt,dir,press)
    if(s.phase==='aim'||s.phase==='charge'){
      steer(dt,dir)
      if(press){s.power=0;s.powerDir=1;change('charge')}
      if(s.phase==='charge'){
        if(release){
          s.shots++;s.launch=shot(s.power,s.aim);s.velocity=0
          change('swing')
        }else charge(dt)
      }
    }else if(s.phase==='swing'){
      if(s.age>=.18)change('flight')
    }else if(s.phase==='flight'){
      trace()
      if(soccer)kick(dt)
      else putt()
    }
  }
  const feedback={goal:'绕过人墙，进球！',cup:'进洞了！',winner:'打到空当，得分！',
    short:'力度小了，等到绿区再松开。',high:'越过横梁，少蓄一点力。',wide:'偏了，先对准亮圈。',wall:'被挡住了，瞄向球门亮圈。',
    saved:'被扑出，瞄向另一侧。',sand:'陷入沙坑，对准旗杆下的圆。',over:'滚远了，早点松开。',early:'早了，等球弹起再挥拍。',
    late:'晚了，脚下变绿时挥拍。',reach:'离球太远，先跑到接球圈。',net:'触网了，等反弹后挥拍。',caught:'被接住了，打向发光半场。'}
  const sideText=x=>x>0?'右':'左'
  const aligned=()=>tennis?abs(s.player-goal.receive)<=receiveRadius*.78:
    abs(s.aim-goal.aim)<=(soccer?(hard?.30:.52):cupRadius*.46)
  function hint(){
    if(s.phase==='result')return feedback[s.last.reason]
    if(tennis){
      if(s.phase==='return')return '看球能否越过对手。'
      const key=goal.open===-goal.side?'松方向再击球':sideText(goal.open)+'键和击球一起按'
      if(contact())return key+'！'
      return aligned()?'等圈变绿，'+key+'。':'向'+sideText(goal.receive-s.player)+'跑到圈，变绿时击球。'
    }
    if(s.phase==='swing'||s.phase==='flight')return soccer?'看弧线能否绕过人墙。':'看球滚向洞口。'
    if(s.phase==='charge'){
      if(!aligned())return '按住，向'+sideText(goal.aim-s.aim)+'微调到亮圈。'
      if(abs(s.power-goal.power)<=goal.margin)return '现在松开！'
      return s.power>goal.power?'按住等指针回到绿区。':'按住蓄力，进绿区松开。'
    }
    if(aligned())return '瞄准了，按住蓄力，绿区松开。'
    return '向'+sideText(goal.aim-s.aim)+'瞄'+(soccer?'球门亮圈':'旗杆')+'，按住到绿区松开。'
  }
  function snapshot(){
    const {status,score,time,tick,phase,age,attempt,hp,shots,player,rival,aim,velocity,
      power,powerDir,progress,bounced,reply}=s
    const pending=phase==='aim'||phase==='charge'
    const forecast=pending?shot(phase==='aim'?goal.power:power,aim):null
    return {status,score,target,hint:hint(),pattern,time,tick,phase,age,attempt,hp,maxHp:lives,shots,
      player,rival,aim,velocity,brake,aimTarget:goal.aim,aligned:aligned(),power,powerDir,
      green:tennis?null:[goal.power-goal.margin,goal.power+goal.margin],
      distance:goal.length,ball:{...s.ball},landing:forecast?flight(forecast.duration,forecast):null,
      goal:soccer?{half:goalHalf,height:bar,wallX:goal.wall,wallZ:goal.wallZ,wallHalf}:null,
      hole:golf?{x:goal.x,z:goal.length,radius:cupRadius,bend:goal.bend,sand:goal.sand.map(o=>({...o}))}:null,
      receive:tennis?{x:goal.receive,open:goal.open,duration:goal.duration,window:contactWidth,
        radius:receiveRadius,canSwing:contact(),inReach:abs(s.ball.x-player)<=receiveRadius,progress,bounced,reply}:null,
      last:s.last?{...s.last}:null}
  }


  // 摄影机固定在球员后方，所有地面标线、落点、影子和人体比例共用投影。
  let c,backdrop
  const bottom=tennis?416:423,far=tennis?159:soccer?199:184
  const zoom=soccer?64:tennis?59:54,q=tennis?1.02:soccer?.94:.82
  const navy='#12233c',white='#fffdeb',mint='#4dfbba',yellow='#ffce41',red='#ff6357'
  const pitchLine=city?'#72faff':ink?'#fcf8da':'#ebffed'
  function project(x,z,y=0){
    const t=z/goal.length,k=1/(1+q*t),p=zoom*k
    return [480+p*x,bottom-(bottom-far)*(1+q)*t*k-p*y,p]
  }
  function clipPoint(x,z,y=0){
    const p=project(x,z,y)
    return [p[0],p[1]]
  }
  function grad(x,y,u,v,...colors){
    const g=c.createLinearGradient(x,y,u,v)
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
    return g
  }
  const vertical=(a,b,...colors)=>grad(0,a,0,b,...colors)
  function rect(z,x,y,w,h){c.fillStyle=z;c.fillRect(x,y,w,h)}
  function paint(f,e,t){
    if(f){c.fillStyle=f;c.fill()}
    if(e){c.lineWidth=t||1;c.strokeStyle=e;c.stroke()}
  }
  function traceLine(p){
    c.beginPath();c.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
  }
  function poly(z,...p){traceLine(p);c.closePath();paint(z)}
  function line(z,t,...p){traceLine(p);paint(null,z,t)}
  function oval(z,x,y,w,h=w,a=0,e=null,t=1){
    c.beginPath();c.ellipse(x,y,w,h,a,0,TAU);paint(z,e,t)
  }
  function box(z,x,y,w,h,r,e=null,t=1){
    c.beginPath();c.roundRect(x,y,w,h,r);paint(z,e,t)
  }
  function arc(z,t,x,y,r,a,b){
    c.beginPath();c.arc(x,y,r,a,b);paint(null,z,t)
  }
  function glow(col,x,y,w,opacity){
    const g=c.createRadialGradient(x,y,0,x,y,w)
    g.addColorStop(0,col);g.addColorStop(1,col+'00')
    c.save();c.globalAlpha*=opacity;rect(g,x-w,y-w,2*w,2*w);c.restore()
  }
  function star(z,x,y,w){
    poly(z,x,y-w,x+w*.26,y-w*.25,x+w,y,x+w*.24,y+w*.24,x,y+w,x-w*.25,y+w*.25,x-w,y,x-w*.24,y-w*.25)
  }
  function courtLine(z,w,...points){
    const a=[]
    for(let i=0;i<points.length;i+=2)a.push(...clipPoint(points[i],points[i+1]))
    line(z,w,...a)
  }
  function patch(z,x,a,w,b){
    poly(z,...clipPoint(x,a),...clipPoint(x+w,a),...clipPoint(x+w,b),...clipPoint(x,b))
  }
  function circle(x,z,rx,rz,fill,edge,w=2){
    const p=[]
    for(let i=0;i<48;i++){
      const a=i*TAU/48
      p.push(...clipPoint(x+rx*cos(a),z+rz*sin(a)))
    }
    traceLine(p);c.closePath();paint(fill,edge,w)
  }
  function skyline(){
    const r=random(717)
    const colors=city?['#151242','#7f388d','#eb6386']:sand?['#ca5367','#ffac4e','#ffe495']:
      snow?['#2a78bc','#92daf5','#ffedce']:['#afbfbb','#eee6cd','#f6e6c2']
    rect(vertical(0,far,...colors),0,0,960,540)
    const x=city?705:snow?213:ink?302:176,y=city?76:ink?52:65
    glow(ink?'#efb876':'#fff49c',x,y,170,.56)
    oval(ink?'#c84836':city?'#ffa381':'#fff6c6',x,y,city?50:ink?32:sand?46:35)
    if(city){
      for(let i=0;i<9;i++)rect('#a03480',x-50,y+i*5,100,1+i*.24)
      for(let i=0;i<153;i++)oval('#ffffff8b',r()*960,r()*96,.4+r()*.6)
      for(let j=0;j<2;j++)for(let i=-7;i<965;i+=25+j*9){
        const x=i+6*r(),y=21+j*37+r()*68,w=21+25*r(),col=r()<.46?'#fa71cd':'#74fafb'
        rect(j?'#151c46':'#3e2762',x,y,w,153)
        rect(col,x+1,y,w*.43,2)
        rect('#19163575',x+w*.78,y,w*.22,142)
        if(r()>.57){line('#272650',2,x+8,y,x+8,y-14);oval('#ffa7bc',x+8,y-14,2)}
        for(let v=y+6;v<165;v+=7)for(let k=x+3;k<x+w*.75;k+=6){
          if(r()<.5)rect(col+'c4',k,v,3.3,2)
        }
      }
      for(const x of [176,798]){
        poly('#141c45',x-22,172,x-1,8,x+2,8,x+21,172)
        for(let j=0;j<3;j++){
          oval('#26154e',x,45+j*9,19+j*4,7)
          oval('#50edff',x,43+j*9,18+j*4,2.4)
        }
        glow('#47e5ff',x,53,50,.53)
      }
    }else{
      for(let layer=0;layer<3;layer++){
        const tint=(snow?['#75a9c982','#4484b6','#30608b']:sand?['#d95b3a6e','#af483d','#83303b']:
          ['#67848680','#405f64ab','#1d4847b9'])[layer]
        for(let i=-88;i<1050;i+=67){
          const a=i+41*r(),b=11+layer*32+r()*60,w=67+r()*54
          if(snow){
            poly(tint,a-w,b+115,a-w*.28,b+18,a,b,a+w*.26,b+26,a+w,b+114)
            poly('#eaf8ff',a-w*.54,b+54,a-w*.28,b+18,a,b,a+w*.51,b+52,a+w*.23,b+41,
              a+w*.1,b+46,a,b+26,a-15,b+37,a-14,b+23)
            poly('#abcde5',a,b,a+w*.87,b+100,a+w*.3,b+51,a+w*.21,b+37)
            line('#fdfdff92',1,a,b+1,a-w*.62,b+72)
          }else if(sand){
            poly(tint,a-w,b+116,a-w*.54,b+44,a-w*.45,b+7,a+w*.32,b,a+w*.37,b+18,a+w*.55,b+58,a+w,b+109)
            poly('#ffb36577',a-w*.53,b+44,a-w*.43,b+7,a-w*.12,b+2,a-w*.32,b+69)
            for(let j=0;j<4;j++)line('#ffcf6769',1+r()*2,a-w*.45,b+13+j*9,a+w*.32,b+7+j*9)
          }else{
            const ridge=[]
            for(let j=-19;j<=19;j++)ridge.push(a+w*j/19,b+(j/19)**2*119+8*r())
            poly(tint,...ridge,a+w,b+148,a-w,b+148)
            for(let j=0;j<24;j++){
              const dx=(r()-.5)*w
              line('#f8efd236',1+r()*2,a+dx,b+12+32*abs(dx/w),a+dx-13,b+92+r()*28)
            }
          }
        }
        rect(vertical(54+layer*32,103+layer*32,'#fff5d800',sand?'#ffb95148':ink?'#faf1dade':'#e8faff8a'),0,54+layer*32,960,50)
      }
      for(let j=0;j<43;j++)oval(sand?'#ffd67b59':'#fffde55e',r()*960,21+r()*119,10+66*r(),1+r()*3)
      if(ink){
        for(let i=0;i<7;i++){
          const a=458+i*23,b=58-3*i
          line('#313532',2,a-7,b-5,a,b,a+6,b-7)
        }
        for(const x of [148,812]){
          const y=121
          for(let i=0;i<4;i++){
            const a=y-i*15,w=28-i*4
            rect('#253e36',x-w*.62,a,w*1.23,14);rect('#f4cf83',x-2,a+3,4,7)
            poly('#183738',x-w,a,x-w-5,a-7,x-w*.46,a-4,x,a-15,x+w*.48,a-4,x+w+6,a-7,x+w,a)
          }
          line('#273631',2,x,68,x,47)
        }
        for(let i=0;i<5900;i++)rect('#47321d18',r()*960,r()*140,1+r(),1)
      }
    }
  }
  function tree(x,y,z){
    c.save();c.translate(x,y);c.scale(z,z)
    poly('#4a3340',-3,0,1,-72,4,0)
    if(snow){
      for(let j=0;j<4;j++){
        const w=25-j*3,h=-11-j*13
        poly('#214463',-w,h,0,h-30,w,h,5,h-4,0,h+4)
        poly('#b2e6ef',-w,h-7,0,h-32,w,h-5,5,h-9,-7,h-5)
        poly('#f8fdff',-w,h-7,0,h-32,w*.7,h-11,2,h-17,-8,h-10,-6,h-13)
      }
    }else if(sand){
      for(let i=0;i<8;i++){
        c.save();c.translate(0,-63);c.rotate(PI*i/4)
        poly(i%2?'#253e42':'#38664a',0,0,24,-8,38,-2,41,7,28,1,28,5,6,3)
        line('#9db445',1.5,0,0,23,-4,31,0)
        c.restore()
      }
    }else{
      for(let j=0;j<5;j++){
        const u=sin(j*4.2)*22,v=-68+j*7
        line('#142f30',3,1,-33,u,v)
        for(let k=0;k<18;k++)oval(k%4?'#1b3e37':'#527562',u+sin(k*8)*13,v+cos(k*2.4)*5,6+sin(k)*4,3.2)
      }
    }
    c.restore()
  }
  function stands(){
    const r=random(821)
    const top=far-(tennis?44:66),bottom=far-12
    if(!city)for(const side of [0,1])for(let j=0;j<8;j++){
      const x=side?945-j*36:15+j*36
      tree(x,top+23+r()*20,.47+r()*.61)
    }
    if(city)for(const d of [-1,1]){
      poly('#8bffff28',480+d*401,47,480+d*309,42,480+120*d,171,480+210*d,176)
    }
    for(const side of [0,1]){
      const a=side?869:91
      line(navy,5,a,45,a,top)
      box(navy,a-39,36,78,27,6)
      for(let i=0;i<9;i++)for(let j=0;j<2;j++)oval('#fffada',a-32+8*i,43+j*12,3.2)
      glow('#ffffeb',a,49,54,city?.62:.34)
    }
    rect(city?'#171938':ink?'#204645':'#284762',0,top,960,far-top)
    rect('#aad4df',0,top,960,2)
    for(let row=0;row<(tennis?2:4);row++){
      const y=top+6+row*10
      for(let x=1;x<966;x+=8){
        const k=floor(r()*6),col=['#fbac64','#eb564f','#caf7e0','#345d91','#29c5c1','#c25474'][k]
        oval(navy,x,y+2,4.3,4.5)
        oval(col,x+r()*3,y+5,3.7,4)
        oval(r()<.5?'#f0ac72':'#ffdb9f',x+1,y,2.2,2.5)
      }
    }
    for(let i=0;i<9;i++){
      const x=i*110
      rect(i%2?city?'#48367c':'#18787b':city?'#34204a':'#184163',x,bottom-5,108,19)
      for(let j=0;j<4;j++)line('#dee7dd91',2,x+37+j*9,bottom+9,x+31+j*9,bottom+3,x+38+j*9,bottom-2)
    }
    rect(city?'#f47dca':'#fff2c1',0,far-4,960,3)
  }
  function turf(){
    const r=random(296)
    const palette=city?['#273b64','#161e3c']:ink?['#9eae86','#496e62']:
      sand?['#b7bd57','#518856']:['#74c787','#208363']
    rect(vertical(far-7,541,...palette),0,far-7,960,549-far)
    const len=goal.length
    if(tennis){
      const face=sand?['#e08c4d','#bd5637']:snow?['#438dcc','#215c98']:
        ink?['#709383','#24554f']:['#54308c','#28205a']
      patch(vertical(far,500,...face),-6.26,-.5,12.52,len+.48)
      patch('#f8f7ff12',-5.2,0,10.4,len)
      for(const d of [-1,1]){
        for(const w of [5,6.16])courtLine(pitchLine,3.4,w*d,0,w*d,len)
        courtLine(pitchLine,3,-5,11+d*6.5,5,11+d*6.5)
      }
      for(const z of [0,len])courtLine(pitchLine,3.4,-6.16,z,6.16,z)
      courtLine(pitchLine,3,0,4.5,0,17.5)
      for(const side of [-1,1]){
        const [x,y]=project(7.7*side,5)
        oval('#1b344559',x,y,32,9)
        box(city?'#f56bad':'#006b67',x-25,y-36,49,33,7,'#defff1',2)
        line('#f3eee2',3,x-12,y-19,x+12,y-19)
        for(let j=0;j<4;j++)oval('#ddf541',x-11+8*j,y-36,5)
      }
    }else{
      for(let i=-2;i<11;i++){
        patch(i%2?'#e3ffd40f':'#09333c12',-22,i*len/10,44,(i+1)*len/10)
      }
      if(soccer){
        courtLine(pitchLine,3.8,-11,len,11,len)
        courtLine(pitchLine,3,-7.1,len,-7.1,len-5,7.1,len-5,7.1,len)
        courtLine(pitchLine,3.4,-9.5,len,-9.5,5,9.5,5,9.5,len)
        const pts=[]
        for(let i=-24;i<=24;i++)pts.push(...clipPoint(i*.22,5-3.8*(1-(i/24)**2)))
        line(pitchLine,3,...pts)
        circle(0,len*.455,.15,.15,white,null)
      }else{
        for(const d of [-1,1]){
          const edge=[]
          for(let j=0;j<=43;j++){
            const z=len*(1.16-j*.032)
            edge.push(...clipPoint(d*(7.45+sin(j*.24)*.82),z))
          }
          const x=d===1?980:-25
          poly(city?'#184367':snow?'#4395b4':ink?'#446766':'#329d9f',...edge,x,548,x,137)
          line('#c4fbfc',5,...edge)
          for(let j=0;j<42;j++){
            const y=far+r()*279,a=d===1?960-115*r():100*r()
            line('#ffffff84',1+r(),a,y,a+14*r(),y-1)
          }
        }
        circle(goal.x,len,3.08,3.35,city?'#218687':'#85c757','#c2e78d',2.5)
        for(const pit of goal.sand){
          circle(pit.x,pit.z,pit.rx,pit.rz,'#f1ce8a','#835e47',4)
          circle(pit.x,pit.z,pit.rx*.84,pit.rz*.73,'#ffe7a6','#edca8b',2)
        }
        for(let j=-1;j<=1;j++)circle(0,j*.15,.99,.64,'#ffffff17',null)
      }
    }
    for(let j=0;j<4100;j++){
      const y=far+r()*(541-far),x=r()*960,u=(y-far)/351
      rect(j%2?'#fffcd516':'#13202c19',x,y,r()*(2+4*u),.5+r()*u*2)
    }
    if(!city){
      const shine=grad(50,176,682,540,'#fffbc322','#fffced00')
      poly(shine,5,far,237,far,761,540,428,540)
      poly(shine,266,far,325,far,915,540,736,540)
    }
  }
  function background(){
    if(!backdrop||backdrop.length!==goal.length){
      const surface=typeof OffscreenCanvas==='function'?new OffscreenCanvas(960,540):c.canvas.ownerDocument.createElement('canvas')
      surface.width=960;surface.height=540
      const out=c
      try{
        c=surface.getContext('2d');c.lineJoin='round';c.lineCap='round'
        skyline()
        if(!golf)stands()
        else{
          const r=random(233)
          rect(vertical(136,207,'#d3e9e000',city?'#625483':'#9cb986'),0,136,960,51)
          for(let i=0;i<22;i++){
            const x=r()*960
            if(!city)tree(x,150+r()*33,.45+r()*.64)
          }
          for(let i=0;i<38;i++){
            const x=i*27,y=167+r()*14
            oval(city?'#393665':'#417058',x,y,40,15)
            oval(city?'#595f9b':'#759657',x,y-4,30,10)
          }
        }
        turf()
        backdrop?.image.close?.()
        backdrop={length:goal.length,image:typeof surface.transferToImageBitmap==='function'?surface.transferToImageBitmap():surface}
      }finally{c=out}
    }
    c.drawImage(backdrop.image,0,0)
    if(!golf){
      for(let i=0;i<16;i++){
        const x=13+62*i,y=far-(tennis?41:59)+sin(i*2.2)*5
        const height=(s.last?.ok&&s.phase==='result'?29:14)+6*sin(s.time*5+i)
        line('#173250',2,x,y+18,x,y-height)
        poly(i%2?'#ffc756':'#ff6479',x,y-height,x+17+5*cos(s.time*4+i),y-height+6,x,y-height+13)
      }
    }
  }

  function net(){
    const z=11,a=project(-6.22,z),b=project(6.22,z),y=a[1]-.97*a[2]
    rect('#132c4357',a[0],y,b[0]-a[0],a[1]-y)
    for(let x=a[0];x<b[0];x+=8)line('#102442b8',1,x,y,x,a[1])
    for(let v=y;v<a[1];v+=7)line('#102442b8',1,a[0],v,b[0],v)
    for(const p of [a,b]){
      line(navy,10,p[0],a[1]+4,p[0],y-7)
      line('#67dbc2',2.5,p[0]-2,a[1],p[0]-2,y-7)
    }
    line(white,5,a[0],y-3,480,y+1,b[0],y-3)
    line(white,2.7,480,y,480,a[1])
  }
  function posts(){
    const [x,y,p]=project(-goalHalf,goal.length),w=p*goalHalf*2,h=p*bar
    const sway=s.phase==='result'&&s.last.ok?12*sin(s.age*14)*exp(-s.age*3):0
    poly('#1b34444b',x,y,x+19,y-17,x+w-19,y-17,x+w,y)
    poly('#d5ffff36',x,y,x,y-h,x+w,y-h,x+w,y)
    for(let i=0;i<=24;i++){
      const f=i/24,b=x+f*w,k=19+f*(w-38)+x
      line('#eaffffc5',1.25,b,y-h,k+sway*sin(f*PI),y-18,b,y)
    }
    for(let i=0;i<9;i++){
      const a=i/9,lineY=y-h+(h-18)*a
      line('#ffffffc0',1.15,x+19*a,lineY,480+sway,lineY+2,x+w-19*a,lineY)
    }
    line('#092c4999',10,x,y,x,y-h,x+w,y-h,x+w,y)
    line('#ffffff',6,x,y,x,y-h,x+w,y-h,x+w,y)
    for(const side of [1,-1]){
      const x=480+side*goalHalf*p
      line('#b8e1ec',4,x,y,x-side*19,y-16)
      line(white,4,x,y-h,x-side*19,y-16)
    }
    const a=project(goal.aim,goal.length,1.38)
    const pulsate=4*sin(s.time*4)
    glow('#40ffd8',a[0],a[1],49,.54)
    arc('#18455f',7,a[0],a[1],26+pulsate,0,TAU)
    arc(mint,4.8,a[0],a[1],26+pulsate,0,TAU)
    star(white,a[0],a[1],10)
  }
  function flag(){
    const [x,y]=project(goal.x,goal.length),t=sin(s.time*4)
    circle(goal.x,goal.length,cupRadius,cupRadius,'#182430',white,3)
    circle(goal.x,goal.length,cupRadius*1.47,cupRadius*1.47,null,'#fafaca',2)
    line('#15203e',6,x,y,x,y-76)
    line('#ffffff',3,x-1,y,x-1,y-76)
    for(let j=0;j<3;j++)line(red,3.1,x-1,y-6-j*23,x-1,y-16-j*23)
    poly('#ee2747',x,y-75,x+19,y-72+t*4,x+53,y-64+t*4,x+20,y-53+t*2,x,y-48)
    star('#fff7d1',x+15,y-63+t*2,7)
    oval('#fcdb4e',x,y-78,4)
  }
  function racket(hx,hy,angle){
    c.save();c.translate(hx,hy);c.rotate(angle)
    line('#1b2647',6,0,0,0,-16)
    line('#ebfcf1',2.6,0,-11,-8,-23)
    line('#ebfcf1',2.6,0,-11,8,-23)
    oval('#e2fff039',0,-33,12,17,0,navy,5)
    for(let i=-2;i<=2;i++){
      const h=15-i*i,w=10-i*i*.96
      line('#f0ffffbd',1,i*4,-33-h,i*4,-33+h)
      line('#f0ffffbd',1,-w,-33+i*5,w,-33+i*5)
    }
    oval(null,0,-33,12,17,0,'#f1ff8a',2.7)
    c.restore()
  }
  function athlete(x,z,role,n=0){
    const [u,v,p]=project(x,z),self=role==='you',wall=role==='wall',keeper=role==='keeper'
    const skin=n%2?'#bb7156':'#f1a36f',hair=n%2?'#231c37':'#392137'
    const top=self?'#ffc13c':keeper?'#32f3ab':'#fe5967'
    const low=self?'#f27024':keeper?'#099479':'#aa2553'
    const scale=p*(self?1.85:keeper?1.95:1.82)/104
    const run=self&&tennis?s.velocity/speed:0
    const win=s.phase==='result'&&s.last.ok,cheer=self&&win
    const air=wall&&s.phase==='flight'?max(0,1-abs(s.age/s.launch.duration-.46)*5):0
    const dive=keeper&&s.phase==='flight'?clamp((s.age-.34)*2,0,1):0
    const effort=!self?0:s.phase==='charge'?s.power:s.phase==='swing'?s.power*(1-min(1,s.age/.18)):0
    const swing=self&&s.phase==='flight'?min(1,s.age/.097)*max(0,1-max(0,s.age-.097)/.39):0
    const strike=self&&soccer?(s.phase==='swing'?(s.age/.18)**2:s.phase==='flight'?max(0,1-s.age/.11):0):0
    const hit=self&&tennis&&s.phase==='return'?max(0,1-s.age/.48):0
    const serve=!self&&tennis&&s.phase==='serve'?sin(PI*s.age/.54):0
    const take=tennis&&!self&&s.phase==='return'?min(1,s.age*1.7)*sign(s.reply):0
    const rhythm=sin(s.time*17)*run+sin(s.time*17)*take
    const hand=tennis&&self?goal.side:1
    c.save();c.translate(u,v);c.scale(scale,scale)
    oval('#0f243a45',14,2,39,8,.09)
    oval('#1524344f',1,0,22,5)
    c.translate(0,-air*17)
    if(tennis&&self)c.scale(hand,1)
    if(keeper)c.rotate(.82*dive*sign(s.aim||1))
    const lean=keeper?0:self&&golf?9:self&&soccer?4+effort*5:6*run*hand+take*7
    const bob=sin(s.time*3+n)*.9+abs(rhythm)*3
    const hip=[0,-45+bob+(golf?3:0)+effort*3]
    const neck=[lean,hip[1]-30+(golf?6:0)-air*3]
    function limb(a,b,w,color){
      line('#16223c',w+2.4,...a,...b)
      line(color,w,...a,...b)
    }
    for(const d of [-1,1]){
      const moving=self&&soccer&&d===1
      const leg=hip[0]+8*d,step=rhythm*d
      const ankle=moving?[15-31*effort+23*swing+12*strike,-5-17*effort-32*swing-6*strike]:
        [d*(14+4*abs(step)+keeper*3)+step*8,-5-10*max(0,step)]
      const knee=moving?[12-12*effort+10*swing,-23-13*swing]:
        [d*13+step*7+(golf?5:0),-23+bob-step*4]
      const cuff=[mix(leg,knee[0],.57),mix(hip[1],knee[1],.57)]
      limb([leg,hip[1]],knee,10,skin)
      limb(knee,ankle,8,white)
      limb([leg,hip[1]],cuff,13,self?'#14447b':'#28315b')
      line(self?'#146782':low,2.2,knee[0]-4,knee[1]+4,knee[0]+4,knee[1]+4)
      const a=ankle[0],b=ankle[1]
      oval('#142338',a+2,b+2,9,4.7,moving?-.44*swing:0)
      line(self?'#83ffdc':'#ffda71',2,a-4,b+4,a+9,b+3)
    }
    const [nx,ny]=neck
    const palms=[]
    for(const d of [-1,1]){
      const shoulder=[nx+13*d,ny+6]
      let elbow=[nx+21*d,ny+21],palm=[nx+24*d,ny+34]
      if(cheer){
        elbow=[nx+d*22,ny-7];palm=[nx+d*25,ny-22+6*sin(s.time*11)]
      }else if(keeper){
        elbow=[nx+27*d,ny+12-17*dive];palm=[nx+39*d,ny+7-22*dive]
      }else if(wall){
        elbow=[nx+17*d,ny+19];palm=[nx+3*d,ny+26]
      }else if(golf){
        elbow=[nx+8*d+6,ny+19]
        palm=[nx+11+7*effort-6*swing+d*2,ny+30-10*effort-18*swing]
      }else if(tennis){
        elbow=[nx+d*23+5*rhythm,ny+14-7*hit-16*serve]
        palm=[nx+d*(27+5*hit),ny+26-22*hit-30*serve-7*rhythm*d]
      }else{
        elbow=[nx+d*(22+6*effort),ny+14-9*swing];palm=[nx+d*(31+9*swing),ny+25-24*swing-8*effort]
      }
      palms.push(palm)
      limb(shoulder,elbow,9,top)
      limb(elbow,palm,7,skin)
      oval(keeper?white:skin,...palm,keeper?6.7:4.4,keeper?7:5,0,navy,1.1)
    }
    const hx=hip[0],hy=hip[1]
    box('#173559',hx-14,hy-4,28,12,4,navy,2)
    c.beginPath()
    c.moveTo(nx-15,ny+4);c.quadraticCurveTo(nx,ny-4,nx+15,ny+4)
    c.lineTo(hx+12,hy+1);c.lineTo(hx-12,hy+1);c.closePath()
    paint(vertical(ny,hy,top,low),navy,2)
    line(white,2.3,nx-12,ny+4,nx-5,ny+3)
    line(white,2.3,nx+5,ny+3,nx+12,ny+4)
    line('#ffffff9c',2,hx-11,hy-3,hx+10,hy-3)
    if(self){
      poly('#173758',nx-8,ny+10,nx+8,ny+10,nx,ny+25)
      star('#fcffde',nx,ny+15,5.5)
    }else line('#ffe9da',4.4,nx-11,ny+11,nx+11,ny+11)
    box(skin,nx-5,ny-7,10,11,4)
    const yy=ny-11
    oval(skin,nx,yy,10.3,12,0,navy,1.8)
    oval(skin,nx-10.4,yy+1,2.3,3)
    oval(skin,nx+10.4,yy+1,2.3,3)
    if(self){
      oval(hair,nx,yy-3,11.4,10.5)
      poly(hair,nx-9,yy,nx-11,yy-16,nx-5,yy-12,nx+4,yy-17,nx+11,yy-8,nx+7,yy+5)
      line('#6b4150',2,nx-7,yy-8,nx+1,yy-10)
      if(golf||tennis){
        oval('#1b5d86',nx,yy-9,12,7)
        box('#f4e9c4',nx-12,yy-7,29,4,2)
      }else line('#f36237',3.5,nx-10,yy-3,nx+10,yy-3)
    }else{
      oval(hair,nx,yy-8,10.6,6.2)
      line('#f2d9aa',2.6,nx-10,yy-5,nx+10,yy-5)
      oval(navy,nx-4,yy+1,1.4,2);oval(navy,nx+4,yy+1,1.4,2)
    }
    const [a,b]=palms[1]
    if(tennis)racket(a,b,self?1.53+effort*.38-hit*1.43:1.65-serve*1.73)
    if(golf){
      const dx=31+21*effort-57*swing,dy=32-48*effort-62*swing
      line(navy,3.4,a,b,a+dx,b+dy)
      line('#ecf7f2',1.8,a+1,b,a+dx+1,b+dy)
      line('#103249',7,a+dx-4,b+dy,a+dx+4,b+dy-1)
    }
    c.restore()
  }

  function arrow(x,y,d){
    const dx=sin(5*s.time)*4
    c.save();c.translate(x+dx*d,y);c.scale(d,1)
    for(const [col,w] of [[navy,12],[yellow,7]]){
      line(col,w,-18,0,15,0)
      line(col,w,4,-12,17,0,4,12)
    }
    c.restore()
  }
  function dotted(p,col,r=3.6){
    const [x,y]=project(p.x,p.z,p.y)
    oval(col,x,y,r,r,0,'#103035c9',1.7)
  }
  function guide(){
    const k=.5+.5*sin(5*s.time)
    if(tennis){
      if(s.phase!=='result'){
        circle(goal.aimReturn,20.35,1.04,1.42,'#1a5140',mint,4)
        star(yellow,...clipPoint(goal.aimReturn,20.35),14)
      }
      if(s.phase==='result'||s.phase==='return')return
      const hot=contact()&&abs(s.player-s.ball.x)<=receiveRadius
      const col=hot?mint:yellow
      const b=incoming(goal.bounce)
      circle(b.x,b.z,.56,.83,'#f5e67d3a',white,2)
      if(!s.bounced)for(let j=1;j<27;j++){
        const t=j*goal.duration/27
        if(s.phase==='receive'&&t<s.age)continue
        const p=incoming(t)
        dotted({...p,y:0},'#fffeb6',2.6)
      }
      circle(goal.receive,0,receiveRadius,1.13,hot?'#42ffb8ab':'#ffdd4a42',navy,8)
      circle(goal.receive,0,receiveRadius,1.13,null,col,5)
      circle(goal.receive,0,.35+.55*k,.33+.6*k,null,col,2.8)
      if(!aligned())arrow(...clipPoint(goal.receive,0,.6),sign(goal.receive-s.player))
      else if(hot)star(white,...clipPoint(goal.receive,0,.21),16)
      return
    }
    if(s.phase!=='aim'&&s.phase!=='charge')return
    const dir=sign(goal.aim-s.aim),match=aligned()
    const a=shot(s.phase==='aim'?goal.power:s.power,s.aim)
    const col=match?mint:'#fff1af'
    let end=flight(a.duration,a),blocked=false
    if(soccer){
      const block=flight(goal.wallZ/a.vz,a)
      if(abs(block.x-goal.wall)<=wallHalf+ballR&&block.y<=2.34+ballR){
        end=block;blocked=true
      }else if(end.y<ballR)end=flight(2*a.vy/g,a)
    }
    for(let j=1;j<28;j++){
      const p=flight(a.duration*j/28,a)
      if(p.z>end.z||p.z>goal.length+2.5||abs(p.x)>7.25)break
      if(golf&&sandAt(p)){blocked=true;end=p;break}
      dotted(p,col,3.6)
    }
    if(end.z<=goal.length+2.5&&abs(end.x)<=7.25){
      const [x,y]=project(end.x,end.z,end.y)
      if(blocked){
        for(const d of [-1,1]){
          line(navy,10,x-9,y-9*d,x+9,y+9*d)
          line(red,6,x-9,y-9*d,x+9,y+9*d)
        }
      }else{
        arc(navy,9,x,y,10,0,TAU);arc(col,5,x,y,10,0,TAU)
        oval(col,x,y,3)
      }
    }
    if(!match)arrow(...clipPoint((soccer?goal.from:0)+dir*1.75,3.8,.42),dir)
  }
  function drawBall(){
    const b=s.ball,[x,y,p]=project(b.x,b.z,b.y)
    const ground=project(b.x,b.z)[1]
    const radius=(tennis?10:soccer?14:10)*(.42+.58*p/zoom)
    if(s.phase==='result'&&s.last.reason==='cup')return
    oval('#0e214b78',x+2,ground,radius*1.15,4.4)
    c.save()
    for(let i=1;i<s.trail.length;i++){
      const a=s.trail[i-1],b=s.trail[i]
      c.globalAlpha=i/s.trail.length*.72
      line(tennis?'#fff760':white,radius*.85*i/s.trail.length+1,
        ...clipPoint(a.x,a.z,a.y),...clipPoint(b.x,b.z,b.y))
    }
    c.restore()
    if(contact()||s.phase==='flight'||s.phase==='return')glow(yellow,x,y,36,.47)
    c.save()
    c.translate(x,y);c.rotate(b.z*.85)
    const r=radius
    oval(tennis?'#e8ff2b':white,0,0,r,r,0,'#102038',2.6)
    if(soccer){
      for(let i=0;i<5;i++){
        c.rotate(TAU/5)
        line(navy,1.3,0,-r*.24,0,-r*.97)
        poly(navy,-r*.26,-r*.97,0,-r*.69,r*.26,-r*.97)
      }
      poly(navy,0,-r*.45,r*.42,-r*.1,r*.25,r*.38,-r*.25,r*.38,-r*.42,-r*.1)
    }else if(tennis){
      for(const d of [-1,1])arc('#fffdec',2,d*r*1.44,0,r,d>0?PI-.95:-.95,d>0?PI+.95:.95)
    }else{
      arc('#b9dbdc',3,0,0,r-2,.18,2.46)
      for(let i=-1;i<=1;i++)oval('#a6bdca',i*4,2,1)
    }
    c.restore()
  }


  // 绿段的外沿对应真实的力度或接球窗口，窄窗口单独放大，指针分段映射。
  function gauge(){
    const t=tennis?1:goal.power,h=tennis?contactWidth/goal.duration:goal.margin
    const top=tennis?1+h*1.32:1,span=max(.165,2*h/top)
    const start=clamp(t/top-span*.5,.08,.945-span),stop=start+span
    const raw=tennis?s.progress:s.power
    const fraction=clamp(raw<t-h?start*raw/(t-h):
      raw>t+h?stop+(1-stop)*(raw-t-h)/(top-t-h):start+span*.5*(1+(raw-t)/h),0,1)
    const hot=tennis?contact()&&abs(s.player-s.ball.x)<=receiveRadius:s.phase==='charge'&&aligned()&&abs(raw-t)<=h
    const message=s.phase==='result'?(s.last.ok?tennis?'好球！':soccer?'进球！':'进洞！':'失误'):
      tennis?s.phase==='return'?'反打':!aligned()?'跑到圈内':
        (goal.open===-goal.side?(hot?'击球！':'等绿击球'):sideText(goal.open)+(hot?' + 击球':'键反打')):
      s.phase==='flight'||s.phase==='swing'?(soccer?'射门':'推杆'):!aligned()?'左右瞄准':hot?'松开！':
        s.phase==='charge'?'等绿松开':'按住蓄力'
    box('#0f2039eb',83,463,794,57,27,'#ffffff54',2)
    for(let j=0;j<lives;j++){
      const x=165+(j-(lives-1)*.5)*32,y=491
      const col=j<s.hp?red:'#536379'
      oval(col,x-5.4,y-3.6,7);oval(col,x+5.4,y-3.6,7)
      poly(col,x-12,y,x,y+12,x+12,y)
      if(j<s.hp)oval('#ffcfb4',x-6,y-6,2)
    }
    const x=254,w=440,y=480
    box(grad(x,y,x+w,y,'#fff1ac','#ffc247','#ff6d46'),x,y,w,22,9)
    box('#164759',x+start*w-4,y-3,w*span+8,28,5)
    box(hot?'#91ffbf':mint,x+start*w,y-3,w*span,28,5)
    for(let j=1;j<20;j++)rect('#0e243c5c',x+j*w/20,y,1.8,6)
    const n=x+fraction*w
    box(white,n-5,y-9,10,40,4,navy,3)
    poly(white,n-10,y-12,n+10,y-12,n,y-1)
    const color=s.phase==='result'?s.last.ok?mint:red:hot?mint:yellow
    c.font='bold 30px "Microsoft YaHei",sans-serif'
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=color
    c.fillText(message,781,492,146)
  }
  function cheer(){
    const [x,y]=project(s.ball.x,s.ball.z,max(0,s.ball.y))
    const t=s.age,r=random(22+s.attempt)
    c.save();c.globalAlpha=clamp(1.35-t*1.6,0,1)
    if(s.last.ok){
      for(let j=0;j<76;j++){
        const side=j%2?1:-1
        const u=480+side*(501-r()*t*565),v=368-(480+670*r())*t+725*t*t
        const col=[yellow,white,'#fc6096',mint][j%4]
        if(j%4)line(col,5,u,v,u+7*sin(j+t*6),v+10*cos(j+t*7))
        else star(col,u,v,9)
      }
      for(let i=0;i<11;i++){
        const a=i*TAU/11,l=22+t*(65+89*r())
        star(i%2?yellow:white,x+cos(a)*l,y+sin(a)*l,6+6*r())
      }
    }else{
      for(const d of [-1,1]){
        line(navy,13,x-15,y-15*d,x+15,y+15*d)
        line(red,8,x-15,y-15*d,x+15,y+15*d)
      }
    }
    c.restore()
  }
  function draw(ctx){
    c=ctx;c.save()
    try{
      c.beginPath();c.rect(0,0,960,540);c.clip()
      c.globalAlpha=1;c.lineCap='round';c.lineJoin='round'
      background()
      if(soccer){
        posts();athlete(s.rival,goal.length-.22,'keeper')
        for(let i=-1;i<=1;i++)athlete(goal.wall+i*wallHalf*.68,goal.wallZ,'wall',i+1)
      }else if(tennis){
        athlete(s.rival,21.4,'rival',1);net()
      }else flag()
      guide()
      athlete(soccer?goal.from-.56:golf?-1.02:s.player-goal.side*.72,-.25,'you')
      drawBall()
      if(s.phase==='result')cheer()
      gauge()
    }finally{ctx.restore();c=null}
  }
  return {step,draw,snapshot,reset}
},
circuit:function createScene(config){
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
}}
const rescueClips=[{"clip":{"id":"clip-83","author":"pack","caption":"猫都挨着垫子角了，还不算？","challenge":"往左挪一格再确认。接着往左、往下，把茶壶摆到茶桌旁。","prompt":"先往左一格，确认把猫摆到垫子上方。","main":"往左挪","other":"往右挪","result":"猫靠上了软垫，茶壶也摆好了。剩一颗心，三分。","alternative":"往右离垫子更远，最后一颗心没了。","tag":"斜角不算","name":"摆件归位","button":"确认","engine":"collect","pattern":"sweep","config":{"engine":"collect","pattern":"sweep","world":"ink","feel":"flow","difficulty":"normal","seed":209,"target":5},"sourceKeys":["collect.sweep","ink.base","flow.standard"],"video":"./reels/clip-83.mp4","poster":"./reels/clip-83.jpg","firstTick":26,"lastTick":494,"frames":235,"duration":7.833333333333333,"hero":{"tick":324,"frame":149,"seconds":4.966666666666667,"seek":4.983333333333333,"image":"./stills/clip-83.png"},"handoff":{"tick":202,"frame":88,"seconds":2.933333333333333,"seek":2.95,"image":"./stills/clip-83-play.png","prompt":"先往左一格，确认把猫摆到垫子上方。"},"topic":"斜角不算","recipe":{"version":1,"ids":["console-animal-crossing-new-horizons","E5","G7"],"options":{"difficulty":"normal","seed":209,"target":5,"picks":["collect.sweep","ink.base","flow.standard"]}},"note":"造场出品 · 编辑部脚本操作。玩法按造场配方生成。"},"author":"摆件打包站","timeline":{"firstTick":26,"lastTick":494,"frames":235,"stride":2,"ids":["console-animal-crossing-new-horizons","E5","G7"],"sig":"collect/ink/flow/sweep/normal/209/5","runs":[[0,26],[8,3],[0,37],[16,3],[0,43],[4,3],[0,37],[16,3],[0,95],[1,3],[0,43],[16,3],[0,53],[1,3],[0,31],[8,3],[0,31],[16,3],[0,71]]},"otherRuns":[[0,48],[2,3],[0,43],[16,1]]},{"clip":{"id":"clip-84","author":"court","caption":"都瞄准了，多蓄半秒能差多远？","challenge":"方向已经对了。按住蓄力，第一次到绿区就松开。","prompt":"不用转向，按住蓄力，进绿区就松手。","main":"绿区松手","other":"再蓄半秒","result":"球滚进了洞，三颗心都在。","alternative":"只多蓄了半秒，球滚过洞口，掉了一颗心。","tag":"手下留力","name":"果岭推杆","button":"蓄力","engine":"sport","pattern":"pulse","config":{"engine":"sport","pattern":"pulse","world":"alpine","feel":"flow","difficulty":"normal","seed":84,"target":5},"sourceKeys":["sport.pulse","alpine.base","flow.standard"],"video":"./reels/clip-84.mp4","poster":"./reels/clip-84.jpg","firstTick":18,"lastTick":400,"frames":192,"duration":6.4,"hero":{"tick":356,"frame":169,"seconds":5.633333333333334,"seek":5.65,"image":"./stills/clip-84.png"},"handoff":{"tick":122,"frame":52,"seconds":1.7333333333333334,"seek":1.75,"image":"./stills/clip-84-play.png","prompt":"不用转向，按住蓄力，进绿区就松手。"},"topic":"手下留力","recipe":{"version":1,"ids":["steam-2730810","steam-892970","G7"],"options":{"difficulty":"normal","seed":84,"target":5,"picks":["sport.pulse","alpine.base","flow.standard"]}},"note":"造场出品 · 编辑部脚本操作。玩法按造场配方生成。"},"author":"场边捡球处","timeline":{"firstTick":18,"lastTick":400,"frames":192,"stride":2,"ids":["steam-2730810","steam-892970","G7"],"sig":"sport/alpine/flow/pulse/normal/84/5","runs":[[0,26],[2,40],[0,112],[16,64],[0,158]]},"otherRuns":[[0,56],[16,94],[0,128]]},{"clip":{"id":"clip-85","author":"move","caption":"这列再挪一下，刚亮的星还在吗？","challenge":"先往右选隔壁那列，再按移列。试试一次多点亮两颗金星。","prompt":"先按右，再按移列。","main":"右边那列","other":"还移这列","result":"原来的星还亮着，旁边又亮了两颗。","alternative":"这一列又挪了一格，唯一亮着的星灭了。","tag":"隔壁来电","name":"星月移列","button":"移列","engine":"circuit","pattern":"pulse","config":{"engine":"circuit","pattern":"pulse","world":"neon","feel":"flow","difficulty":"normal","seed":93,"target":5},"sourceKeys":["circuit.pulse","neon.base","flow.standard"],"video":"./reels/clip-85.mp4","poster":"./reels/clip-85.jpg","firstTick":18,"lastTick":484,"frames":234,"duration":7.8,"hero":{"tick":428,"frame":205,"seconds":6.833333333333333,"seek":6.85,"image":"./stills/clip-85.png"},"handoff":{"tick":286,"frame":134,"seconds":4.466666666666667,"seek":4.483333333333333,"image":"./stills/clip-85-play.png","prompt":"先按右，再按移列。"},"topic":"隔壁来电","recipe":{"version":1,"ids":["east-brown-dust-2","steam-1139900","G7"],"options":{"difficulty":"normal","seed":93,"target":5,"picks":["circuit.pulse","neon.base","flow.standard"]}},"note":"造场出品 · 编辑部脚本操作。玩法按造场配方生成。"},"author":"就差这格","timeline":{"firstTick":18,"lastTick":484,"frames":234,"stride":2,"ids":["east-brown-dust-2","steam-1139900","G7"],"sig":"circuit/neon/flow/pulse/normal/93/5","runs":[[0,30],[16,3],[0,53],[16,3],[0,48],[2,3],[0,31],[2,3],[0,30],[16,3],[0,127],[2,3],[0,53],[16,3],[0,91]]},"otherRuns":[[0,104],[16,3],[0,91]]}]
