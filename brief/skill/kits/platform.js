// Axis-aligned platformer. Units are world pixels, seconds, and a foot-centre origin.
;(() => {
  const {check,clamp}=globalThis.ZC
  const validPoint=r=>r&&Number.isFinite(r.x)&&Number.isFinite(r.y)
  const validRect=r=>validPoint(r)&&[r.w,r.h].every(n=>Number.isFinite(n)&&n>0)
  const overlaps=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y
  function platform(opts) {
    let {start,solids,exit,items=[],hazards=[],flags=[],width,killY,
      body={w:26,h:40},gravity=1750,speed=265,jumpSpeed=625,accel=2200,brake=2700,
      coyote=0.105,buffer=0.14,lives=0,required=items.length,keepItems=true}=structuredClone(opts)
    check(validPoint(start)&&validRect(exit)&&Array.isArray(solids)&&solids.length,'spawn, exit or platforms')
    check([solids,hazards,flags,items].every(a=>Array.isArray(a)&&a.every(validRect)),'invalid rectangle')
    check(solids.every(a=>a.bounce==null||(Number.isFinite(a.bounce)&&a.bounce>0&&a.bounce<=4000)),'invalid spring speed')
    check([width,body.w,body.h,gravity,speed,jumpSpeed,accel,brake].every(n=>Number.isFinite(n)&&n>0)&&width>=body.w&&Number.isFinite(killY),'platform dimensions or tuning')
    check([coyote,buffer].every(n=>Number.isFinite(n)&&n>=0&&n<1)&&Number.isSafeInteger(lives)&&lives>=0,'platform limits')
    check(Number.isInteger(required)&&required>=0&&required<=items.length,'collectible quota')
    const dt=1/120,r=body.w/2,h=body.h,eps=1e-6
    const hull=p=>({x:p.x-r,y:p.y-h,w:body.w,h})
    const spans=(p,a)=>p.x+r>a.x+eps&&p.x-r<a.x+a.w-eps
    const safe=p=>p.x>=r&&p.x<=width-r&&p.y<killY&&!hazards.some(a=>overlaps(hull(p),a))&&!solids.some(a=>!a.oneWay&&overlaps(hull(p),a))
    const floor=p=>solids.some(a=>spans(p,a)&&Math.abs(p.y-a.y)<eps)
    check(safe(start),'unsafe spawn')
    check(!overlaps(hull(start),exit),'spawn on exit')
    let p,mark,stored,clock,prevJump,grace,queued,pending,atDoor,sprung
    function spawn() {
      Object.assign(p,{x:mark.x,y:mark.y,vx:0,vy:0,grounded:floor(mark)})
      grace=p.grounded?coyote:0
      queued=0; pending=false; atDoor=false; sprung=false
    }
    function reset(){
      p={status:'playing',collected:[],deaths:0,checkpoint:-1,time:0,facing:1}
      stored=[];mark=start;prevJump=false;clock=0;spawn()
      return state()
    }
    function state(){
      return {...p,collected:p.collected.slice(),required,lives:lives?Math.max(0,lives-p.deaths):null,respawn:{...mark},rect:hull(p)}
    }
    function tick(axis,jump,events) {
      if(p.status!=='playing')return
      p.time+=dt
      const event=(type,detail={})=>events.push({type,x:p.x,y:p.y,...detail})
      if (p.grounded) grace=coyote
      if ((pending||queued>0)&&(grace>0||p.grounded)) {
        p.vy=-jumpSpeed;grace=0;queued=0;p.grounded=false;event('jump')
      }
      pending=false
      if (!sprung&&!jump&&p.vy < -jumpSpeed*0.45) p.vy=-jumpSpeed*0.45
      const rate=(axis?accel:brake)*dt
      p.vx+=clamp(axis*speed-p.vx,-rate,rate)
      if(axis)p.facing=Math.sign(axis)
      const desired=p.x+p.vx*dt
      let nx=clamp(desired,r,width-r)
      for (const a of solids) {
        if (a.oneWay||p.y<=a.y+eps||p.y-h>=a.y+a.h-eps)continue
        if(p.x+r<=a.x+eps&&nx+r>a.x)nx=Math.min(nx,a.x-r)
        if(p.x-r>=a.x+a.w-eps&&nx-r<a.x+a.w)nx=Math.max(nx,a.x+a.w+r)
      }
      if (Math.abs(nx-desired)>eps)p.vx=0
      p.x=nx
      p.vy=Math.min(p.vy+gravity*dt,Math.max(1000,jumpSpeed*1.8))
      let ny=p.y+p.vy*dt, ground=false, bump=false
      for (const a of solids) {
        if(!spans(p,a))continue
        if(p.vy>=0&&p.y<=a.y+eps&&ny>=a.y) {ny=a.y;ground=true}
        if(!a.oneWay&&p.vy<0&&p.y-h>=a.y+a.h-eps&&ny-h<=a.y+a.h) {ny=a.y+a.h+h;bump=true}
      }
      p.y=ny
      const landed=ground&&!p.grounded
      if (landed)event('land',{impact:p.vy})
      if (bump)event('bump')
      if(ground||bump)p.vy=0
      if(p.vy>=0)sprung=false
      if(landed){
        const i=solids.findIndex(a=>a.bounce&&spans(p,a)&&Math.abs(a.y-p.y)<eps)
        if(i>=0){
          p.vy=-solids[i].bounce;ground=false;sprung=true;grace=0;queued=0
          event('bounce',{index:i,speed:-p.vy})
        }
      }
      p.grounded=ground
      if(!ground)grace=Math.max(0,grace-dt)
      queued=Math.max(0,queued-dt)
      const rect=hull(p)
      if(p.y>=killY||hazards.some(a=>overlaps(rect,a))){
        p.deaths++;event('fall')
        if (lives&&p.deaths>=lives){p.status='lost';event('lost');return}
        if(!keepItems)p.collected=stored.slice()
        spawn();event('respawn');return
      }
      for(const [index,item] of items.entries())if(!p.collected.includes(index)&&overlaps(rect,item)){
        p.collected.push(index);event('item',{index})
      }
      for(const [index,a] of flags.entries()){
        if(index<=p.checkpoint||!overlaps(rect,a)||!ground)continue
        const spot=a.spawn||{x:p.x,y:p.y}
        if(!validPoint(spot)||!safe(spot)||!floor(spot))continue
        mark={x:spot.x,y:spot.y};p.checkpoint=index;stored=p.collected.slice()
        event('flag',{index})
      }
      const door=overlaps(rect,exit)
      if(door&&p.collected.length>=required){p.status='won';event('won')}
      else if (door&&!atDoor)event('locked',{missing:required-p.collected.length})
      atDoor=door
    }
    function step(seconds, controls={}) {
      const {axis=0,jump=false,press=false}=controls
      check(Number.isFinite(seconds)&&seconds>=0&&Number.isFinite(axis),'invalid frame')
      const events=[]
      if(p.status!=='playing')return events
      if(press||jump&&!prevJump){queued=buffer;pending=true}
      prevJump=jump
      clock+=Math.min(seconds,0.25)
      while(clock+1e-10>=dt){clock-=dt;tick(clamp(axis,-1,1),!!jump,events)}
      return events
    }
    reset()
    return Object.freeze({state,step,reset})
  }
  globalThis.ZC.platform=platform
})()
