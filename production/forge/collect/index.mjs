// 檐下小集。摆件、托盘和输入均属于单个实例，无需外部素材。
export function createScene(config) {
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
}
