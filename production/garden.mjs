import {fruit} from './rules.mjs'
import {oval,box,path,label,glow,linear,random,tau} from './scenery.mjs'

const pigments=[
  ['#ffb98e','#f85154','#9c163d'],
  ['#fff5a1','#d2df5e','#63964c'],
  ['#e6bbff','#a96af1','#4b2f8d']
]

function leaf(c,x,y,angle,size,color) {
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.scale(size,size)
  c.fillStyle=color
  c.beginPath()
  c.moveTo(0,0)
  c.quadraticCurveTo(5,-9,19,-3)
  c.quadraticCurveTo(9,7,0,0)
  c.fill()
  path(c,[0,0,14,-2],'#fff1ac55',.8)
  c.restore()
}
function produce(c,x,y,i,angle,size) {
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.scale(size,size)
  const colors=pigments[i]
  const skin=linear(c,-10,-14,10,15,colors)
  c.fillStyle=skin
  c.beginPath()
  if(i===0) {
    c.moveTo(-1,-12)
    c.bezierCurveTo(-26,-19,-11,14,0,15)
    c.bezierCurveTo(9,15,28,-18,-1,-12)
    c.fill()
    for(let j=0;j<9;j++) oval(c,Math.sin(j*3.81)*(10-j*.64),j*2.36-8,.78,1.5,'#ffe8a3',.15)
    oval(c,-8,-8,3.8,1.5,'#fff5e596',-.56)
  } else if(i===1) {
    c.moveTo(0,-16)
    c.bezierCurveTo(-8,-16,-5,-9,-11,-2)
    c.bezierCurveTo(-22,21,20,21,11,-2)
    c.bezierCurveTo(5,-9,8,-16,0,-16)
    c.fill()
    oval(c,-8,1,2.7,5,'#fffde898',.57)
  } else {
    for(const [a,b] of [[-6,-9],[6,-9],[1,11],[-5,5],[6,4],[-9,-3],[10,-4],[1,-4],[1,3]]) {
      oval(c,a,b,5.7,6,linear(c,a-4,b-5,a+4,b+5,colors))
      oval(c,a-2,b-2,1.6,1.1,'#fff9fa91',-.6)
    }
  }
  path(c,[0,-11,1,-18,4,-21],'#59442c',2)
  leaf(c,0,-13,-2.52,.7,'#286047')
  leaf(c,0,-13,-.2,.74,'#67a947')
  if(i===0) leaf(c,0,-12,1.25,.5,'#4f942e')
  c.restore()
}

export function stand(w,h,index) {
  const step=Math.min(w*.317,h*.61)
  return [w/2+step*(index-1),h*.681,step/112]
}

export function orchard(c,w,h,p) {
  const rand=random(360)
  const top=h*.68
  // 台面木纹与黄铜镶边
  c.fillStyle=linear(c,0,top,0,h,[p.low,'#624238','#382935',p.deep])
  c.fillRect(0,top,w,h-top)
  for(let i=0;i<18;i++) {
    const x=i/17*w
    path(c,[x,top,x*1.4-w*.2,h],p.deep+'96',2)
  }
  for(let i=0;i<250;i++) {
    const x=rand()*w,y=top+rand()*.32*h
    oval(c,x,y,rand()*25,.7,'#ffdc951a')
  }
  for(let side=0;side<2;side++) {
    c.save()
    if(side) {c.translate(w,0);c.scale(-1,1)}
    const k=Math.min(h/300,w/310)
    c.scale(k,k)
    path(c,[7,0,9,top/k],p.deep,9)
    for(let j=0;j<90;j++) {
      const y=rand()*top/k,x=rand()*(51+Math.cos(y*.033)*33)
      if (y>70 && y<150 && x>19) continue
      leaf(c,x,y,rand()*tau,rand()*1.55+.6,[p.low,p.leaf,p.deep,p.mid][j%4])
    }
    c.restore()
  }
  for(let i=0;i<2;i++) {
    const a=w*i,b=w*(.34+.32*i)
    c.beginPath()
    c.moveTo(a,18)
    c.quadraticCurveTo((a+b)/2,h*.33,b,-5)
    c.strokeStyle=p.deep
    c.lineWidth=1.8
    c.stroke()
    for(let j=1;j<=5;j++) {
      const u=j/6,x=a+u*(b-a),y=18*(1-u)**2+2*u*(1-u)*h*.33-5*u*u
      path(c,[x,y,x,y+10],p.deep,1.2)
      glow(c,x,y+11,19,p.gold,.6)
      oval(c,x,y+11,3.6,5,p.gold)
      oval(c,x,y+11,2,3,p.light)
    }
  }
  for(let i=0;i<3;i++) {
    const [x,y,k]=stand(w,h,i)
    c.save()
    c.translate(x,y)
    c.scale(k,k)
    oval(c,0,20,57,10,'#10082093')
    // 编筐与鲜果堆
    oval(c,0,-9,50,16,'#583044')
    for(let j=0;j<22;j++) leaf(c,(rand()-.5)*78,-15-rand()*29,rand()*tau,1.4,j%2?p.leaf:p.low)
    for(const [dx,dy] of [[0,-47],[-19,-35],[22,-32],[0,-23],[-33,-15],[34,-14],[-11,-11],[12,-10]]) {
      produce(c,dx,dy,i,(rand()-.5)*1.1,.92+rand()*.18)
    }
    path(c,[-49,-9,49,-9,41,22,-41,22],linear(c,-49,0,49,0,['#6e3c35','#cf8145','#ffd489','#b26939','#5f3632']))
    for(let j=-4;j<=4;j++) path(c,[j*11,-8,j*9.5,21],'#682e26ac',1)
    for(let j=0;j<5;j++) box(c,-47+j,-5+j*5,94-2*j,2,1,'#71362e70')
    box(c,-51,-12,102,6,3,linear(c,0,-12,0,-6,['#ffdc96','#9e522d']))
    box(c,-43,18,86,5,2,'#713927')
    c.restore()
  }
}

export function drawGarden(c,w,h,s,p,fx) {
  for(let i=0;i<3;i++) {
    const [x,y,k]=stand(w,h,i)
    const active=fx.action===['berry','pear','grape'][i] && fx.event==='pick'
    const extra=s.basket[i]>s.order[i]
    const match=s.basket[i]===s.order[i] && s.order[i]>0
    const color=extra?'#ffac92':match?p.shine:p.light
    const size=Math.max(12,Math.min(18,k*14,w*.041))
    const dy=Math.min(h*.915,y+k*43)
    if(active && fx.progress<1) {
      const z=fx.progress
      glow(c,x,y-k*34,56*k,p.gold,1-z)
      c.save()
      c.globalAlpha=1-z*z
      produce(c,x,y-k*34-Math.sin(z*2.3)*45*k,i,z*.42,k*(1+z*.85))
      c.restore()
    }
    box(c,x-size*3.23,dy-size*.94,size*6.46,size*1.88,8,p.deep+'e8')
    label(c,fruit[i]+' '+s.basket[i]+'/'+s.order[i],x,dy,size,color)
    if(match) {
      const u=x+size*2.94,v=dy-size*.92
      oval(c,u,v,8,8,p.shine)
      path(c,[u-4,v,u-1,v+3,u+4,v-3],p.deep,2)
    }
    if(s.basket[i]) {
      box(c,x-13*k,y-k*7,26*k,23*k,5*k,p.deep)
      label(c,'×'+s.basket[i],x,y+5*k,Math.max(12,k*13),color)
    }
  }
}
