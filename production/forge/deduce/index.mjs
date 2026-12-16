// 风铃失物局 · 自绘邮车站。仅使用传入的逻辑画布和固定步长。
export function createScene(config = {}) {
  const valid = (value, list) => list.includes(value) ? value : list[0]
  const world = valid(config.world, ['ink', 'dusk', 'alpine', 'neon'])
  const pattern = valid(config.pattern, ['sweep', 'switch', 'pulse'])
  const feel = valid(config.feel, ['flow', 'snap', 'weight'])
  const difficulty = valid(config.difficulty, ['normal', 'easy', 'hard'])
  const level = ['easy', 'normal', 'hard'].indexOf(difficulty)
  const seed = Math.max(1, Math.min(9999, Math.floor(Number(config.seed) || 1)))
  const target = valid(config.target, [3, 5, 7])
  const family = pattern === 'sweep' ? Math.ceil(seed / 3) : pattern==='switch' ? Math.ceil(seed / 6) : seed
  const [delay, interval, spring] = { flow:[18,10,.28], snap:[11,7,.65], weight:[25,14,.16] }[feel]
  const lives = 4 - level
  const towns = {
    ink: ['青溪','鹤汀','花桥','茶山','月湾','竹里'],
    dusk: ['盐湖','沙塔','风井','陶街','星泉','金谷'],
    alpine: ['松坡','鹿原','云顶','霜林','风谷','镜湖'],
    neon: ['光塔','虹港','星街','天台','夜市','银湾']
  }[world]
  const lines = ['山', '海']
  const marks = ['星','月','花','叶']
  const num = n => String(n).padStart(2,'0')
  const clock = t => num(Math.floor(t / 60)) + ':' + num(t % 60)
  const delta = n => (n < 0 ? '快' : '慢') + Math.abs(n) + '分'
  const mod = n => (n + 3) % 3
  // Three neighbours share a timetable. Cases 1/2 differ only in calibration,
  // cases 1/3 only in receipt. A physical manifest supports all six proof orders.
  function makeCase(round) {
    let rng = (family + 10007 * (round + 1)) >>> 0
    function roll(n) {
      rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0
      return Math.floor(n * (rng / 4294967296))
    }
    function shuffle(values) {
      const a = values.slice()
      for(let i=a.length-1; i>0; --i) {
        const k = roll(i+1)
        ;[a[i],a[k]] = [a[k],a[i]]
      }
      return a
    }
    const names = shuffle(towns).slice(0,3)
    const start = roll(3)
    let clue, options
    if(pattern === 'sweep') {
      const base = (7+roll(11))*60 + [5*roll(6), 5*roll(10), 45+roll(13)][level]
      const offset = [0, roll(2)?5:-10, roll(2)?7:-13][level]
      const gap = level===2 ? 2+roll(4) : 5
      const variant = (seed-1)%3
      const shared = roll(2) ? 0 : 2
      const blocked = variant===1 ? shared : 2-shared
      const actualOffset = offset + (blocked===0 ? gap : 0)
      const departures = level===2 ? [roll(gap), gap+roll(6-gap), 6+roll(gap)] : [0,5,10]
      // A five-minute wait limit cuts out one end of the departure order.
      // The receipt cuts out either the middle departure or the other eligible train.
      const arrival = base + [30, 30+roll(4)*5, 29+roll(15)][level]
      const sign = roll(2) ? 1 : -1
      const times = [arrival,arrival,arrival]
      times[1] += sign*(level===2?3+roll(6):5)
      times[shared] -= sign*(level===2?3+roll(6):5)
      const arrivalRule = (variant===2 ? -sign : sign)>0?'latest':'earliest'
      clue = {dial:base-offset, correction:actualOffset, wait:5, arrival, arrivalRule, showArrival:level===0}
      options = shuffle([0,1,2]).map((k,i)=>{
        const depart = base + departures[k]
        return {town:names[i], depart, minutes:times[k]-depart}
      })
    } else if(pattern === 'switch') {
      const shapes = shuffle(marks).slice(0,3)
      const stripes = shuffle([1,2,3,4]).slice(0,3)
      const order = shuffle([0,1,2])
      const variant = (seed-1)%6
      const excluded = order[variant%3]
      const blocked = order[(variant+1+Number(variant>=3))%3]
      const kept = stripes.filter((_,i)=>i!==blocked)
      const shapeRule = level===0 ? 'except':'either'
      const stripeRule = level===0 ? 'except' :
        level===2 && kept.every(n=>n%2===1) ? 'odd' :
        level===2 && kept.every(n=>n%2===0) ? 'even' :
        stripes[blocked]<Math.min(...kept) ? 'min' :
        stripes[blocked]>Math.max(...kept) ? 'max' : 'either'
      clue = {
        shapeRule, marks:level===0?[shapes[excluded]]:shapes.filter((_,i)=>i!==excluded),
        stripeRule, stripes:stripeRule==='min' ? Math.min(...kept) :
          stripeRule==='max' ? Math.max(...kept) : stripeRule==='except' ? stripes[blocked] : null,
        ...(stripeRule==='either' ? {pair:kept} : {})
      }
      options = names.map((town,i)=>({town,mark:shapes[i],stripes:stripes[i]}))
    } else {
      // Hard manifests run backwards. Each colour must have exactly one predecessor.
      const dir = roll(2)?1:-1
      const flipped = level===1 ? roll(3) : -1
      options = names.map((town,i)=>{
        const d = i===flipped ? -dir : dir
        return {town, to:[mod(i+d),mod(i-d)]}
      })
      const route = [roll(2),roll(2),roll(2)]
      if(route.every(n=>n===route[0])) route[1] = 1-route[1]
      clue = {origin:roll(3), route, reverse:level===2}
    }
    return {start, clue, options}
  }
  let phase, selected, proof, clue, options, left, score, status, tick, errors
  let message, ttl, shake, pop, settling, held, repeat, lift, lastDelivery, clean, atStart
  function loadCase() {
    const sheet = makeCase(score)
    options = sheet.options
    clue = sheet.clue
    selected = sheet.start
    phase = 0
    proof = [-1,-1]
    atStart = errors
    lift = options.map((_,i)=>Number(i===selected))
    ttl = shake = pop = settling = 0
    message = ''
  }
  function reset() {
    tick = score = errors = held = repeat = clean = 0
    left = lives
    status = 'playing'
    lastDelivery = null
    loadCase()
  }
  reset()
  function textRows() {
    if(pattern==='sweep') return [
      '站钟 ' + clock(clue.dial) + '  ' + (clue.correction ? delta(clue.correction) : '准确'),
      ({latest:'最晚 ',earliest:'最早 '})[clue.arrivalRule] + clock(clue.arrival) + ' 到站'
    ]
    if(pattern==='switch') return [
      '口供  ' + (clue.shapeRule==='except'?'非':'') + clue.marks.join('或') + '形扣',
      '照片  ' + ({odd:'奇数道纹',even:'偶数道纹',min:'至少'+clue.stripes+'道纹',
        max:'至多'+clue.stripes+'道纹',except:'非'+clue.stripes+'道纹',either:clue.pair?.join('或')+'道纹'})[clue.stripeRule]
    ]
    const via = clue.route.map(k=>lines[k])
    if(clue.reverse) via.reverse()
    return [(clue.reverse?'终点 ':'起点 ') + options[clue.origin].town,
      (clue.reverse?'倒查 ':'依次 ') + via.join(' → ')]
  }
  function task() {
    if (phase===2) return '送到哪站？'
    if (pattern==='sweep') return phase===0 ? '划掉早开或等超5分的车' : '划掉到达时间不符的站'
    if (pattern==='switch') return phase===0 ? '划掉扣子不符的站' : '划掉纹数不符的站'
    return ''
  }
  function routeLine(k) {return clue.route[clue.reverse ? 2-k : k]}
  function origin(k) {return k ? proof[k-1] : clue.origin}
  function routeTask() {
    const k = phase
    const from = origin(k)
    if(from===-1) return '先标出前一站'
    const name = options[from].town
    const by = lines[routeLine(k)]+'线'
    return clue.reverse ? '哪站乘'+by+'到'+name+'？' : name+'乘'+by+'到哪站？'
  }
  function prompt() {
    if (status==='lost') return '重开再核对'
    if (settling) return options[selected].town + (clue.reverse?' 寄件站已查明':' 交接成功')
    if (ttl) return message
    return pattern==='pulse' ? routeTask() : task()
  }
  function hint() {
    if (status==='lost') return '爱心用完，重开再试'
    if (status==='won') return '全数查明，顺利交班'
    if (settling) return lastDelivery.why
    return '左右选 · 上下换步 · 确认'
  }
  function conflicted(i, k) {
    const o = options[i]
    if (pattern==='switch') {
      if(k===0) return clue.marks.includes(o.mark)===(clue.shapeRule==='except')
      const n=o.stripes
      return {odd:n%2===0, even:n%2!==0, min:n<clue.stripes,
        max:n>clue.stripes,except:n===clue.stripes,either:!clue.pair?.includes(n)}[clue.stripeRule]
    }
    const wait = o.depart - clue.dial - clue.correction
    const diff = o.depart + o.minutes - clue.arrival
    if(k===0) return wait<0 || wait>clue.wait
    return clue.arrivalRule==='latest'?diff>0:diff<0
  }
  function routed(i, k) {
    const from = origin(k)
    if(from===-1) return false
    const line = routeLine(k)
    return clue.reverse ? options[i].to[line]===from : options[from].to[line]===i
  }
  function warn(why, charge) {
    ttl = 88
    shake = 17
    message = why
    if (charge) {
      errors++
      if (--left===0) status='lost'
    }
  }
  function mismatch() {
    if (pattern==='sweep') {
      const o = options[selected]
      return phase===0 ? '等'+(o.depart-clue.dial-clue.correction)+'分，能赶上' : clock(o.depart+o.minutes)+'到，时间吻合'
    }
    if (pattern==='switch') return (phase?'纹数':'扣子')+'吻合，不能划掉'
    return '再看'+lines[routeLine(phase)]+'线的箭头'
  }
  function reason() {
    const o = options[selected]
    if (pattern==='sweep') return clock(clue.dial+clue.correction)+'进·'+clock(o.depart)+'发·'+clock(o.depart+o.minutes)+'到'
    if (pattern==='switch') return o.mark+'扣和'+o.stripes+'道纹都吻合'
    return [clue.origin,...proof,selected].map(i=>options[i].town).join(clue.reverse?'←':'→')
  }
  function act() {
    ttl = shake = 0
    if (phase===2 && proof.includes(-1)) {
      phase = proof.indexOf(-1)
      return warn('先核对两条记录',false)
    }
    if (pattern==='pulse' && phase===1 && proof[0]===-1) {
      phase=0
      return warn('先标出第一站',false)
    }
    if (phase<2) {
      if(proof[phase]===selected) {
        proof[phase]=-1
        if(pattern==='pulse' && phase===0) proof[1]=-1
        return
      }
      if (pattern==='pulse' ? !routed(selected,phase) : !conflicted(selected,phase)) return warn(mismatch(),true)
      proof[phase] = selected
      phase = proof.includes(-1) ? proof.indexOf(-1) : 2
      pop = 22
      return
    }
    const ok = pattern==='pulse' ? routed(selected,2) : !conflicted(selected,0) && !conflicted(selected,1)
    if(!ok) return warn(pattern==='pulse'?mismatch():'这站已被划掉',true)
    lastDelivery = {town:options[selected].town, why:reason()}
    clean = errors===atStart ? clean+1 : 0
    if(clean===2) {
      left = Math.min(lives,left+1)
      clean = 0
    }
    settling = 76
    score++
    if(score===target) status='won'
  }
  function step(dt, input={}) {
    if(status!=='playing') return
    tick++
    const h = (input.left?1:0)|(input.right?2:0)|(input.up?4:0)|(input.down?8:0)|(input.action?16:0)
    const fresh = h & ~held
    const dir = (h&3)===1?-1:(h&3)===2?1:0
    const changed = (h&3)!==(held&3)
    repeat = !dir || changed ? 0 : repeat+1
    held = h
    if(settling) {
      if(--settling===0 || (fresh&16)) loadCase()
      return
    }
    if(ttl>0) ttl--
    if(shake>0) shake--
    if(pop>0) pop--
    if((fresh&12) && (h&12)!==12) {
      phase = mod(phase + (fresh&8?1:-1))
      ttl = shake = 0
    }
    if(dir && ((fresh&3) || (repeat>=delay && (repeat-delay)%interval===0))) {
      selected = mod(selected+dir)
      shake = ttl = 0
    }
    if(fresh&16) act()
    lift.forEach((v,i)=>lift[i] += (Number(selected===i)-v)*spring)
  }
  function snapshot() {
    return {
      status, score, target, hint:hint(), pattern, difficulty, world, feel, tick,
      phase, selected, proof:[...proof], held, settling, errors, lives:left, maxLives:lives, clean,
      prompt:prompt(), feedback:ttl>0?message:'', notes:textRows(),
      clue:clue.route ? {...clue,route:[...clue.route]} : clue.marks ? {...clue,marks:[...clue.marks],...(clue.pair?{pair:[...clue.pair]}:{})} : {...clue},
      options:options.map(o=>o.to?{...o,to:[...o.to]}:{...o}),
      lastDelivery:lastDelivery ? {...lastDelivery}:null
    }
  }
  function draw(ctx) {
    const c = ctx, pi = Math.PI, time = tick / 60
    const {sin,cos} = Math
    const navy='#193049', dark='#10283d', cream='#fff4ce', milk='#fffbe8', gold='#ffca51'
    const rust='#af4031', mint='#007564', red='#e14836'
    const ice = world==='alpine', night=world==='neon', east=world==='ink'
    const wobble = sin(time*2.8)
    const hash = i => (sin(i*97.45+family*13.03)+1)*.5
    const rect = (x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h)}
    function ramp(y,h,...colors) {
      const g = c.createLinearGradient(0,y,0,y+h)
      colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
      return g
    }
    function box(x,y,w,h,r,fill) {
      c.beginPath()
      const right=x+w, bottom=y+h
      c.moveTo(x+r,y)
      c.arcTo(right,y,right,bottom,r)
      c.arcTo(right,bottom,x,bottom,r)
      c.arcTo(x,bottom,x,y,r)
      c.arcTo(x,y,right,y,r)
      c.closePath()
      c.fillStyle=fill;c.fill()
    }
    function oval(x,y,rx,ry,color,angle=0) {
      c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,pi*2)
      c.fillStyle=color;c.fill()
    }
    const dot = (x,y,r,color)=>oval(x,y,r,r,color)
    function shape(color,...points) {
      c.beginPath()
      c.moveTo(points[0],points[1])
      for(let k=2;k<points.length;k+=2)c.lineTo(points[k],points[k+1])
      c.closePath();c.fillStyle=color;c.fill()
    }
    function line(color,w,...points) {
      c.beginPath()
      c.moveTo(points[0],points[1])
      for(let k=2;k<points.length;k+=2)c.lineTo(points[k],points[k+1])
      c.lineWidth=w;c.strokeStyle=color;c.stroke()
    }
    function curve(color,w,x,y,a,b,u,v) {
      c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(a,b,u,v)
      c.lineWidth=w;c.strokeStyle=color;c.stroke()
    }
    function word(text,x,y,size,color,width=920) {
      c.font='bold '+size+'px "Microsoft YaHei UI","PingFang SC","Noto Sans CJK SC",sans-serif'
      c.textAlign='center'; c.textBaseline='middle'
      c.fillStyle=color;c.fillText(text,x,y,width)
    }
    function star(x,y,r,color) {
      shape(color,x-r,y,x-r*.2,y-r*.2,x,y-r*1.35,x+r*.2,y-r*.2,x+r,y,x+r*.2,y+r*.2,x,y+r*1.35,x-r*.2,y+r*.2)
    }
    function local(x,y,angle,fn) {
      c.save();c.translate(x,y);c.rotate(angle);fn();c.restore()
    }
    function check(x,y,k,color) {line(color,k*.27,x-k*.55,y,x-k*.15,y+k*.39,x+k*.6,y-k*.5)}
    function cross(x,y,r,color) {
      line(color,r*.44,x-r,y-r,x+r,y+r)
      line(color,r*.44,x+r,y-r,x-r,y+r)
    }
    function sky() {
      const colors = night ? ['#211343','#46347f','#ef7299','#ffba8d'] :
        ice? ['#327ec6','#70d4ee','#ffefc4'] :
        east? ['#8fc8c2','#ffedc2','#f5d4a8'] : ['#bf476c','#ff9454','#ffd880','#ffecad']
      rect(0,0,960,322,ramp(0,310,...colors))
      const x = east?777:night?731:ice?887:812, y=night?70:ice?85:east?85:116
      dot(x,y,72,'#fff6cd23');dot(x,y,60,'#fff6cd32')
      dot(x,y,east?43:ice?30:night?39:55,east?'#f6744e':night?'#ffebd7':'#fff9ba')
      if(night) {
        dot(x+14,y-10,34,'#493373')
        for(let i=0;i<48;i++) star(hash(i)*960,hash(i+110)*140,1+hash(i+22)*1.7+sin(i+time)*.6,'#ffedf3')
      } else {
        for(let i=0;i<10;i++) {
          const x = (hash(i+43)*1190+time*(3+i%4))%1190-100
          const y = 25+hash(i+70)*119
          const col='#fffce77a'
          oval(x,y,55,4,col)
          oval(x+17,y-5,24,6,col)
          oval(x+54,y+9,38,2,col)
        }
      }
      if(east) river()
      else if(ice) snow()
      else if(night) city()
      else desert()
      train()
    }
    function river() {
      for(let j=0;j<3;j++) {
        const fill=['#74a9a7','#428689','#1f5c65'][j]
        for(let i=0;i<12;i++) {
          const x=i*96+24*j-40, y=55+hash(i+10*j)*83+j*45
          shape(fill,x-92,256,x-42,y+73,x-31,y+38,x-21,y+24,x-14,y+5,x+4,y,x+20,y+16,x+44,y+97,x+72,268)
          shape('#feecb530',x-40,y+94,x-20,y+30,x-14,y+7,x+3,y,x-8,y+66,x+2,y+57,x-24,254)
        }
        oval(792,160+j*36,221,8,'#fff6cd51')
      }
      rect(0,225,960,70,'#8dc2ae')
      for(let i=0;i<16;i++) rect(30+i*63,227+(i*7)%19,24,2,'#fff4d77c')
      shape('#163f4c',772,237,824,179,893,163,963,182,963,244)
      const x=868
      line('#592f37',4,x,67,x,115);dot(x,71,3,'#ffd56c')
      for(let i=0;i<4;i++) {
        const y=92+i*21,w=21+i*6
        rect(x-w*.55,y,w*1.1,25,'#993d2c')
        for(let j=-1;j<=1;j++) rect(x+j*w*.28-2,y+7,4,11,'#ffcb68')
        shape('#133647',x-w-9,y-6,x-w*.6,y-3,x,y-16,x+w*.6,y-3,x+w+9,y-6,x+w-1,y+3,x-w,y+3)
        line('#faac55',2,x-w,y+3,x+w,y+3)
      }
      for(let i=0;i<3;i++) {
        const x=735+31*i+sin(time+i)*4,y=61+i*9
        curve(navy,2.5,x-10,y-4,x-4,y-5+wobble*2,x,y+2)
        curve(navy,2.5,x,y+2,x+3,y-7,x+10,y-4)
      }
      curve('#692f32',8,649,222,748,117,820,215)
      curve('#f97943',4,645,213,748,103,820,205)
      for(let i=0;i<8;i++) line('#642f35',4,681+17*i,183+((i-3)**2)*2,681+17*i,235)
    }
    function snow() {
      for(let i=0;i<10;i++) {
        const x=i*119-44, y=i===7?38:55+hash(i+30)*60
        shape('#5082ac',x-147,251,x-58,y+59,x-42,y+56,x,y,x+41,y+62,x+58,y+51,x+167,255)
        shape('#f7ffff',x-103,y+120,x-57,y+56,x-42,y+53,x,y,x+43,y+59,x+58,y+50,x+95,y+109,x+46,y+81,x+43,y+90,x-7,y+48,x-66,y+111,x-41,y+71)
        shape('#9cd9ed',x,y,x+43,y+59,x+58,y+50,x+90,y+109,x+46,y+81,x+43,y+90,x+10,y+63,x+13,y+108,x-6,y+49)
      }
      for(let i=0;i<44;i++) {
        const x=i*23,y=161+hash(i+60)*40,h=236-y
        for(let j=0;j<3;j++) {
          const yy=y+j*h/4,w=(j+1)*6
          shape(i%2?'#126277':'#27819a',x-w,yy+h/2,x,yy,x+w,yy+h/2)
          shape('#ccf5fe',x-w*.72,yy+h*.35,x,yy,x+w*.51,yy+h*.25,x,yy+h*.17)
        }
      }
      line('#2d4059',3,575,-8,978,138)
      for(let i=0;i<3;i++) {
        const x=657+(i*121+time*13)%363,y=(x-575)*146/403-8
        line('#224263',4,x,y,x,y+19)
        box(x-22,y+14,44,36,10,'#a63735')
        box(x-21,y+12,42,31,7,'#ff794b')
        box(x-18,y+16,36,16,4,'#2b4b6a')
        rect(x-1,y+16,3,16,'#ff945e')
        box(x-21,y+10,42,6,3,'#ffffff')
      }
      rect(756,189,72,41,'#94513b')
      shape('#572f31',742,195,791,158,846,195)
      line('#fffefa',9,742,193,791,156,846,194)
      for(let j=0;j<3;j++) rect(765+22*j,199,11,18,'#ffd45c')
      oval(807,235,124,10,'#f4ffff')
    }
    function city() {
      for(let j=0;j<3;j++) {
        for(let i=0;i<22;i++) {
          const x=i*49+j*16-38,y=65+j*45+hash(i+j*55)*80
          const neon=['#52eeff','#ff64af','#ffc464'][(i+j)%3]
          rect(x,y,46,269-y,['#62478b','#403877','#232452'][j])
          rect(x,y,4,250-y,neon)
          for(let yy=y+10; yy<223;yy+=13) {
            for(let k=0;k<3;k++) if((k+i+Math.floor(yy))%3)rect(x+8+k*11,yy,7,5,(k+i)%2?'#8bdde7aa':'#ffa5b684')
          }
        }
      }
      const x=849
      line('#8bdff6',3,x,14,x,82);dot(x,18,4,'#ff699e')
      shape('#202348',x-32,219,x-6,49,x+6,49,x+32,219)
      line('#ff59a3',4,x,67,x,228)
      for(let j=0;j<3;j++) {
        oval(x,84+14*j,33+j*3,10,'#131d41')
        oval(x,81+14*j,30+j*3,6,j%2?'#ff74c5':'#80fff7')
      }
      box(727,131,57,87,8,'#ff578f')
      box(732,136,47,77,6,'#311669')
      star(755,172,18,'#fbf36d')
      curve('#132351',12,657,258,822,231,990,125)
      curve('#6bfdef',3,657,253,822,226,990,120)
    }
    function desert() {
      for(let j=0;j<3;j++) {
        for(let i=0;i<5;i++) {
          const x=260*i+(-60+j*95),y=140+j*34+sin(i)*20
          const fill=['#d87a54','#c05b4f','#933d43'][j]
          shape(fill,x-180,263,x-29,y+5,x,y,x+53,y+29,x+185,254,x+205,270)
          shape('#ffcc705e',x-175,263,x-29,y+5,x,y,x+22,y+11,x-50,y+59)
        }
      }
      for(let i=0;i<5;i++) {
        const x=687+i*42, y=160+(i%2)*22-12*(i===2)
        rect(x,y,45,87,'#bd5941')
        rect(x,y,31,79,'#faac58')
        oval(x+21,y,21,22,i%2?'#256471':'#b83d45')
        rect(x-1,y,47,6,'#fff2a3')
        box(x+10,y+16,13,30,6,'#913d38')
      }
      for(const [x,h] of [[96,153],[901,125],[944,86]]) {
        const y=239-h
        curve('#683039',12,x-23,241,x+4,y+37,x,y)
        for(let i=0;i<8;i++) {
          const a=i*pi/4+.23,dx=cos(a)*52,dy=sin(a)*33
          shape(i%2?'#2c4645':'#164141',x,y,x+dx*.58+dy*.3,y+dy*.55-19,x+dx,y+dy+13,x+dx*.53,y+dy*.46-5)
        }
      }
      local(737,57+5*wobble,0,()=>{
        line('#913239',2,-10,22,-6,40,6,40,10,22)
        oval(0,0,25,30,'#b72c4a'); oval(-3,0,16,30,'#ffd063'); oval(-4,0,6,30,'#e33942')
        box(-8,36,16,11,3,'#733442')
      })
    }
    function train() {
      const rail = night?'#102146':'#523b42', shell=night?'#9aedff':east?'#2d7776':ice?'#c94531':'#444575'
      rect(0,254,960,12,rail)
      for(let i=0;i<16;i++) rect(i*62,259,6,25,rail)
      for(let i=0;i<10;i++) {
        const x=(i*119+time*42+family%73)%1190-120
        box(x,215,114,39,7,shell)
        box(x+2,215,111,5,2,cream)
        rect(x,238,114,6,night?'#f25ab0':gold)
        for(let j=0;j<5;j++) {
          box(x+6+20*j,222,15,13,3,rail)
          box(x+8+20*j,223,11,10,2,'#ffe68a')
        }
        for(let j=0;j<2;j++) dot(x+18+73*j,253,5,rail)
      }
      if(ice) for(let i=0;i<55;i++)dot((i*133+time*15)%960,(hash(i)*280+time*24)%280,1+i%3,'#ffffffa6')
    }
    function counter() {
      rect(0,270,960,270,ramp(270,270,'#ad5d3d','#633337','#3e2734'))
      for(let i=0;i<6;i++) {
        const y=275+i*50
        rect(0,y,960,4,'#f7ae6233')
        rect(0,y+45,960,5,'#21182e52')
        for(let j=0;j<10;j++) oval(90*j+hash(i+j)*88,y+12+hash(i*9+j)*22,14+hash(i*3+j)*53,2,'#370c251e')
      }
      rect(0,264,960,11,'#492d35')
      rect(0,264,960,5,'#ffb45f')
    }
    // The postmaster leans in as each clue is stamped.
    function porter() {
      const hit = pop>0 ? sin(pop*pi/22) : 0
      const fur='#dc5030', cocoa='#582d34', flame='#fa7734', snow='#ffeed3'
      const scarf=ice?'#368bd3':night?'#ec4b88':east?'#dd3136':'#079c91'
      local(140,182+2*wobble+4*hit,shake?sin(shake)*.045:-.045,()=>{
        oval(-94,40,36,72,cocoa,-.46)
        oval(-96,38,31,67,flame,-.46)
        for(let j=0;j<3;j++) oval(-109+j*11,8+j*26,27+j,10,'#9d3631',-.46)
        oval(0,78,71,56,dark);oval(-6,72,59,50,'#23626a')
        shape('#edfcdd',-22,50,17,50,3,94)
        for(let j=0;j<2;j++)dot(20,79+j*20,5,gold)
        shape('#b92d34',-3,68,-79,102,-51,80,-90,77,-38,54)
        oval(0,58,64,19,cocoa);oval(0,54,65,17,scarf)
        for(const side of [-1,1]) {
          const x=side*59
          oval(x,-39,29,41,cocoa,side*.52)
          oval(x,-39,25,36,snow,side*.52)
          oval(x,-41,16,26,'#782e36',side*.52)
        }
        oval(0,1,87,68,cocoa)
        oval(0,0,83,63,fur)
        oval(-2,-11,77,50,flame)
        for(const side of [-1,1]) {
          const x=side*49
          shape(cocoa,side*66,-10,side*95,11,side*81,15,side*94,25,side*57,45)
          shape(snow,side*63,-10,side*88,10,side*74,13,side*86,24,side*45,49)
          oval(x,22,32,32,snow)
          oval(x*0.76,10,22,29,'#8b3430',-side*.62)
          oval(x*.77,-16,17,8,snow,side*.36)
          const eye=x*.73+3+selected*1.5
          if(tick%211>201 || settling) curve(cocoa,5,eye-9,10,eye,-3,eye+9,10)
          else {
            oval(eye,9,9,14,'#301e2b')
            dot(eye-2,4,4,'white')
            dot(eye+2,16,2,'#f0b486')
          }
          oval(x*1.16,23,12,5,'#f99982')
          for(let i=0;i<2;i++) line(cocoa,2,side*66,21+i*6,side*95,17+i*14)
        }
        oval(3,36,41,24,snow)
        oval(5,24,12,8,cocoa)
        oval(1,21,4,2,'#cf8670')
        if(shake) oval(5,42,6,7,cocoa)
        else {
          curve(cocoa,3.6,5,31,4,47,-9,38)
          curve(cocoa,3.6,5,31,8,47,19,37)
        }
        local(-7,-53,-.075,()=>{
          oval(0,-10,64,34,dark)
          oval(-3,-15,59,28,'#135059')
          oval(-8,-22,40,15,'#226f72')
          box(-57,-9,114,24,10,dark)
          box(-55,0,110,6,3,gold)
          oval(8,13,65,12,'#102035')
          oval(8,9,61,10,'#24535b')
          dot(4,-9,16,dark);dot(4,-9,13,gold)
          if(ice) {
            for(let k=0;k<3;k++) {
              const a=pi*k/3,dx=cos(a)*9,dy=sin(a)*9
              line('#274865',2.5,4-dx,-9-dy,4+dx,-9+dy)
            }
          } else if(east) star(4,-9,8,'#974333')
          else if(night) {dot(4,-9,9,'#4a295b');dot(8,-12,7,gold)}
          else {dot(4,-9,8,'#b43c2c');dot(4,-9,4,'#ffe895')}
          line(gold,3,-25,-10,-15,-7);line(gold,3,23,-7,34,-10)
        })
        dot(-30,63,12,cocoa);dot(-31,61,10,gold);dot(-34,58,3,milk)
        for(let s of [-1,1]) {
          const y = 89-(s===1 ? 14*hit:0)
          oval(63*s,y,22,19,cocoa)
          oval(63*s-2,y-4,19,12,'#814139')
          for(let j=0;j<3;j++) oval(63*s-9+9*j,y+7,3,4,snow)
        }
      })
      // Parcel with string, postal ticket and red wax seal
      local(108,299,-.095,()=>{
        box(-54,-27,108,55,7,'#5d2b2c')
        box(-51,-27,102,49,5,'#da8741')
        box(-55,-31,110,17,4,'#ffcd6d')
        rect(-24,-31,8,53,cream);rect(23,-31,7,53,cream)
        rect(-51,-6,102,5,cream)
        dot(0,-5,12,rust);dot(0,-7,10,red);star(0,-7,6,milk)
      })
    }
    function notebook() {
      const x=269,y=98,w=422
      const page=pattern==='pulse' ? (phase===0?0:1) : phase
      local(x,y,0,()=>{
        box(-6,2,w+12,159,17,'#41283585')
        box(-4,-6,w+8,161,17,'#422c38')
        box(0,-3,w,153,13,'#e2b76f')
        box(0,-5,w,148,13,milk)
        for(let i=0;i<2;i++) {
          const yy=34+i*69
          const stamped=proof[i]!==-1, active=page===i
          if(active) box(9,yy-29,w-18,58,10,'#ffe19a')
          dot(43,yy,21,stamped?mint:active?rust:navy)
          if(stamped) check(43,yy,19,milk)
          else word(i+1,43,yy,31,milk)
          word(textRows()[i],239,yy,36,navy,323)
        }
        for(let i=0;i<21;i++)rect(12+i*19,67,10,2,'#cfab7a')
        for(let j=0;j<2;j++) {
          box(71+j*255,-15,27,21,5,'#492e30')
          box(73+j*255,-17,23,21,4,'#b66e38')
          box(76+j*255,-15,17,8,3,'#ffdb83')
        }
      })
    }
    function emblem(x,y,mark,color,paper) {
      const r=18
      if(mark==='星') {
        const points=[]
        for(let j=0;j<10;j++) {
          const d=j%2?r*.5:r
          points.push(x+sin(j*pi/5)*d,y-cos(j*pi/5)*d)
        }
        shape(color,...points)
      } else if (mark==='月') {
        dot(x,y,r-1,color);dot(x+7,y-5,r-3,paper)
      } else if(mark==='花') {
        for(let i=0;i<5;i++) dot(x+sin(i*2*pi/5)*11,y+cos(i*2*pi/5)*11,8,color)
        dot(x,y,5,gold)
      } else {
        oval(x,y,12,19,color,.64);line(paper,3,x-11,y+14,x+5,y-6)
      }
    }
    function ribbon() {
      const dx=shake ? sin(shake*2)*shake*.56 : 0
      const color = settling?mint:ttl?rust:dark
      box(192+dx,259,576,62,22,'#362331')
      box(193+dx,255,574,62,22,gold)
      box(197+dx,259,566,54,19,color)
      const done=settling || phase===2
      dot(232+dx,286,20,done?gold:cream)
      if(done) check(232+dx,286,21,navy)
      else word(phase+1,232+dx,286,31,navy)
      word(prompt(),490+dx,285,36,milk,453)
      shape(gold,724+dx,275,740+dx,286,724+dx,297)
      box(795,266,145,45,21,'#341f32')
      for(let i=0;i<lives;i++) {
        const x=868+(i-(lives-1)/2)*31
        const col=i<left?'#ff7357':'#816571'
        dot(x-6,284,7,col);dot(x+6,284,7,col)
        shape(col,x-13,286,x,300,x+13,286)
        dot(x-7,282,2,i<left?'#ffe5b1':'#947785')
      }
    }
    function ticket(o,i) {
      const special=selected===i, x=25+i*310, y=344-lift[i]*12
      const crossed=pattern!=='pulse' && proof.includes(i)
      const paper=crossed?'#f1dab5':milk, head=special?'#ac3828':crossed?'#65525a':'#165365'
      const badge = proof.indexOf(i)
      box(x-6,y-1,302,193,24,'#30172d85')
      if(special) box(x-6,y-6,302,197,23,gold)
      box(x,y,290,185,18,paper)
      box(x,y,290,59,18,head)
      rect(x,y+31,290,24,head)
      if(special) {
        shape(gold,x+21,y+15,x+39,y+27,x+21,y+39)
        shape(gold,x+269,y+15,x+251,y+27,x+269,y+39)
      } else {
        for(let j=0;j<2;j++) dot(x+29+j*232,y+26,5,'#ffffff69')
      }
      word(o.town,x+145,y+26,40,milk)
      for(let j=0;j<15;j++) rect(x+14+j*18,y+119,9,2,'#c4a485')
      dot(x,y+119,7,'#663339')
      dot(x+290,y+119,7,'#663339')
      const ink=crossed?'#67535a':navy
      const row=(k)=>y+87+k*63
      if(pattern==='sweep') {
        word('发 '+clock(o.depart),x+145,row(0),38,ink,199)
        word(clue.showArrival ? '到 '+clock(o.depart+o.minutes) : '行 '+o.minutes+' 分',x+145,row(1),38,ink,205)
      } else if(pattern==='switch') {
        emblem(x+78,row(0),o.mark,crossed?ink:'#c34832',paper)
        word(o.mark+'形扣',x+171,row(0),37,ink)
        for(let k=0;k<o.stripes;k++)box(x+56+(4-o.stripes)*6+12*k,row(1)-14,8,28,3,crossed?ink:mint)
        word(o.stripes+'道纹',x+171,row(1),37,ink)
      } else {
        for(let k=0;k<2;k++) {
          const yy=row(k)
          box(x+39,yy-21,53,42,12,k? '#1a5c91':mint)
          word(lines[k],x+65,yy,33,milk)
          line(ink,4,x+105,yy,x+133,yy)
          line(ink,4,x+124,yy-9,x+134,yy,x+124,yy+9)
          word(options[o.to[k]].town,x+195,yy,38,ink)
        }
      }
      if (badge!==-1) {
        const scale=pop>0 ? 1+.23*sin(pop*pi/22) : 1
        const cy=pattern==='pulse'?y+28:row(badge)
        dot(x+257,cy,23*scale,cream)
        dot(x+257,cy,20*scale,crossed?rust:mint)
        if(crossed) cross(x+257,cy,9,milk)
        else word(badge+1,x+257,cy,29,milk)
      }
      if(settling && special) {
        local(x+144,y+116,-.11,()=>{
          box(-112,-39,224,78,12,red)
          box(-107,-34,214,68,10,cream)
          word('已核实',0,0,42,rust)
        })
      }
    }
    function celebrate() {
      if(!settling && !pop) return
      const f=settling ? 1-settling/76 : 1-pop/22
      const size=settling?380:80
      const x=settling ? 480 : 170+310*proof[phase===1?0:1]
      for(let j=0;j<(settling?35:9);j++) {
        const a=j*2.4
        star(x+cos(a)*size*(.3+f),315+sin(a)*size*f*.6+120*f*f-95*f,8*(1-f)+1,[milk,gold,'#ff673f'][j%3])
      }
    }
    c.save()
    c.lineCap='round'; c.lineJoin='round'
    sky();counter();porter();notebook();ribbon()
    options.forEach(ticket)
    celebrate()
    c.restore()
  }

  return {step, snapshot, draw, reset}
}
