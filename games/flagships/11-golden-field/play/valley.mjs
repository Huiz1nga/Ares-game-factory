// Low-resolution world coordinates. X east, Z south. Heights affect only projection.
export const squash=.70,TAU=Math.PI*2
export const cap=(n,a=0,b=1)=>Math.max(a,Math.min(n,b))
export const mix=(a,b,t)=>a+(b-a)*t
export function rng(seed){
  return ()=>{seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296}
}
export const river=z=>6.4-.385*z+1.06*Math.sin(.32*z+.31)+.31*Math.sin(.84*z+.54)
export const width=z=>1.44+.26*Math.sin(.47*z-.21)+.17*Math.sin(.84*z+.1)
export const inRiver=(x,z)=>Math.abs(x-river(z))<width(z)
export const heightOf=k=>k==='boss'?2.23:k==='rival'?1.58:k==='crab'?.72:k==='ray'?1.58:1.36
export function layout(){
  const random=rng(201375),items=[]
  const grow=(kind,x,z,scale=1)=>{
    items.push({kind,x,z,scale,variant:Math.floor(random()*1800),phase:random()*TAU})
  }
  const cluster=(x,z,count,spread,blush)=>{
    for(let i=0;i<count;i++){
      const phi=i*2.4+random()*.58,d=spread*Math.sqrt(i/count)
      const u=x+Math.sin(phi)*d,v=z+Math.cos(phi)*d
      if(Math.abs(river(v)-u)<width(v)+.62)continue
      const chance=random()
      const kind=i===0&&blush?'cherry':chance<(blush?.235:.07)?'cherry':chance<.76?'pine':chance>.905?'stone':'shrub'
      grow(kind,u,v,.58+random()*.53)
    }
  }
  for(let i=0;i<53;i++){
    const a=TAU*i/53,r=21.75+random()*1.93
    cluster(r*Math.sin(a),r*Math.cos(a),6,3.4,i%4===0)
  }
  for(let i=0;i<42;i++){
    const a=TAU*(i+.65)/42,r=27.7+random()*2.2
    cluster(r*Math.sin(a),r*Math.cos(a),8,4.4,i%4===1)
  }
  for(const [x,z,n,r,pink]of [
    [-12,1.6,7,2.5,1],[-8.9,-4.77,6,2.22,0],[-5.8,-5.1,4,1.36,1],[.6,-8.23,6,2.38,0],
    [4.1,-10.3,4,1.75,1],[13.1,-3.25,9,3.45,0],[12.8,4.8,6,2.87,1],[11.1,12.85,5,2,0],
    [4.1,14.32,6,1.96,1],[-2,14.31,6,2.5,0],[-8.6,12.85,8,2.45,1],[-14.3,8.02,6,2.75,0],
    [-13.8,-10.3,6,2.52,1],[-5.6,-14.12,7,2.65,0],[5.76,-15.1,5,2.5,1]
  ])cluster(x,z,n,r,pink)
  for(let i=0;i<244;i++){
    const z=random()*58-29,side=i%2?-1:1,atm=random()
    const x=river(z)+side*(width(z)+.14+(random()-.45)*.65)
    grow(atm>.944?'shrub':'stone',x,z,.175+random()**2*.43)
  }
  for(let i=0;i<85;i++){
    const x=random()*32-16,z=random()*31-15
    if(!inRiver(x,z)&&Math.hypot(x,z)>4.1)grow(i%5===0?'shrub':'stone',x,z,.13+random()**2*.41)
  }
  return items.sort((a,b)=>a.z-b.z)
}
export function shadowAtlas(items){
  const N=1024,k=N/80,mask=document.createElement('canvas');mask.width=mask.height=N
  const c=mask.getContext('2d')
  c.translate(N/2,N/2);c.scale(k,k);c.fillStyle='#fff'
  const dice=rng(104)
  function blob(x,z,u,v,angle,a){
    c.globalAlpha=a;c.beginPath();c.ellipse(x,z,u,v,angle,0,TAU);c.fill()
  }
  for(const {kind,x,z,scale:r} of items){
    let tall=kind==='pine'||kind==='cherry'
    const reach=(kind==='pine'?2.22:kind==='cherry'?1.4:kind==='stone'?.61:.69)*r
    blob(x+reach*.71,z+reach*.43,tall?reach*1.52:reach*1.77,tall?r*1.33:reach*.84,.62,.45)
    for(let i=0;i<(tall?14:3);i++){
      const m=dice()*TAU,d=reach*(.26+dice()*.73)
      blob(x+reach*.81+Math.cos(m)*d,z+reach*.63+Math.sin(m)*d*.82,reach*(.26+dice()*.56),reach*(.21+dice()*.35),m*.6,.25+dice()*.41)
    }
    blob(x,z,(tall?1.13:.67)*r,(tall?.8:.45)*r,.12,.83)
  }
  return mask
}
