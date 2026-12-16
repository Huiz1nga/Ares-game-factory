// Tidebreak | original simulation. World X east, Z south. Fixed 60 Hz steps.
import {prepareRival,think} from './rival.mjs'
export const dt=1/60, boundary=17.1
export const docks=Object.freeze([{x:-6.4,z:1.6,name:'花岬',id:'01'},{x:4.65,z:-6.2,name:'风眼',id:'02'},{x:7.45,z:7.7,name:'溪谷',id:'03'}])
export const options=Object.freeze({hull:100,chargeMs:850,sky:'sunrise',mode:'valley'})
export function validRules(input,base=options){
  if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!Object.hasOwn(options,k)))return null
  const r={...base,...input}
  return Number.isInteger(r.hull)&&r.hull>=80&&r.hull<=140&&r.hull%10===0&&
    Number.isInteger(r.chargeMs)&&r.chargeMs>=550&&r.chargeMs<=1150&&r.chargeMs%50===0&&
    ['sunrise','dusk'].includes(r.sky)&&['valley','duel'].includes(r.mode)?r:null
}
export const perks=[
  {id:'prism',tag:'分流',title:'双重折射',desc:'松开满能脉冲，额外连接两台干扰机。'},
  {id:'lift',tag:'机动',title:'回收翼',desc:'折跃冷却缩短 40%，每次回复 6 点耐久。'},
  {id:'tempest',tag:'爆发',title:'雷暴核心',desc:'满能脉冲威力提升 50%，蓄能加快 20%。'},
  {id:'perch',tag:'防御',title:'潮汐护罩',desc:'回潮护场持续更久，接住能量可补 12 点耐久。'}
]
const pi=Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const unit=(x,z)=>{const d=Math.hypot(x,z)||1;return [x/d,z/d]}
const vector=(a,b)=>unit(b.x-a.x,b.z-a.z)
const pos=a=>({x:a.x,z:a.z})
function confine(obj,r=boundary){
  const l=Math.hypot(obj.x,obj.z)
  if(l>r){obj.x*=r/l;obj.z*=r/l}
}
function polar(at,angle,r){return {x:at.x+Math.sin(angle)*r,z:at.z-Math.cos(angle)*r}}
const stages=[
  [[0,'wing',-3,-2.1],[0,'wing',2.3,-3.7],[.82,'ray',-6,-6.5],[2.42,'wing',5,1.2],[3.23,'wing',-9,2.4]],
  [[0,'ray',-9,-7.4],[.3,'wing',-2,-4],[.65,'crab',1,1],[1.53,'wing',-11,6],[3.95,'ray',3.2,5],[4.25,'wing',3,-6],[5.3,'crab',7,-1]],
  [[0,'boss',.3,1.23],[1.3,'wing',-1,-5],[2.3,'wing',12,1.4],[5.8,'ray',10,6.1]]
]
const strength={wing:39,ray:50,crab:111,boss:920,rival:1340}
const rate={wing:2.95,ray:2.4,crab:3.1,boss:2.65}
export function createRun(ready=options){
  const rules=validRules(ready);if(!rules)throw Error('参数超出允许范围')
  const duel=rules.mode==='duel'
  const hero={x:0,z:4.9,vx:0,vz:0,dx:0,dz:-1,hp:rules.hull,max:rules.hull,
    charge:0,fireCD:0,dash:0,flight:0,hover:0,dashCD:0,guard:0,guardCD:0,inv:0,hurt:0,recoil:0,burst:0,parried:0,guardTime:0,lock:0,press:0}
  const s={hero,rules,phase:'fight',stage:0,time:0,local:0,combo:0,comboTime:0,score:0,bank:0,elapsed:0,kills:0,parries:0,
    releases:0,full:0,chains:0,dashes:0,shots:0,charge:0,progress:0,drops:[],mobs:[],bullets:[],fronts:[],events:[],perks:[],next:0,
    bonus:0,flash:0,shake:0,marked:0,focus:0,beacons:0,breaks:0,surges:0,dodges:0,freeze:0,wasDown:false}
  let serial=0
  const event=(type,data={})=>s.events.push({type,...data})
  const owned=k=>s.perks.includes(k)
  const heal=n=>{hero.hp=Math.min(hero.max,hero.hp+n)}
  function emit(points){
    const [_,type,x,z]=points
    const n=++serial
    const a={id:n,type,x,z,start:pos({x,z}),hp:strength[type],max:strength[type],age:0,
      cd:(type==='boss'?2.4:1.3)+n%3*.38,cycle:0,alert:0,flash:0,stun:0,
      dx:0,dz:1,impX:0,impZ:0,phase:n*2.4,spin:n%2?1:-1,hop:0,aegis:type==='ray',wallFlash:0,stage2:false,surge:3.2,strong:false}
    if(dist(a,hero)<3){a.x+=a.x>0?-4.5:4.5;confine(a,15)}
    a.start=pos(a)
    if(type==='rival')prepareRival(a)
    s.mobs.push(a);event('arrive',{...pos(a),kind:type})
  }
  function schedule(){
    const list=duel?[[0,'rival',-2.1,-3.55]]:stages[s.stage]
    while(s.next<list.length&&s.local>=list[s.next][0])emit(list[s.next++])
  }
  function mark(amount,glow=0){s.shake=Math.max(amount,s.shake);s.flash=Math.max(s.flash,glow)}
  function addScore(value){s.score+=Math.round(value*(1+.08*Math.min(s.combo,8)))}
  function knock(a,value,dir,power=1,method='flow'){
    if(!a||a.hp<=0)return
    if(a.aegis){
      if(method==='echo'||(method==='burst'&&power>4)){
        a.aegis=false;a.stun=.34;s.breaks++
        event('shatter',{...pos(a),kind:a.type})
      }else{
        a.wallFlash=.23
        event('resist',{...pos(a),kind:a.type})
        return
      }
    }
    let hurt=Math.min(a.hp,Math.round(a.type==='rival'&&method==='flow'?value*.4:value))
    if((a.type==='boss'||a.type==='rival')&&!a.stage2&&a.hp-hurt<=a.max*.54){
      hurt=a.hp-Math.ceil(a.max*.54);a.stage2=true;a.surge=.35
      a.alert=0;a.cd=2.28;a.stun=.41
      if(a.type==='rival'){a.aegis=true;a.move='lance';a.cd=.81;a.dashWait=.29}
      event('shift',{...pos(a),kind:a.type})
    }
    a.hp-=hurt;a.strong=method!=='flow';a.flash=a.strong?.124:.068
    const force=(a.type==='boss'?.08:a.type==='crab'||a.type==='rival'?.43:1)*power
    a.impX+=dir[0]*force;a.impZ+=dir[1]*force
    event('hit',{...pos(a),kind:a.type,hurt,power,method,dir})
    if(a.hp>0)return
    s.kills++;s.combo++;s.comboTime=3.6
    addScore(a.type==='rival'?1800:a.type==='boss'?950:a.type==='crab'?220:125)
    s.bank=Math.min(100,s.bank+9)
    mark(a.type==='boss'?.56:.15,a.type==='boss'?.29:.035)
    event('break',{...pos(a),kind:a.type,dir})
    if(a.type==='boss'||a.type==='rival'){s.freeze=.17;for(const b of s.bullets)event('cancel',pos(b));s.bullets=[];s.fronts=[]}
    if(a.type==='crab'||a.type==='ray')s.drops.push({...pos(a),age:0,id:++serial})
  }
  function acquire(input){
    const list=s.mobs.filter(a=>a.hp>0)
    if(!list.length)return null
    const exposed=list.filter(a=>a.type!=='ray'||!a.aegis)
    const focus=input.aim
    const weight=a=>{
      const d=dist(a,hero)
      if(!focus)return d-(s.focus===a.id?1.25:0)+(a.aegis&&exposed.length?2:0)
      const [x,z]=vector(hero,a)
      return d*.28-12*(focus.x*x+focus.z*z)-.65*(s.focus===a.id)
    }
    list.sort((a,b)=>weight(a)-weight(b))
    return list[0]
  }
  function shoot(input){
    const a=acquire(input)
    if(!a||dist(hero,a)>22.5)return
    const v=vector(hero,a),end=pos(a)
    s.shots++;hero.fireCD=.148;hero.recoil=.094
    event('flow',{from:pos(hero),to:end,kind:a?.type,side:s.shots%2})
    knock(a,5,v,1.15)
  }
  function burst(input,charge){
    if(charge<.10||s.phase!=='fight'||!s.mobs.some(a=>a.hp>0&&dist(a,hero)<=29))return
    const powered=charge>.96||s.bank>=100
    const cascade=s.bank>=100
    if(cascade)s.bank=0
    const start=acquire(input),visited=new Set()
    let from=hero,a=start
    const count=powered?3+(owned('prism')?2:0)+(cascade?3:0):1
    const power=powered?(owned('tempest')?102:68)*(cascade?1.6:1):Math.max(5,Math.round(29*charge))
    s.releases++;if(powered)s.full++
    if(powered){s.freeze=.058;hero.burst=.55;mark(.275,.10)}else{hero.burst=.24;mark(.09)}
    const path=[pos(hero)]
    for(let i=0;i<count&&a;i++){
      const d=dist(from,a)
      if(d>(i===0?29:17))break
      const v=vector(from,a)
      visited.add(a.id)
      path.push({...pos(a),kind:a.type})
      if(powered)a.stun=Math.max(.32,a.stun)
      knock(a,power*(i?.83:1),v,powered?9:3,'burst')
      from=a
      a=s.mobs.filter(o=>o.hp>0&&!visited.has(o.id)).sort((p,q)=>dist(from,p)-dist(from,q))[0]
    }
    if(path.length===1)path.push({x:hero.x+hero.dx*18,z:hero.z+hero.dz*18})
    s.chains=Math.max(s.chains,visited.size)
    event('burst',{path,powered,cascade,charge,targets:visited.size})
    if(powered){
      for(const b of s.bullets)if(dist(hero,b)<7){b.dead=true;event('cancel',pos(b))}
    }
  }
  function impact(at,amount){
    if(hero.inv>0||hero.dash>0||s.phase!=='fight')return
    hero.hp=Math.max(0,hero.hp-amount)
    hero.hurt=.43;hero.inv=.65;s.combo=0;mark(.215,.04)
    event('damage',{...pos(hero),amount,at:pos(at)})
    if(hero.hp===0){s.phase='lost';event('lost')}
  }
  function reflect(b){
    const perfect=hero.guardTime<=.32
    const parent=s.mobs.find(a=>a.id===b.from&&a.hp>0)||acquire({})
    const reach=b.chord?(perfect?208:135):perfect?45:19
    s.parries++;s.bank=Math.min(100,s.bank+(perfect?53:27))
    hero.parried=.55
    if(owned('perch'))heal(12)
    hero.inv=.21
    mark(perfect?.18:.07,perfect?.07:0)
    if(parent){
      if(perfect)parent.stun=Math.max(parent.stun,.46)
      knock(parent,reach,vector(hero,parent),4.6,'echo')
    }
    event('return',{...pos(b),dest:parent?pos(parent):null,kind:parent?.type,perfect})
    addScore(perfect?175:55)
  }
  function heroStep(input){
    const p=hero
    for(const k of ['inv','recoil','hurt','burst','dashCD','dash','flight','guardCD','guard','parried','fireCD'])p[k]=Math.max(0,p[k]-dt)
    p.guardTime+=dt
    let ix=input.x||0,iz=input.z||0
    const mag=Math.hypot(ix,iz);if(mag>1){ix/=mag;iz/=mag}
    const a=acquire(input)
    s.focus=a?.id||0
    const v=a?vector(p,a):input.aim?[input.aim.x,input.aim.z]:mag>.1?unit(ix,iz):[p.dx,p.dz]
    const targetAngle=Math.atan2(v[0],-v[1])
    const startAngle=Math.atan2(p.dx,-p.dz)
    const angle=startAngle+Math.atan2(Math.sin(targetAngle-startAngle),Math.cos(targetAngle-startAngle))*.32
    p.dx=Math.sin(angle);p.dz=-Math.cos(angle)
    if(input.dash&&p.dashCD<=0){
      const move=mag>.1?unit(ix,iz):v
      p.dash=.185;p.flight=1.12;p.inv=Math.max(.24,p.inv);p.dashCD=owned('lift')?.86:1.45
      p.vx=move[0]*22;p.vz=move[1]*22
      if(owned('lift'))heal(6)
      event('dash',{...pos(p),vec:move});s.dashes++
    }
    if(input.guard&&p.guardCD<=0){
      p.guard=owned('perch')?1.43:.84;p.guardCD=2.65;p.guardTime=0
      event('guard',pos(p))
    }
    const hovering=p.flight>0&&input.dashHeld&&p.dash===0
    p.hover+=((hovering?1:0)-p.hover)*(hovering?.19:.112)
    if(!p.dash){
      const speed=p.guard>0?5.1:(input.fire?5.65:7.15)+p.hover*1.7
      p.vx+=(ix*speed-p.vx)*.19;p.vz+=(iz*speed-p.vz)*.19
    }
    p.x+=p.vx*dt;p.z+=p.vz*dt
    confine(p)
    if(input.fire&&s.phase==='fight'){
      p.press+=dt
      const progress=p.charge
      p.charge=clamp(p.charge+dt*1000/rules.chargeMs*(owned('tempest')?1.2:1),0,1)
      if(p.charge===1&&progress<1)event('loaded')
      if(p.fireCD<=0)shoot(input)
    }
    if(!input.fire&&s.wasDown){
      if(p.press>.085)burst(input,p.charge)
      p.press=0;p.charge=0
    }
    s.wasDown=!!input.fire&&s.phase==='fight'
  }
  function fireHazard(a){
    const boss=a.type==='boss',crab=a.type==='crab',rival=a.type==='rival',hard=boss&&a.hp<a.max*.56
    const offsets=rival?(a.move==='sweep'?[-.92,-.69,-.46,-.23,0,.23,.46,.69,.92]:[-.55,-.27,0,.27,.55]):boss?(hard?[-.90,-.60,-.3,0,.3,.60,.90]:[-.68,-.34,0,.34,.68]):crab?[-.24,0,.24]:a.type==='ray'?(a.cycle%2?[-.18,0,.18]:[-.094,.094]):[0]
    const angle=Math.atan2(a.tx,-a.tz)
    for(const offset of offsets){
      const d=angle+offset
      const speed=rival?(a.stage2?10.1:8.8):boss?8.6:crab?6.9:6.65
      s.bullets.push({...pos(a),id:++serial,vx:Math.sin(d)*speed,vz:-Math.cos(d)*speed,age:0,from:a.id,amount:rival?14:boss?13:crab?12:9,kind:a.type})
    }
    if(boss&&a.cycle%2===0){
      for(let k=0;k<12;k++){
        const d=pi*k/6+a.cycle*.27
        s.bullets.push({...pos(a),id:++serial,vx:Math.sin(d)*4.7,vz:Math.cos(d)*4.7,age:0,from:a.id,amount:9,kind:a.type})
      }
    }
    event('salvo',{...pos(a),kind:a.type})
    if(!rival){a.cycle++;a.cd=rate[a.type]*(hard?.7:1)}
  }
  function chord(a){
    const x=hero.x-a.x,z=hero.z-a.z
    const d=x*a.tx+z*a.tz,cross=Math.abs(x*a.tz-z*a.tx)
    const guarded=hero.guard>0
    const hits=d>0&&d<22&&cross<(guarded?2.64:1.18)
    const length=hits&&guarded?d:Math.min(21,Math.max(11,d+5))
    const target={x:a.x+a.tx*length,z:a.z+a.tz*length}
    event('lance',{...pos(a),target,blocked:hits&&guarded})
    if(!hits||hero.dash>0||hero.inv>0){
      s.dodges++;addScore(85);event('evade',{...pos(hero),kind:'rival'})
    }else if(guarded){
      reflect({...pos(hero),from:a.id,kind:'rival',chord:true})
      a.stun=.53
    }else impact(a,25)
  }
  function surgeStep(){
    for(const ring of s.fronts){
      ring.age+=dt
      ring.r=Math.max(0,(ring.age-.79)*8.4)
      if(ring.done||!ring.r)continue
      const d=dist(ring,hero)
      if(ring.r>=d-.71){
        ring.done=true
        if(hero.guard>0){
          reflect({...ring,kind:'boss'})
          event('surgeCounter',pos(hero))
        }else if(hero.dash>0||hero.inv>0){
          s.dodges++;addScore(65);event('evade',pos(hero))
        }else impact(ring,17)
      }
    }
    s.fronts=s.fronts.filter(ring=>ring.r<32)
  }
  function enemies(){
    for(const a of s.mobs){
      if(a.hp<=0)continue
      if(a.type==='rival'){think(a,s,dt,{event,launch:fireHazard,chord});continue}
      a.age+=dt;a.flash=Math.max(0,a.flash-dt);a.stun=Math.max(0,a.stun-dt);a.wallFlash=Math.max(0,a.wallFlash-dt)
      let [x,z]=vector(a,hero)
      const d=dist(a,hero),boss=a.type==='boss',crab=a.type==='crab',size=boss?2.6:crab?1.4:.92
      if(boss){
        a.surge-=dt
        if(a.surge<=0){
          a.surge=a.stage2?4.3:6.1
          s.surges++
          s.fronts.push({...pos(a),from:a.id,age:0,r:0,done:false})
          event('surge',{...pos(a),kind:'boss'})
        }
      }
      if(a.alert<=0){
        a.dx=x;a.dz=z
        const goal=boss?6.9:crab?3.6:a.type==='wing'?5.1:7.25
        const speed=boss?2:crab?2.3:a.type==='wing'?3.35:2.35
        const approach=clamp((d-goal)*.86,-.75,1)*speed
        const side=a.spin*(d<9?1.28:.35)*(crab?.48:1)
        if(a.age>.35&&a.stun<=0){
          a.x+=(x*approach-z*side)*dt;a.z+=(z*approach+x*side)*dt
          a.cd-=dt
        }
        if(a.cd<=0&&d<16){
          a.alert=boss?.99:.79;a.tx=x;a.tz=z;a.warn=a.alert
          event('windup',{...pos(a),kind:a.type})
        }
      }else if(a.stun<=0){
        a.alert=Math.max(0,a.alert-dt)
        if(!a.alert)fireHazard(a)
      }
      if(d<size+1){
        a.x-=x*(size+1-d)*.19;a.z-=z*(size+1-d)*.19
      }
      for(const b of s.mobs)if(a!==b){
        const gap=dist(a,b),min=size+(b.type==='boss'?2.8:b.type==='crab'?1.28:.8)+.35
        if(gap<min){const u=vector(b,a);a.x+=u[0]*(min-gap)*.14;a.z+=u[1]*(min-gap)*.14}
      }
      a.x+=a.impX*dt;a.z+=a.impZ*dt;a.impX*=.89;a.impZ*=.89
      confine(a,boss?14.7:16.9)
    }
    surgeStep()
    for(const b of s.bullets){
      if(b.dead)continue
      b.x+=b.vx*dt;b.z+=b.vz*dt;b.age+=dt
      const d=dist(b,hero)
      if(hero.guard>0&&d<2.52){reflect(b);b.dead=true}
      else if(d<.84&&hero.dash<=0){impact(b,b.amount);b.dead=true}
      if(b.age>6||Math.hypot(b.x,b.z)>21)b.dead=true
    }
    s.mobs=s.mobs.filter(a=>a.hp>0)
    s.bullets=s.bullets.filter(b=>!b.dead)
    for(const item of s.drops){
      item.age+=dt
      const d=dist(item,hero),v=vector(item,hero)
      if(d<5.5){item.x+=v[0]*dt*9;item.z+=v[1]*dt*9}
      if(d<1){item.age=50;heal(7);s.bank=Math.min(100,s.bank+15);event('repair',pos(hero))}
    }
    s.drops=s.drops.filter(d=>d.age<15)
  }
  function step(input={}){
    if(!['fight','dock'].includes(s.phase))return
    s.elapsed+=dt
    if(s.freeze>0){s.freeze=Math.max(0,s.freeze-dt);return}
    s.time+=dt;s.local+=dt;s.comboTime=Math.max(0,s.comboTime-dt)
    if(!s.comboTime)s.combo=0
    s.shake*=.855;s.flash*=.86
    if(s.phase==='fight')schedule()
    heroStep(input)
    enemies()
    if(s.phase==='lost')return
    if(duel&&s.phase==='fight'&&!s.mobs.length){
      s.phase='won';s.bullets.length=0;s.fronts.length=0;s.focus=0;s.wasDown=false;hero.charge=hero.press=0
      s.score+=Math.floor(hero.hp*7+s.dodges*35+Math.max(0,38-s.elapsed)*17);event('won');return
    }
    if(!duel&&s.phase==='fight'&&!s.mobs.length&&s.next===stages[s.stage].length){
      s.phase='dock';s.bullets.length=0;s.fronts.length=0;s.focus=0
      s.wasDown=false;hero.charge=hero.press=0
      event('clear',{at:docks[s.stage]})
    }
    if(s.phase==='dock'){
      const d=dist(hero,docks[s.stage])
      s.progress=clamp(s.progress+dt*(d<2.75?1.45:-.57),0,1)
      if(s.progress>=1){
        s.beacons=s.stage+1;s.score+=450+Math.max(0,Math.round((32-s.local)*8))
        heal(15);s.phase=s.stage===2?'won':'upgrade'
        hero.charge=hero.press=0;s.wasDown=false
        event('dock',{...docks[s.stage]})
        if(s.phase==='won')event('won')
      }
    }
  }
  function choose(index){
    if(s.phase!=='upgrade'||![0,1].includes(index))return false
    s.perks.push(perks[s.stage*2+index].id)
    s.stage++;s.progress=0;s.local=0;s.next=0;s.phase='fight';hero.inv=.68
    hero.dashCD=hero.guardCD=hero.dash=hero.guard=hero.hover=hero.flight=0
    s.drops=[];s.combo=0
    event('wave',{stage:s.stage});schedule()
    return true
  }
  schedule()
  return {s,step,choose}
}
