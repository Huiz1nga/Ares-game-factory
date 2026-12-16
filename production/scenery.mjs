// 所有图形、纹理和动效由本地几何绘制，不读文件或网络。
export const palettes = {
  dusk: {sky:['#10183d','#375681','#ee9982'],sun:'#ffeabc',mist:'#bbbaff',far:'#665780',mid:'#353e66',
    low:'#132a45',water:'#14314d',deep:'#0b192c',shine:'#80f5db',light:'#fff6df',hot:'#ff946e',gold:'#ffcf72',leaf:'#259687'},
  mint: {sky:['#57bfca','#afede2','#fff4ba'],sun:'#fffbd5',mist:'#fffbd1',far:'#77bcb2',mid:'#429292',
    low:'#23575d',water:'#22787c',deep:'#0e383d',shine:'#a8ffcd',light:'#ffffe7',hot:'#ff8662',gold:'#ffdd82',leaf:'#61b65a'},
  neon: {sky:['#110f38','#5f258b','#ff5996'],sun:'#ffbc85',mist:'#fe80e1',far:'#8e419b',mid:'#4c2876',
    low:'#241254',water:'#262469',deep:'#100e35',shine:'#4cf8ff',light:'#fff4ff',hot:'#ff5fbb',gold:'#fbe766',leaf:'#329fc1'},
  ink: {sky:['#d4cab5','#f2ead9','#fff8eb'],sun:'#c5442a',mist:'#fff9e9',far:'#acafa8',mid:'#75807f',
    low:'#39474b',water:'#687779',deep:'#19292e',shine:'#ffb190',light:'#fff7e1',hot:'#ee6743',gold:'#f7cb7c',leaf:'#657c61'}
}
export const tau = Math.PI*2
export const mix = (a,b,t)=>a+(b-a)*t
export function linear(c,x,y,u,v,colors) {
  const g=c.createLinearGradient(x,y,u,v)
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
  return g
}
export function glow(c,x,y,r,color,alpha=1) {
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color)
  g.addColorStop(1,color+'00')
  c.save()
  c.globalAlpha*=alpha
  c.fillStyle=g
  c.fillRect(x-r,y-r,r*2,r*2)
  c.restore()
}
export function oval(c,x,y,w,h,color,angle=0) {
  c.fillStyle=color
  c.beginPath()
  c.ellipse(x,y,w,h,angle,0,tau)
  c.fill()
}
export function box(c,x,y,w,h,r,color) {
  c.fillStyle=color
  c.beginPath()
  c.roundRect(x,y,w,h,r)
  c.fill()
}
export function path(c,points,color,width=0) {
  c.beginPath()
  c.moveTo(points[0],points[1])
  for(let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1])
  if(width) {
    c.lineWidth=width
    c.strokeStyle=color
    c.stroke()
  } else {
    c.fillStyle=color
    c.closePath()
    c.fill()
  }
}
export function label(c,value,x,y,size,color,weight=700) {
  c.font=weight+' '+size+'px system-ui,"Microsoft YaHei",sans-serif'
  c.textAlign='center'
  c.textBaseline='middle'
  c.fillStyle=color
  c.fillText(value,x,y)
}
export function star(c,x,y,r,color) {
  const k=r*.23
  path(c,[x,y-r,x+k,y-k,x+r*.78,y,x+k,y+k,x,y+r,x-k,y+k,x-r*.78,y,x-k,y-k],color)
}
export function random(seed=31) {
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
function pine(c,x,y,h,color) {
  c.fillStyle=color
  c.fillRect(x-h*.025,y-h*.58,h*.05,h*.6)
  for(let i=1;i<=4;i++) {
    const r=h*(.06+i*.039),t=y-h+i*h*.18
    path(c,[x,t-.21*h,x-r,t+.15*h,x,t+.1*h,x+r,t+.15*h],color)
  }
}
function mountain(c,x,y,w,h,col,light,rand) {
  let ridge=[x-w,y]
  for(let i=1;i<25;i++) {
    const t=i/24
    ridge.push(x-w+t*w*2,y-h*(Math.sin(Math.PI*t)**1.8*(.88+rand()*.17)+.05*rand()))
  }
  path(c,ridge,col)
  path(c,[...ridge.slice(0,26),x-w*.18,y-h*.5,x-w*.07,y-h*.55,x-w*.26,y-h*.29,x-w*.32,y-h*.33,x-w*.44,y-h*.14],light+'24')
  for(let i=1;i<21;i+=3) {
    const u=ridge[i*2],v=ridge[i*2+1]
    path(c,[u,v,u-w*.05,y,u+w*.17,y],light+'09')
  }
}
function tower(c,x,y,size,p,lit) {
  c.save()
  c.translate(x,y)
  c.scale(size,size)
  path(c,[-9,0,-5,-38,5,-38,9,0],p.low)
  path(c,[-9,0,-5,-38,0,-38,-2,0],p.mid)
  box(c,-8,-41,16,4,1,p.deep)
  box(c,-5,-50,10,9,1,p.low)
  box(c,-3,-49,6,7,1,p.gold)
  path(c,[-9,-49,0,-57,9,-49],p.deep)
  path(c,[0,-57,0,-64],p.deep,1)
  path(c,[0,-64,10,-62,0,-59],p.hot)
  for(let i=0;i<3;i++) box(c,-1,-33+i*9,2,4,1,p.gold)
  if(lit) {
    glow(c,0,-45,21,p.gold,.68)
    path(c,[2,-47,95,-69,95,-32,2,-43],linear(c,2,0,95,0,[p.gold+'55',p.gold+'00']))
  }
  c.restore()
}

// 远近山脊、倒影及建筑在尺寸改变时重新绘制并缓存。
export function landscape(c,w,h,p,kind) {
  const rand=random(91), ink=p===palettes.ink, neon=p===palettes.neon
  const garden=kind==='garden'
  const floor=h*(garden?.62:.53)
  const sunX=w*(garden?.73:.23),sunY=h*.255,r=Math.min(h*.117,w*.119)
  c.fillStyle=linear(c,0,0,0,floor,p.sky)
  c.fillRect(0,0,w,h)
  if(!ink && p!==palettes.mint) {
    for(let i=0;i<w*.18;i++) {
      const x=rand()*w,y=rand()*floor*.65
      if (i%9===0) star(c,x,y,1+rand()*2,p.light+'aa')
      else oval(c,x,y,.8,.8,p.light+'99')
    }
    for(let i=0;i<80;i++) {
      const y0=h*(i/740-.045)
      c.beginPath()
      c.moveTo(0,h*.18+y0)
      c.bezierCurveTo(w*.38,h*.58+y0,w*.64,h*-.08+y0,w,h*.04+y0)
      c.strokeStyle=p.shine+ (i>70?'0c':'04')
      c.lineWidth=1.3
      c.stroke()
    }
  }
  glow(c,sunX,sunY,r*2.45,p.sun,ink?.19:.42)
  oval(c,sunX,sunY,r,r,p.sun)
  if(neon) {
    c.save()
    c.clip()
    c.fillStyle=p.sky[1]
    for(let i=0;i<6;i++) c.fillRect(sunX-r,sunY+i*r/6,r*2,1+i*.85)
    c.restore()
  }
  for (let i=0;i<30;i++) {
    const x=rand()*w,y=(.32+rand()*.6)*floor,l=rand()*w*.21
    oval(c,x,y,l,rand()*1.4+.6,p.mist+'55')
  }
  for(let i=-1;i<9;i++) mountain(c,i*w/7,floor,w*.21,h*(.12+rand()*.19),p.far,p.mist,rand)
  for(let i=-1;i<6;i++) mountain(c,i*w/5,floor,w*.27,h*(.06+rand()*.16),p.mid,p.mist,rand)
  for(let side=0;side<2;side++) {
    c.save()
    if(side) {c.translate(w,0);c.scale(-1,1)}
    for(let i=0;i<60;i++) {
      const x=w*.3*rand()
      const elevation=(1-x/(w*.3))**1.2
      pine(c,x,floor,(rand()*.13+.05)*h*elevation+1,p.low)
    }
    path(c,[0,floor,0,floor-.098*h,w*.11,floor-.073*h,w*.17,floor-.029*h,w*.29,floor],p.low)
    if(side && !garden) tower(c,w*.105,floor-h*.065,h/340,p,true)
    c.restore()
  }
  c.fillStyle=linear(c,0,floor,0,h,[p.water,p.deep])
  c.fillRect(0,floor,w,h-floor)
  for(let i=0;i<w*1.25;i++) {
    const t=rand(),x=w*rand(),y=mix(floor,h,t*t),l=rand()*(2+t*20)+1
    const lit=Math.abs(x-sunX)<(rand()+.3)*r*(.15+t)
    oval(c,x,y,l,.3+t*.58,lit?p.sun+'88':p.mist+'29')
  }
  for(let i=0;i<6;i++) {
    const x=w*(.59+rand()*.25),y=h*(.15+rand()*.13),k=rand()*3+1.7
    path(c,[x-k,y-k/2,x,y,x+k,y-k*.75],p.low+'db',1)
  }
  // 细微纸纹与暗角
  for(let i=0;i<w*h*.043;i++) {
    c.fillStyle=i%2?'#ffffff11':'#110c1e10'
    c.fillRect(rand()*w,rand()*h,1,1)
  }
  const veil=linear(c,0,0,w,0,[p.deep+'3d',p.deep+'00',p.deep+'00',p.deep+'3d'])
  c.fillStyle=veil
  c.fillRect(0,0,w,h)
}
