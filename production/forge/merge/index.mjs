// 云朵果铺 · positions are row-major. 0 empty, 1–5 fruit, 6–10 ripe, 11 crown.
export function createScene(config){
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  if(engine!=='merge'||!['ink','alpine','dusk','neon'].includes(world)||
    !['flow','weight','snap'].includes(feel)||!['sweep','switch','pulse'].includes(pattern)||
    !['easy','normal','hard'].includes(difficulty)||![3,5,7].includes(target)||
    !Number.isInteger(seed)||seed<1||seed>9999)throw new TypeError('果铺配置有误')
  const {PI,sin,cos,floor,ceil,abs,max,min,hypot}=Math,tau=PI*2
  const swap=pattern==='sweep',grow=pattern==='switch',link=pattern==='pulse'
  const snow=world==='alpine',sand=world==='dusk',city=world==='neon'
  const [delay,rate,frames]={snap:[11,4,6],flow:[18,7,10],weight:[25,11,14]}[feel]
  const [extra,help,colors]={easy:[6,115,4],normal:[3,172,grow?4:5],hard:[1,228,5]}[difficulty]
  const limit=target*(grow?2:1)+extra
  const names=['','桃子','柠檬','青梨','蓝莓','葡萄']
  const clamp=(x,a,b)=>max(a,min(b,x))
  const row=i=>floor(i/6),col=i=>i%6,type=v=>v>5?v-5:v
  const ids=Array.from({length:30},(_,i)=>i)
  const neighbors=ids.map(i=>[i-6,i+1,i+6,i-1].map((j,d)=>
    j<0||j>=30||d===1&&col(i)===5||d===3&&!col(i)?-1:j))
  const near=neighbors.map(a=>a.filter(i=>i>=0))
  function random(salt){
    let n=Math.imul(seed^salt,0x9e3779b1)>>>0
    return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
  }
  let s,rng
  const sample=a=>a[floor(rng()*a.length)]
  const fruit=()=>1+floor(rng()*colors)
  function exchange(a,i,j){const t=a[i];a[i]=a[j];a[j]=t}
  function run(a,i){
    const v=a[i]
    for(let d=0;d<2;d++){
      const l=neighbors[i][d],r=neighbors[i][d+2]
      if(l>=0&&a[l]===v&&(a[r]===v||a[neighbors[l][d]]===v))return true
      if(r>=0&&a[r]===v&&a[neighbors[r][d+2]]===v)return true
    }
    return false
  }
  // Enumerate productive choices from the public board. The hint waits until
  // the cursor is idle. Potential swaps are undone before returning.
  function plans(a){
    const list=[]
    for(const i of ids){
      const v=a[i]
      if(!v||v===11)continue
      for(const j of near[i]){
        if(swap){
          if(j<i||v===a[j])continue
          exchange(a,i,j)
          if(run(a,j))list.push([v,i,j])
          if(run(a,i))list.push([a[i],i,j])
          exchange(a,i,j)
        }else if(a[j]===v){
          if(link){
            for(const k of near[j])if(k!==i&&a[k]===v)list.push([v,i,j,k])
          }else if(v>5)list.unshift([11,i,j])
          else if(near[j].some(k=>a[k]===v+5))list.push([11,i,j])
        }
      }
    }
    return list
  }
  // Ten connected patches, reflected and interlocked in pairs. Steering
  // toward the ripe end makes the next merge possible without a redeal.
  function orchard(){
    const a=Array(30).fill(0),sets=[]
    const mirrorX=rng()<.5,mirrorY=rng()<.5
    const at=(x,y)=>(mirrorY?4-y:y)*6+(mirrorX?5-x:x)
    for(const x of [0,3]){
      for(const y of [0,2]){
        const top=[0,1,2].map(dx=>at(x+dx,y)),low=[0,1,2].map(dx=>at(x+dx,y+1))
        if(rng()<.5){top.reverse();low.reverse()}
        if(rng()<.72)sets.push([low[0],top[0],top[1]],[top[2],low[2],low[1]])
        else sets.push(top,low)
      }
      sets.push([0,1,2].map(dx=>at(x+dx,4)))
    }
    for(const set of sets){
      const adjacent=new Set(set.flatMap(i=>near[i].map(j=>type(a[j]))))
      const choices=[1,2,3,4,5].slice(0,colors).filter(v=>!adjacent.has(v))
      const v=choices.length?sample(choices):fruit()
      for(const i of set)a[i]=v
      a[rng()<.5?set[0]:set[2]]+=5
    }
    return a
  }
  function deal(wanted){
    const old=s.board
    if(grow&&!old.length){
      s.board=orchard()
      return plans(s.board)
    }
    for(let attempt=0;attempt<36;attempt++){
      const a=[]
      for(const i of ids){
        let v=fruit()
        if(swap){
          // Seed a guaranteed switch in the first two rows on the final try.
          if(attempt===35){
            const main=wanted||1
            if(i===0||i===2||i===7)v=main
            if(i===1)v=main%colors+1
          }
          while(col(i)>1&&v===a[i-1]&&v===a[i-2]||i>=12&&v===a[i-6]&&v===a[i-12])
            v=v%colors+1
        }else if(link){
          if(attempt===35&&i<3)v=wanted||1
        }else if(old[i]===11)v=11
        else if(rng()<.23&&!near[i].some(k=>a[k]===v+5))v+=5
        a.push(v)
      }
      if(grow&&attempt===35){
        // At most seven crowns can be fixed on this thirty-cell board.
        const i=ids.find(i=>a[i]!==11&&near[i].some(k=>a[k]!==11))
        a[i]=a[near[i].find(k=>a[k]!==11)]=5+fruit()
      }
      const options=plans(a)
      if(options.some(q=>!wanted||q[0]===wanted)){
        s.board=a
        return options
      }
    }
    throw Error('未找到可用果盘')
  }
  function assign(options,keep){
    const available=[...new Set(options.map(q=>q[0]))]
    const other=available.filter(v=>v!==s.wanted)
    if(!keep)s.wanted=grow?11:sample(other.length?other:available)
    const valid=options.filter(q=>q[0]===s.wanted)
    s.possible=valid.length
    s.guide=(grow?valid[0]:sample(valid)).slice(1)
  }
  function reset(){
    rng=random(swap?4801:grow?15609:9263)
    s={board:[],status:'playing',score:0,moves:0,tick:0,time:0,wanted:0,chain:0,best:0,
      chosen:[],cursor:0,dir:-1,age:0,held:false,queue:-1,event:'ready',eventAt:-999,
      guided:false,previousWant:0,lastInput:0,animation:[],duration:0,start:-999,cleared:0,refills:0,earned:0,
      waves:[],serial:0,previous:0,moveAt:-999,lastPick:[],dest:-1}
    assign(deal(0),false)
    s.cursor=s.previous=s.guide[0]
  }
  reset()
  function note(event){s.event=event;s.eventAt=s.tick}
  function frame(kind,ticks,data={}){
    s.animation.push({kind,at:s.duration,ticks,board:s.board.slice(),...data})
    s.duration+=ticks
  }
  function begin(){
    s.guided=false;s.previousWant=s.wanted
    s.animation=[];s.start=s.tick;s.duration=0
    s.lastPick=s.chosen.slice()
  }
  function reject(reason){
    s.guided=false;s.chosen=[]
    note(reason)
  }
  function fall(remove){
    const a=s.board,drop=Array(30).fill(0)
    for(let x=0;x<6;x++){
      let dest=24+x
      for(let i=24+x;i>=0;i-=6)if(!remove.has(i)){
        drop[dest]=(dest-i)/6;a[dest]=a[i];dest-=6
      }
      const n=row(dest)+1
      while(dest>=0){
        a[dest]=fruit();drop[dest]=n;dest-=6
      }
    }
    frame('fall',frames+4,{drop})
  }
  function settle(){
    const [i,j]=s.chosen,a=s.board
    begin()
    s.dest=grow?j:s.cursor
    s.chain=0;s.earned=0;s.waves=[]
    if(grow){
      frame('grow',frames+2,{i,j})
      const v=a[j]
      a[i]=0
      a[j]=v>5?11:v+5
      s.earned=Number(a[j]===11)
      frame('bloom',frames+2,{i:j})
      s.chain=s.earned
    }else{
      if(swap){
        frame('swap',frames,{i,j})
        exchange(a,i,j)
      }
      let removed=swap?ids.filter(k=>run(a,k)):s.chosen.slice()
      let hit=false
      while(removed.length){
        if(removed.some(k=>a[k]===s.wanted))hit=true
        s.chain++
        s.cleared+=removed.length
        s.waves.push(removed.map(k=>({index:k,fruit:a[k]})))
        frame('pop',frames+2,{removed})
        fall(new Set(removed))
        if(link||s.chain>=12)break
        removed=ids.filter(k=>run(a,k))
      }
      if(hit)s.earned=1+Number(swap?s.chain>1:s.chosen.length>=5)
    }
    s.chosen=[]
    s.serial++;s.moves++;s.best=max(s.best,s.chain)
    s.earned=min(target-s.score,s.earned);s.score+=s.earned
    note(s.earned?'harvest':grow?'grown':'other')
    if(s.score===target)s.status='won'
    else if(s.moves>=limit)s.status='lost'
    if(s.status!=='playing'){
      s.possible=0;s.guide=[];s.duration=0;s.animation=[]
      return
    }
    // An unfinished request survives a miss. Re-deal only when it cannot be
    // met from the current board. Crowns remain fixed through a re-deal.
    const keep=!s.earned
    let options=swap&&s.chain>=12?[]:plans(a)
    if(!options.some(q=>!keep||q[0]===s.wanted)){
      const old=a.slice()
      options=deal(keep?s.wanted:0)
      s.refills++
      frame('refresh',frames+6,{old})
      note('refresh')
    }
    assign(options,keep)
  }
  function act(){
    const a=s.board,j=s.cursor,i=s.chosen[0]
    if(i===undefined){
      if(grow&&(!a[j]||a[j]===11))return reject('fixed')
      s.chosen=[j];s.guided=s.guided&&s.guide[0]===j;note('picked');return
    }
    if(link){
      if(s.chosen.length<3)return reject(s.chosen.length===1?'cancel':'short')
      settle();return
    }
    if(j===i)return reject('cancel')
    if(!near[i].includes(j))return reject('far')
    if(grow&&a[j]!==a[i])return reject('different')
    if(swap){
      exchange(a,i,j)
      const ok=run(a,i)||run(a,j)
      exchange(a,i,j)
      if(!ok){
        begin()
        frame('rebound',frames+4,{i,j})
        reject('noMatch');return
      }
    }
    s.chosen.push(j)
    settle()
  }
  function move(d){
    const next=neighbors[s.cursor][d]
    if(next<0)return
    if(link&&s.chosen.length){
      if(next===s.chosen.at(-2))s.chosen.pop()
      else if(s.board[next]!==s.board[s.cursor]||s.chosen.includes(next)){
        note('blocked');return
      }else s.chosen.push(next)
      if(s.guided&&s.chosen.some((v,k)=>s.guide[k]!==v))s.guided=false
      note('thread')
    }
    s.previous=s.cursor;s.cursor=next;s.moveAt=s.tick
  }
  const busy=()=>s.tick<s.start+s.duration
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    s.time+=dt;s.tick++
    const dx=Number(!!input.right)-Number(!!input.left)
    const dy=Number(!!input.down)-Number(!!input.up)
    const d=dx?(dx>0?1:3):dy?(dy>0?2:0):-1
    s.age=s.dir===d?s.age+1:0;s.dir=d
    const pressed=input.action&&!s.held
    s.held=!!input.action
    const arrow=d>=0&&(!s.age||(s.age>=delay&&(s.age-delay)%rate===0))
    if(busy()){
      if(arrow&&s.start+s.duration-s.tick<=5)s.queue=d
      return
    }
    if(!s.chosen.length&&s.tick-s.lastInput>=help)s.guided=true
    if(arrow||s.queue>=0||pressed)s.lastInput=s.tick
    if(arrow||s.queue>=0)move(arrow?d:s.queue)
    s.queue=-1
    if(pressed)act()
  }
  const coaching=()=>s.guided&&!busy()&&s.status==='playing'
  function hint(){
    if(s.status==='won')return '果篮装满了！'
    if(s.status==='lost')return '步数用尽，重开再试'
    if(s.tick-s.eventAt<68){
      const msg={different:'同种同级才能合并，不扣步',noMatch:'没连成三枚，已退回不扣步',
        blocked:'沿同种果子走，原路可退',far:'只选上下左右相邻格',short:'至少三枚，已取消不扣步',
        fixed:'空位和皇冠不能合并',refresh:'已补盘，可继续完成目标'}[s.event]
      if(msg)return msg
    }
    if(busy())return s.earned>1?'额外收获一份！':s.earned?'收到啦！':'再试试左边的目标'
    if(s.chosen.length){
      if(link)return s.chosen.length>=3?'可以确认，连五枚有奖励':'沿同种果子走，至少三枚'
      return grow?'第二格是落点，选同种同级':'再选相邻格，横竖凑三枚'
    }
    if(coaching())return grow?'按标记先后合并，第二格升级':'跟着数字标记试一手'
    return grow?'合并同种同级，两个 2 合成皇冠':link?'选中'+names[s.wanted]+'，沿相邻同种果连线':'交换相邻果，消掉'+names[s.wanted]
  }
  function snapshot(){
    return {status:s.status,score:s.score,target,hint:hint(),tick:s.tick,time:s.time,pattern,
      cols:6,rows:5,board:s.board.slice(),cursor:s.cursor,x:col(s.cursor),y:row(s.cursor),
      selection:s.chosen.slice(),wanted:s.wanted,wantedName:grow?'皇冠':names[s.wanted],
      moves:s.moves,limit,remaining:limit-s.moves,chain:s.chain,best:s.best,cleared:s.cleared,
      refills:s.refills,earned:s.earned,serial:s.serial,event:s.event,eventTick:s.eventAt,
      lastPick:s.lastPick.slice(),destination:s.dest,waves:s.waves.map(w=>w.map(t=>({...t}))),
      animating:busy(),animationLeft:max(0,s.start+s.duration-s.tick),
      turnFrames:frames,repeatDelay:delay,repeatInterval:rate,helpAfter:help,
      suggested:coaching()?s.guide.slice():[],productive:s.possible}
  }
  // Original orchard illustrations and the animated serving tray.
  let p,vista
  const ink='#151938',plum='#311e49',cream='#fff4cc',white='#ffffff',mint='#8affe3',gold='#ffcf4d'
  const [night,sky,horizon,hills,leaf,wood,edge,light]={
    alpine:['#17336c','#539bda','#ffc396','#42588f','#183e65','#193c63','#71cce7','#bcf8ff'],
    neon:['#160e51','#7739ba','#fe8aba','#362569','#28235e','#33226e','#f15eaf','#7bf8ff'],
    ink:['#184f61','#70b6ae','#ffe7be','#427978','#103f49','#163845','#488478','#a0f7d5'],
    dusk:['#6e315e','#ee7467','#ffd493','#ae4950','#59294c','#5a2942','#e98b50','#ffe679']
  }[world]
  function gr(y,h,...colors){
    const g=p.createLinearGradient(0,y,0,h)
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
    return g
  }
  function fill(c,b,w=1){
    if(c){p.fillStyle=c;p.fill()}
    if(b){p.strokeStyle=b;p.lineWidth=w;p.stroke()}
  }
  function rect(c,x,y,w,h){p.fillStyle=c;p.fillRect(x,y,w,h)}
  function box(c,x,y,w,h,r,b,n){p.beginPath();p.roundRect(x,y,w,h,r);fill(c,b,n)}
  function oval(c,x,y,w,h=w,a=0,b,n){
    p.beginPath();p.ellipse(x,y,w,h,a,0,tau);fill(c,b,n)
  }
  function path(c,b,w,x,y,...points){
    p.beginPath();p.moveTo(x,y)
    for(const a of points){
      if(a.length===2)p.lineTo(...a)
      else if(a.length===4)p.quadraticCurveTo(...a)
      else p.bezierCurveTo(...a)
    }
    if(c)p.closePath()
    fill(c,b,w)
  }
  const line=(b,w,x,y,...a)=>path(null,b,w,x,y,...a)
  function arc(b,w,x,y,r,a,d){
    p.beginPath();p.arc(x,y,r,a,d);fill(null,b,w)
  }
  function star(x,y,r,c,b){
    const k=r*.22
    path(c,b,1,x,y-r,[x+k,y-k,x+r*.8,y],[x+k,y+k,x,y+r],[x-k,y+k,x-r*.8,y],[x-k,y-k,x,y-r])
  }
  function local(x,y,k,fn,a=0,f=1){
    p.save();p.translate(x,y);p.rotate(a);p.scale(k*f,k);fn();p.restore()
  }
  function glow(x,y,r,c){
    const g=p.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,c);g.addColorStop(1,c.slice(0,7)+'00');oval(g,x,y,r)
  }
  function txt(str,x,y,size,c,b){
    p.font='900 '+size+'px "Microsoft YaHei",sans-serif'
    p.textAlign='center';p.textBaseline='middle'
    if(b){p.lineWidth=5;p.strokeStyle=b;p.strokeText(str,x,y)}
    p.fillStyle=c;p.fillText(str,x,y)
  }
  function bud(x,y,k,a){
    local(x,y,k,()=>{
      path(gr(-13,2,'#caff67','#43be4d'),'#195447',2,0,0,[7,-17,22,-11,27,-15],[24,2,10,6,0,0])
      line('#d6fb89',1.5,2,-1,[15,-6,22,-10])
    },a)
  }
  function crown(){
    glow(0,0,38,'#fff4a98e')
    path(gr(-23,22,'#fffa8f','#ffbe24','#f48512'),'#603439',3,-29,-15,[-13,-3],[0,-25],[14,-3],[29,-15],[21,17],[-21,17])
    for(const x of [-28,0,28])oval(cream,x,x? -15:-25,5,5,0,'#8c4826',2)
    box(gold,-23,14,46,10,5,'#8c4826',2)
    path('#fa496b',cream,2,0,-10,[8,0],[0,11],[-8,0])
    star(-14,0,5,white)
  }
  function icon(v,x,y,k=1,rank=false,angle=0){
    if(!v||k<.001)return
    local(x,y,k,()=>{
      if(v===11){crown();return}
      const f=type(v)
      oval('#060b2d66',0,23,26,8)
      if(f===1){
        line('#612b31',5,-2,-9,[2,-28])
        bud(1,-20,1,.03)
        path(gr(-22,27,'#ffb38c','#ff5965','#e92258','#a5184a'),'#641538',2.4,
          0,-16,[-22,-34,-40,-5,-22,16],[-11,28,-5,22,0,29],[11,25,28,19,28,-1],[29,-18,15,-27,0,-16])
        path('#ff8a73',null,0,-1,-16,[13,-13,15,12,0,24],[7,10,6,-5,-1,-16])
        oval('#fff4c5',-14,-11,8,4,-.71)
        oval('#ffffcc',-20,-1,2.7)
      }else if(f===2){
        bud(10,-16,.84,-.08)
        local(0,3,1,()=>{
          path(gr(-21,22,'#fffba9','#ffe334','#ffbd18','#ee7915'),'#7b4124',2.4,
            -32,-4,[-26,-6,-24,-21,0,-22],[23,-23,24,-6,32,-4],[35,3,30,4],
            [21,8,23,22,-1,22],[-23,22,-22,7,-32,5],[-35,2,-32,-4])
          oval('#fffdd4',-8,-12,10,4,-.32)
          for(const u of [-8,1,9])oval('#dc8114',u+7,12-u*.22,2.2)
        },-.5)
      }else if(f===3){
        line('#754132',4,0,-19,[-5,-26,-2,-32]);bud(-2,-23,.87,.24)
        path(gr(-24,30,'#d4fb7d','#9eeb45','#60cd39','#178d53'),'#104c44',2.5,
          -13,-14,[-9,-30,10,-30,14,-13],[18,-4,34,7,20,23],[10,31,-11,31,-21,23],
          [-34,6,-15,-2,-13,-14])
        oval('#f6ffb5',-9,-8,4,9,.37)
        oval('#f9ffbf',-15,4,4,3)
        for(const u of [-1,5,11])oval('#319f4b',u+2,14-u*.22,1.8)
      }else if(f===4){
        oval(gr(-26,29,'#99f8ff','#3bc3ff','#3187ff','#5548cc'),0,1,28,27,0,'#20306c',2.6)
        arc('#5ce0ff',3,0,0,23,.65,2.34)
        local(5,-10,.95,()=>{
          path('#2d3991','#76ddff',1.5,-14,-2,[-5,-5],[-2,-14],[4,-7],[14,-8],[10,0],[14,6],[4,5],[0,12],[-4,6],[-15,8],[-10,1])
          oval('#17285f',0,0,5,4)
        },.2)
        oval(white,-15,-8,4,8,.48)
        oval('#88dfff',8,9,3)
      }else{
        bud(0,-18,.9,-.06)
        line('#5f353f',4,0,-14,[-5,-28])
        for(const [u,b] of [[0,20],[-10,7],[12,7],[-17,-8],[17,-8],[0,-10]]){
          oval(gr(b-12,b+11,'#f6bbff','#c968f7','#893bd4'),u,b,11.7,11.5,0,'#492474',2)
          oval('#fff1fd',u-3,b-4,3.5,2.7,-.46)
        }
      }
      if(rank){
        oval(v>5?gold:ink,23,21,14,14,0,v>5?cream:'#b7d1e8',2.4)
        txt(v>5?'2':'1',23,22,23,v>5?plum:white)
      }
    },angle)
  }
  const cx=i=>275+col(i)*82,cy=i=>125+row(i)*82
  function worldView(){
    const r=random(81603)
    rect(gr(0,418,night,sky,horizon,hills),0,0,960,540)
    const x0=sand?807:156
    glow(x0,85,173,light+'8c');oval(sand?'#ffdb95':cream,x0,85,50)
    for(let i=0;i<75;i++){
      const x=r()*960,y=r()*152
      if(i%7)oval('#fffde38c',x,y,r()*2+.6)
      else star(x,y,4+r()*3,cream)
    }
    if(snow){
      for(let i=0;i<11;i++){
        const x=i*97,y=64+r()*84
        path(hills,null,0,x-128,273,[x,y],[x+138,273])
        path('#304271',null,0,x-111,252,[x,y],[x-11,y+53],[x+4,245])
        path('#d3f2fd',null,0,x-48,y+78,[x,y],[x+39,y+55],[x+9,y+36],[x+17,y+64],[x-13,y+42],[x-12,y+56])
      }
      for(let j=0;j<34;j++){
        const x=j*29,y=168+r()*124
        for(let k=0;k<4;k++){
          const a=y+k*27,w=21+k*9
          path(leaf,null,0,x-w,a+64,[x,a],[x+w,a+64])
          path('#8dbdda',null,0,x-w,a+64,[x,a],[x-6,a+41])
        }
      }
    }else if(city){
      for(let i=0;i<7;i++)rect('#ac50bd75',x0-50,80+i*7,100,i+1)
      for(let j=0;j<2;j++){
        for(let x=0;x<976;){
          const y=82+r()*95+j*81,w=21+r()*53
          rect(j?leaf:hills,x,y,w,338)
          rect(j?'#ee80d8':'#a0bfff',x,y,w,4)
          for(let n=x+5;n<x+w-4;n+=10)for(let a=y+11;a<425;a+=15){
            if(r()<.51)rect(r()<.5?'#a680ed':'#54d8ff',n,a,5,7)
          }
          x+=w+4
        }
      }
      for(let i=0;i<5;i++)line('#93d0fd5c',2,0,321+12*i,[960,332+18*i])
    }else if(sand){
      for(let i=0;i<13;i++){
        const x=79*i,y=127+r()*91
        path(hills,null,0,x-41,314,[x-23,y+9],[x+15,y],[x+48,310])
        path('#d36551',null,0,x-22,y+8,[x+15,y],[x+27,y+75],[x+1,y+33])
      }
      for(let i=0;i<4;i++)path(i%2?'#dd6c47':'#ffa55e',null,0,0,264+i*52,
        [244,128+66*i,487,388,960,188+56*i],[960,527],[0,527])
      for(const x of [4,961]){
        line('#522547',13,x,438,[x+40,230,x,191])
        for(let j=-2;j<3;j++)local(x,191,1,()=>{
          path('#511d49',null,0,0,0,[88,-66,136,28],[71,-5,0,0])
        },j*.65,x>400?-1:1)
      }
    }else{
      for(let i=0;i<13;i++){
        const x=83*i,y=95+r()*102
        path(gr(y,333,hills,horizon),null,0,x-89,339,[x-33,y+98,x-37,y,x,y],[x+42,y,x+16,263,x+97,350])
        for(let j=0;j<18;j++)oval('#1d53683f',x-33+r()*55,y+17*r(),12,6)
      }
      for(let j=0;j<21;j++)oval('#edffef48',r()*960,150+r()*142,41+r()*120,7)
      for(const x of [38,929]){
        for(let i=0;i<4;i++){
          const w=43+i*11,y=157+42*i
          rect(leaf,x-w*.5,y,w,52)
          for(let k=-1;k<=1;k++)rect('#ffe3a4',x+17*k-5,y+10,10,23)
          path(ink,null,0,x-w,y,[x-w-7,y-16],[x-17,y-3,x,y-32],[x+22,y-6,x+w+7,y-16],[x+w,y])
        }
      }
    }
    rect(gr(341,530,'#16183000',night),0,341,960,199)
    for(let i=0;i<79;i++){
      const x=r()*960,y=487+42*r()
      oval(i%2?leaf:wood,x,y,14+r()*46,14+r()*27,.15)
      if(i%3===0)star(x,y,7,light)
    }
    for(let i=0;i<14;i++){
      const x=i*80-41,y=42+10*cos(i*1.4)
      line(ink,4,x-40,y,[x,y+19,x+42,42+10*cos((i+1)*1.4)])
      line(ink,3,x,y+9,[x,y+18])
      glow(x,y+22,41,light+'90')
      oval(i%2?cream:light,x,y+24,7,10)
    }
    for(let i=0;i<36;i++){
      const x=i*28-9,y=7+r()*16
      path(wood,ink,2,x-32,0,[x,y+11,x+34,0])
      if(!city)local(x,y,.9,()=>bud(0,0,1.27,.57),0,i%2?1:-1)
      else path(i%2?edge:sky,ink,2,x-11,0,[x+11,0],[x,y+9])
    }
    // A shallow lacquered tray with rounded inlaid sockets.
    box(ink,217,71,526,444,28,ink,6)
    box(gr(65,501,light,edge,wood),217,66,526,442,28,ink,5)
    box(wood,224,73,512,426,23,cream,2.4)
    for(const i of ids){
      const x=cx(i),y=cy(i)
      const tint=(col(i)+row(i))%2
      box(tint?'#142443':'#1a2b51',x-39,y-39,78,78,16,edge+'74',1.6)
      box(tint?'#21355a':'#293d66',x-36,y-32,72,68,14)
      oval('#16294b',x,y+8,23,18)
      star(x,y+7,8,'#556899')
    }
    for(const x of [227,733])for(const y of [77,495])star(x,y,9,cream)
  }
  function rabbit(){
    const t=s.time
    const joy=s.earned&&s.tick-s.eventAt<46
    const lift=joy?11*abs(sin((s.tick-s.eventAt)*.17)):0
    local(110,373+3*sin(t*3)-lift,1,()=>{
      const fur='#fff0d2',inner='#ffac94'
      for(const d of [-1,1])local(24*d,-32,.95,()=>{
        oval(fur,0,-22,18,45,0,ink,4)
        oval(inner,0,-23,10,33)
      },d*(.28+.07*sin(t*3)))
      oval(fur,0,42,48,61,0,ink,5)
      box('#2eaf9f',-40,32,80,61,17,ink,4)
      oval(fur,0,-4,64,50,0,ink,5)
      path('#64cd85',ink,3,-49,-31,[-30,-71,40,-65,49,-28],[11,-42,-40,-22,-49,-31])
      bud(0,-50,1.23,-.54)
      star(-7,-43,9,cream)
      for(const d of [-1,1]){
        if(joy||t%4>3.82)line(ink,5,22*d-7,-3,[22*d,-12,22*d+7,-3])
        else{
          oval(ink,22*d,-3,7,10)
          oval(white,22*d+2,-6,3)
        }
        oval(inner,37*d,9,12,6)
      }
      path(plum,null,0,-6,3,[6,3],[0,9])
      line(plum,3,-11,10,[-8,20,0,10],[7,20,12,10])
      path('#e3753b',ink,4,-67,52,[-49,103],[51,103],[67,52])
      for(let i=-2;i<=2;i++)line('#ffbc5c',6,i*22,58,[i*18,97])
      box('#ffbd58',-70,45,140,17,8,ink,4)
      for(const d of [-1,1])oval(fur,45*d,47,15,13,0,ink,3.5)
      star(0,80,16,cream,plum)
    })
    if(joy)for(let i=0;i<6;i++)star(110+cos(i*tau/6+t)*77,379+sin(i*tau/6+t)*83,12,cream)
  }
  function cards(){
    // The request stays visible independently of the shell score.
    const x=111,u=849,request=busy()?s.previousWant:s.wanted
    box(ink,27,105,168,160,30)
    path(cream,ink,4,92,244,[126,244],[105,278])
    box(gr(101,251,white,'#ffedbb'),27,100,168,156,30,ink,4)
    box(null,35,107,152,141,23,'#d89755',2)
    txt(grow?'合成皇冠':'收'+names[request],x,137,31,plum)
    icon(request,x,198,1.55+.035*sin(s.time*4))
    rabbit()
    box(ink,764,110,170,144,27)
    box(gr(105,251,wood,ink),764,104,170,142,27,light,3)
    txt('剩余步数',u,139,30,cream)
    txt(String(limit-s.moves),u,198,67,limit-s.moves<=2?'#ff9285':white)
    const active=s.chosen.length>0
    const selected=active?s.board[s.chosen[0]]:request
    box('#101934ec',764,283,170,175,27,edge,3)
    const n=busy()&&s.chain>1?s.animation.filter(k=>k.kind==='pop'&&k.at<=s.tick-s.start).length:0
    if(n>1)txt(n+' 连消',u,328,34,gold)
    else if(grow){
      const a=active?selected:s.board[s.cursor]
      const v=a>0&&a<11?a:6
      icon(v,792,328,.53,true);icon(v,846,328,.53,true)
      txt('＋',819,326,20,cream)
      txt('›',874,326,31,gold)
      icon(v>5?11:v+5,905,326,v>5?.7:.58,true)
    }else if(swap){
      icon(selected,807,326,.72)
      icon(selected%colors+1,890,326,.72)
      line(cream,4,835,321,[861,321],[855,315])
      line(cream,4,861,334,[835,334],[841,340])
    }else{
      line(mint,6,802,332,[849,316],[896,332])
      for(let i=0;i<3;i++)icon(selected,802+i*47,i===1?316:332,.66)
    }
    let a=grow?'同种同级':link?'同种连线':'横竖三枚'
    let b=grow?'后选落点':link?'至少三枚':'相邻互换'
    if(active){
      a=link?'已连 '+s.chosen.length+' 枚':'再选一枚'
      b=grow?'选定落点':link?s.chosen.length>=3?'点按收果':'原路可退':'相邻互换'
    }
    if(busy()&&s.earned){
      a=s.earned>1?'额外奖励':grow?'拿到皇冠':'果子入篮'
      b='＋'+s.earned
    }else if(busy()&&s.event==='noMatch'){a='没凑齐';b='不扣步'}
    else if(busy()&&s.event==='refresh'){a='补充果子';b='目标可做'}
    txt(a,u,382,30,mint)
    txt(b,u,422,30,white)
  }
  function corners(i,color,scale=1,inset=0){
    local(cx(i),cy(i),scale,()=>{
      for(let a=0;a<4;a++)local(0,0,1,()=>{
        const u=38-inset
        for(const [c,w] of [[ink,11],[color,6]])line(c,w,-u,-u+19,[-u,-u+7,-u+8,-u],[-u+19,-u])
      },a*PI/2)
    })
  }
  function tether(route,color){
    if(route.length<2)return
    for(let j=1;j<route.length;j++){
      const a=route[j-1],b=route[j]
      line(ink,14,cx(a),cy(a),[cx(b),cy(b)])
      line(color,8,cx(a),cy(a),[cx(b),cy(b)])
    }
  }
  function board(){
    const t=s.tick-s.start
    const stage=busy()?s.animation.find(k=>t>=k.at&&t<k.at+k.ticks):null
    const mode=stage?.kind||''
    const a=stage?stage.board:s.board,q=stage?(t-stage.at)/stage.ticks:0
    const ease=q*q*(3-2*q)
    const guide=coaching()?s.guide:[]
    for(const i of s.chosen){
      box('#086761',cx(i)-38,cy(i)-38,76,76,15,mint,4)
    }
    if(guide.length){
      for(const i of guide)box('#72441c',cx(i)-37,cy(i)-37,74,74,14,gold,4)
      tether(guide,gold)
    }
    if(link)tether(s.chosen,mint)
    if(!stage)box('#ffffff23',cx(s.cursor)-39,cy(s.cursor)-39,78,78,15)
    for(const i of ids){
      let x=cx(i),y=cy(i),k=1,angle=0,v=a[i]
      if((mode==='swap'||mode==='rebound'||mode==='grow')&&
        (i===stage.i||i===stage.j&&mode!=='grow')){
        const dst=i===stage.i?stage.j:stage.i
        const u=mode==='rebound'?sin(q*PI)*.7:ease
        x+=(cx(dst)-x)*u
        y+=(cy(dst)-y)*u
        if(cx(i)===cx(dst))x+=sin(q*PI)*(i===stage.i?-14:14)
        else y+=sin(q*PI)*(i===stage.i?-14:14)
        if(mode==='grow')k=1-u*.8
      }else if(mode==='fall'){
        const h=stage.drop[i]
        if(h){
          y-=82*h*max(0,1-1.37*q*q)
          if(q>.86)y-=6*sin((q-.86)*PI/.14)
        }
      }else if(mode==='bloom'&&i===stage.i){
        glow(x,y,56,'#ffce46ee')
        k=1+.25*sin(PI*q)
      }else if(mode==='pop'&&stage.removed.includes(i)){
        k=(1-q*q)*(1+.28*sin(q*PI))
        angle=-q*.46
        for(let j=0;j<7;j++){
          const d=40*(.43+q),u=j*tau/7
          star(x+d*cos(u),y+d*sin(u),12*sin(PI*q),j%2?cream:gold)
        }
      }else if(mode==='refresh'&&a[i]!==stage.old[i]){
        if(q<.5)v=stage.old[i]
        k=abs(2*q-1)
      }else if(!stage&&s.chosen.includes(i)){
        k=1.04
        y-=2
      }
      if(y>42)icon(v,x,y,k,grow,angle)
    }
    if(link)for(let j=1;j<s.chosen.length;j++){
      const a=s.chosen[j-1],b=s.chosen[j]
      oval(mint,(cx(a)+cx(b))*.5,(cy(a)+cy(b))*.5,6)
    }
    if(!stage&&s.status==='playing'){
      const chosen=s.chosen.includes(s.cursor)
      corners(s.cursor,chosen?mint:white,1+.045*sin(4*s.time))
      if(chosen||s.chosen.length&&!link){
        const i=s.chosen[0]
        star(cx(i)-22,cy(i)-23,12,cream,ink)
      }
      for(const [j,i] of guide.entries()){
        oval(gold,cx(i)-22,cy(i)-21,15,15,0,ink,3)
        txt(String(j+1),cx(i)-22,cy(i)-20,24,plum)
      }
    }

  }
  function reward(){
    const elapsed=s.tick-s.eventAt
    if(s.status==='won'){
      for(let i=0;i<37;i++){
        const a=i*2.4
        star(480+cos(a)*(248+i%7*20),267+sin(a)*(190+i%4*27),7+i%4*2,i%2?gold:cream,plum)
      }
    }
    if(s.status!=='playing'||elapsed>=38||!s.earned)return
    const k=elapsed/38
    const i=s.dest,x=cx(i)*(1-k)+110*k,y=cy(i)*(1-k)+423*k-89*sin(PI*k)
    glow(x,y,44,'#ffcc427f')
    star(x,y,24,gold,plum)
    for(let j=0;j<5;j++)star(x+cos(j+elapsed*.1)*29,y+sin(j+elapsed*.1)*26,7,cream)
  }
  function draw(ctx){
    p=ctx;p.save();p.lineJoin='round';p.lineCap='round'
    if(!vista&&typeof OffscreenCanvas!=='undefined'){
      const canvas=new OffscreenCanvas(960,540),layer=canvas.getContext('2d')
      if(layer){
        p=layer;p.lineJoin='round';p.lineCap='round'
        worldView()
        vista=canvas;p=ctx
      }
    }
    if(vista)p.drawImage(vista,0,0)
    else worldView()
    for(let i=0;i<63;i++){
      const x=(i*121.79+sin(i*3+s.time)*14+s.time*(city?0:12))%960
      const y=(i*145.37+s.time*(snow?21:city?119:10))%553
      if(x>212&&x<748)continue
      if(city)line('#80edff75',2,x,y,[x-6,y+13])
      else if(snow)oval('#fffef2da',x,y,1.4+i%3)
      else if(sand)star(x,y,4+sin(i+4*s.time),cream)
      else oval('#ffb2c5c7',x,y,7,3,i+s.time*2)
    }
    cards()
    p.save();p.beginPath();p.roundRect(226,75,508,422,20);p.clip()
    board()
    p.restore()
    reward()
    p.restore()
  }
  return {step,draw,snapshot,reset}
}
