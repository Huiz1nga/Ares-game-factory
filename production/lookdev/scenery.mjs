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
  if(p===palettes.ink) return inkLandscape(c,w,h,kind)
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

// 墨景「晴江」。与前景和动效分离，只在 renderer.size 创建背景缓存时运行。
// 以高 420 的画幅排景。山脊横向随画面伸缩，松枝、屋檐与日轮保持比例。
const inkBlack='#182122', inkWhite='#faf8ef'
let inkGrain
function inkPaper(c,w,h) {
  if(!inkGrain) {
    const n=256
    const paper=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(n,n):c.canvas?.ownerDocument?.createElement('canvas')
    if(!paper) return
    paper.width=paper.height=n
    const ctx=paper.getContext('2d'),r=random(5489),im=ctx.createImageData(n,n)
    for(let i=0;i<im.data.length;i+=4) {
      im.data[i]=im.data[i+1]=im.data[i+2]=r()>.45?255:24
      im.data[i+3]=r()*21
    }
    ctx.putImageData(im,0,0)
    // 短纤维有深有浅，少数长纤维沿斜向散开。
    for(let j=0;j<3;j++) {
      ctx.beginPath()
      for(let i=0;i<350;i++) {
        const x=r()*n,y=r()*n,a=r()*3.14,l=1.2+r()**4*10
        ctx.moveTo(x,y)
        ctx.lineTo(x+l*Math.cos(a),y+l*Math.sin(a)*.62)
      }
      ctx.strokeStyle=['#fffcef42','#5f573f23','#fffdfa42'][j]
      ctx.lineWidth=.42+r()*.34
      ctx.stroke()
    }
    inkGrain=paper
  }
  const grain=c.createPattern(inkGrain,'repeat')
  if(grain) {c.fillStyle=grain;c.fillRect(0,0,w,h)}
}

// 山脊分段皴裂。小断口留出毛边，主峰重心仍由构图锚点决定。
function inkRidge(w,profile,r,grain) {
  const points=[]
  function segment(x,y,u,v,depth=0) {
    const len=Math.max(u-x,Math.abs(v-y)*.42)
    if(len<2 || depth>10) {points.push([u,v]);return}
    const t=.41+r()*.18
    const nx=mix(x,u,t)+(r()-.5)*Math.min(6,Math.abs(v-y)*.29)
    const ny=mix(y,v,t)+(r()-.5)*grain*Math.pow(len,.61)
    segment(x,y,nx,ny,depth+1)
    segment(nx,ny,u,v,depth+1)
  }
  points.push([profile[0]*w,profile[1]])
  for(let i=2;i<profile.length;i+=2)segment(profile[i-2]*w,profile[i-1],profile[i]*w,profile[i+1])
  return points
}

// 一笔有实锋、散锋和断白，沿同一方向带出岩石的体积。
function inkDrag(c,x,y,dx,dy,size,bend) {
  c.moveTo(x-size*.49,y)
  c.lineTo(x+size*.31,y-size*.17)
  c.lineTo(x+dx*.28+bend+size*.38,y+dy*.25)
  c.lineTo(x+dx*.64+bend+size*.23,y+dy*.58)
  c.lineTo(x+dx,y+dy)
  c.lineTo(x+dx*.68+bend-size*.24,y+dy*.62)
  c.lineTo(x+dx*.25+bend-size*.52,y+dy*.31)
}
function inkMountain(c,w,r,profile,base,shade,texture,top) {
  // 竖幅留天光。缩短远山落差，陡峭的侧峰保留不规则岩面。
  const fall=Math.min(1,w/780)
  const relief=texture<.6?.53+.47*fall:.75+.25*fall
  const points=inkRidge(w,profile.map((val,i)=>i%2?mix(base,val,relief):val),r,texture>0?1.29:1.01)
  const step=Math.max(2,Math.round(points.length/180))
  c.save()
  c.beginPath()
  c.moveTo(points[0][0],base)
  for(const [x,y] of points)c.lineTo(x,y)
  c.lineTo(points.at(-1)[0],base)
  c.closePath()
  const wash=linear(c,0,top,0,base,[shade+'ed',shade+'b8',shade+'08'])
  c.fillStyle=wash
  c.fill()
  c.clip()
  if(texture>0) {
    // 浓淡墨先分阴阳，再叠细丝。靠山脚提亮，留雾气穿插。
    for(const [tone,width,opacity] of [
      ['#172124',21,.22],['#fdfcf3',13,.32],['#142022',4,.46],['#fffef7',1.4,.63],['#151d20',.95,.69]
    ]) {
      c.fillStyle=linear(c,0,top,0,base,[tone+'ff',tone+'ae',tone+'00'])
      c.globalAlpha=opacity*texture
      // 笔束分开着色，避免一次细分数百个交叉轮廓。
      for(let i=step;i<points.length-step;i+=step) {
        const [x,y]=points[i]
        const rise=points[i+step][1]-points[i-step][1]
        const dark=tone[1]==='1'
        if((dark?rise>0:rise<0)&&r()<.8)continue
        const L=(base-y)*(.21+.82*r())
        if(L<2)continue
        const dx=L*(-.39+Math.sin(x*.042)*.23+(r()-.5)*.21)
        const bend=(r()-.4)*.15*L
        c.beginPath()
        inkDrag(c,x,y-1,dx,L,width*(.12+r()),bend)
        if(width<3) {
          for(let k=0;k<2;k++) {
            const u=x+(r()-.5)*8
            inkDrag(c,u,y+r()*9,dx*.65,L*(.52+r()*.25),r()*.78,bend*.7)
          }
        }
        c.fill()
      }
    }
    // 松针状的苔点沿凸出的脊梁聚集。
    c.globalAlpha=.52*texture
    for(let i=0;i<points.length;i+=step*3) {
      if(r()<.57)continue
      const [x,y]=points[i]
      for(let j=0;j<6;j++)oval(c,x+(r()-.5)*12,y+r()*9,1+r()*1.6,.26+r()*.88,inkBlack,-.38)
    }
  }
  c.restore()
  if(texture>0) {
    c.strokeStyle='#17242986'
    c.lineWidth=.7
    c.beginPath()
    for(const [x,y] of points) {
      if(r()<.32)c.moveTo(x,y)
      else c.lineTo(x,y)
    }
    c.stroke()
  }
  return points
}

function inkMist(c,x,y,span,h,color) {
  c.save()
  c.translate(x,y)
  c.scale(span,h)
  const fog=c.createRadialGradient(0,0,0,0,0,1)
  fog.addColorStop(0,color+'df')
  fog.addColorStop(.68,color+'6b')
  fog.addColorStop(1,color+'00')
  c.fillStyle=fog
  c.fillRect(-1,-1,2,2)
  c.restore()
}

// 松干折而不断，枝端以不规则的几簇短针收笔。
function inkPine(c,x,y,h,lean,r,tone) {
  const trunk=t=>x+h*(lean*t+Math.sin(t*8)*.046)
  const size=h*.038
  c.beginPath()
  for(let i=0;i<=7;i++){
    const t=i/7
    c.lineTo(trunk(t)-size*(1-t),y-h*t)
  }
  for(let i=7;i>=0;i--){
    const t=i/7
    c.lineTo(trunk(t)+size*(1-t),y-h*t)
  }
  c.fillStyle=tone
  c.fill()
  c.strokeStyle=tone
  c.lineWidth=Math.max(.38,h*.011)
  c.beginPath()
  const count=h<20?4:h<46?6:11
  for(let i=0;i<count;i++) {
    const t=1-i/count*.68,a=i%2===0?1:-1
    const u=trunk(t),v=y-h*t
    const len=h*(.68+r()*.53)*(.08+(1-t)*.31)
    const bx=u+a*len,by=v-(.06+r()*.05)*h
    c.moveTo(u,v)
    c.lineTo(u+a*len*.65,v-h*.022)
    c.lineTo(bx,by)
    for(let j=-1;j<=1;j++) {
      const b=bx+j*h*.044,d=by+Math.abs(j)*h*.018+r()*h*.022
      c.moveTo(bx,by)
      c.lineTo(b,d)
      for(let q=0;q<(h>34?14:6);q++) {
        const k=r()-.5
        c.lineTo(b+k*h*.15,d-h*(.014+r()*.055)*(1-Math.abs(k)))
        c.lineTo(b+k*h*.09,d+h*.008)
      }
      c.lineTo(b,d)
    }
  }
  c.stroke()
}
function inkBank(c,w,r,profile,base,trees,shade) {
  const line=inkRidge(w,profile,r,1.04)
  c.beginPath()
  c.moveTo(line[0][0],base)
  for(const [x,y] of line)c.lineTo(x,y)
  c.lineTo(line.at(-1)[0],base)
  c.closePath()
  c.fillStyle=linear(c,0,base-60,0,base,[shade,shade,shade+'b7'])
  c.fill()
  for(let i=0;i<trees;i++) {
    const [x,y]=line[Math.floor(r()*line.length)]
    inkPine(c,x,y+2,(base-y)*(.08+r()*.48)+2,r()*.39-.17,r,shade)
  }
  c.fillStyle=inkWhite+'66'
  c.beginPath()
  for(let i=0;i<line.length;i+=3) {
    const [x,y]=line[i]
    inkDrag(c,x,y,(r()-.8)*14,(base-y)*r()*.88,r()*3+.25,r()*3)
  }
  c.fill()
}

function inkPavilion(c,x,y,k) {
  c.save()
  c.translate(x,y)
  c.scale(k,k)
  for(let i=0;i<3;i++) {
    const a=1-i*.15
    c.save()
    c.translate(0,-i*11)
    c.scale(a,1)
    c.fillStyle=inkBlack
    c.fillRect(-9,-10,18,11)
    c.fillStyle=i===1?'#b63825':'#e9e7d9'
    for(let j=-1;j<2;j++)c.fillRect(j*5-1.5,-8,3,6)
    c.fillStyle=inkBlack
    c.beginPath()
    c.moveTo(-17,-13)
    c.quadraticCurveTo(-13,-8,0,-20)
    c.quadraticCurveTo(13,-8,17,-13)
    c.lineTo(13,-9)
    c.quadraticCurveTo(0,-7,-13,-9)
    c.closePath()
    c.fill()
    c.restore()
  }
  path(c,[0,-40,0,-49],inkBlack,1.2)
  oval(c,0,-45,1.6,1.6,inkBlack)
  c.restore()
}
function inkLake(c,w,r,top) {
  c.fillStyle=linear(c,0,top,0,420,['#edf0eadd','#a4afac','#667674','#3e4b4b','#283637'])
  c.fillRect(0,top,w,421-top)
  // 两侧留山影，中间为航道的浅滩。碎墨随水距由细变粗。
  for(const side of [0,1]) {
    c.save()
    if(side){c.translate(w,0);c.scale(-1,1)}
    for(let i=0;i<320;i++) {
      const t=r()**1.25,x=w*(.28+r()*.12)*(1-t)*r(),y=top+(420-top)*t
      const spread=(r()*.04+.006)*w
      path(c,[x-spread,y,x+spread,y+.5,x-spread*.6,y+1.2+r()*5],i%4===0?'#ffffff16':'#0e202423')
    }
    c.restore()
  }
  for(let i=0;i<480;i++) {
    const t=r()**1.7,x=w*r(),y=mix(top,420,t),l=(r()**2*38+4)*(t+.42)
    const pigment=i%5<3?'#fcfcf148':'#0a1e2426'
    const thick=.3+t*r()*1.14
    path(c,[x-l,y,x+l,y+r()*.7,x-l*.44,y+thick],pigment)
  }
  for(let i=0;i<50;i++) {
    const x=r()*w,y=top+(r()-.5)*12
    path(c,[x,y,x+w*.12,y-.5,x+w*.3,y+1,x+w*.07,y+1],inkWhite+'94')
  }
}
function inkLandscape(c,width,height,kind) {
  const r=random(3917)
  const w=width*420/height,grid=kind==='grid',garden=kind==='garden'
  const narrow=w<545,water=garden?260:226
  const sunX=w*(garden?.365:grid?.125:.23)
  const sunY=grid&&narrow?22:garden?87:80
  const rad=grid&&narrow?13:Math.min(32,w*.061)
  c.save()
  c.scale(height/420,height/420)
  c.lineJoin='round'
  c.lineCap='round'
  c.fillStyle=linear(c,0,0,0,water,['#e8e7df','#f6f4ea','#fdfbf2','#eff0ea'])
  c.fillRect(0,0,w,420)
  inkMist(c,w*.66,0,w*.62,130,'#e3e5df')
  inkMist(c,w*.31,64,w*.38,120,'#fcfaf1')
  // 朱砂蘸色日轮，略带缺口。
  c.fillStyle=linear(c,0,sunY-rad,0,sunY+rad,['#b73222','#cc3c2b','#df6849'])
  c.beginPath()
  for(let i=0;i<148;i++) {
    const a=i/148*tau,l=rad*(.991+r()*.024)
    c.lineTo(sunX+l*Math.cos(a),sunY+l*Math.sin(a))
  }
  c.closePath()
  c.fill()
  for(let i=0;i<130;i++) {
    const a=r()*tau,l=rad*Math.sqrt(r())
    oval(c,sunX+l*Math.cos(a),sunY+l*Math.sin(a),r()*.92,r()*.58,i%2?'#fff3c337':'#7e1f1c38')
  }
  inkMist(c,sunX-rad,sunY+rad*.65,rad*3.1,rad*.22,inkWhite)
  inkMountain(c,w,r,[-.02,82,.05,63,.11,114,.14,97,.2,145,.31,125,.37,80,.416,107,.46,60,.49,89,.54,41,.575,63,.6,59,.69,126,.8,47,.96,76,1.04,121],196,'#a6aeaa',0,28)
  inkMist(c,w*.42,140,w*.55,48,inkWhite)
  inkMountain(c,w,r,[-.02,112,.07,140,.14,131,.23,181,.32,126,.34,148,.41,109,.48,151,.52,100,.545,86,.585,123,.65,80,.7,109,.83,123,.93,57,1.02,32],208,'#8b9390',.48,49)
  inkMist(c,w*.31,177,w*.53,37,inkWhite)
  // 右部主峰与次峰的山势相连，左面敞开，给光环和果园留白。
  inkMountain(c,w,r,[.36,222,.45,201,.49,165,.524,149,.55,155,.59,125,.603,98,.633,89,.645,61,.663,54,.679,87,.692,94,.708,56,.727,51,.739,29,.762,19,.777,38,.79,45,.802,84,.827,96,.842,119,.862,98,.881,82,.911,143,.97,111,1.02,147],235,'#475252',.94,16)
  inkMountain(c,w,r,[-.01,56,.031,70,.065,107,.09,98,.12,139,.145,151,.155,140,.17,142,.204,163,.232,169,.28,205,.47,232],233,'#505c5b',.91,58)
  inkMist(c,w*.66,184,w*.28,34,inkWhite)
  inkMist(c,w*.3,214,w*.4,30,inkWhite)
  for(let j=0;j<34;j++) {
    const x=r()*w,y=140+r()*74,l=w*(.04+r()*.22)
    path(c,[x-l,y,x+l*.21,y-2.3,x+l,y-.3,x-l*.14,y+1.1],inkWhite+'62')
  }
  const k=Math.min(1,w/650)
  const flockX=w*(garden?.483:grid?.23:.355)
  for(const [u,v,s] of [[0,0,1],[14,-9,.77],[31,-13,.62],[39,-23,.43],[-17,9,.62]]) {
    const x=flockX+u*k,y=(grid&&narrow?27:79)+v*k,z=s*(narrow?.72:1)
    c.beginPath()
    c.moveTo(x-8*z,y-2*z)
    c.quadraticCurveTo(x-3*z,y-3*z,x,y+1*z)
    c.quadraticCurveTo(x+1*z,y-3*z,x+7*z,y-6*z)
    c.quadraticCurveTo(x+2*z,y-2*z,x,y+3*z)
    c.fillStyle='#283332'
    c.fill()
  }
  inkLake(c,w,r,water)
  inkBank(c,w,r,[.54,water,.61,water-7,.665,water-23,.714,water-17,.77,water-42,.8,water-36,.85,water-14,.99,water-45,1.03,water-34],water,38,'#77817f')
  inkBank(c,w,r,[-.01,water-51,.074,water-28,.1,water-34,.142,water-20,.216,water-14,.269,water-4,.364,water+2],water+3,35,'#515e5b')
  inkMist(c,w*.47,water-7,w*.45,14,inkWhite)
  const bank=water+25
  inkBank(c,w,r,[.64,bank,.71,bank-8,.74,bank-8,.806,bank-34,.846,bank-49,.865,bank-48,.889,bank-31,.947,bank-73,1.03,bank-103],bank,36,'#2b3636')
  inkPavilion(c,w*.856,bank-47,Math.min(1.26,w/555))
  // 前岸苍松。主体止于画幅外侧，避开牌面、光环与进度提示。
  inkBank(c,w,r,[-.01,210,.035,231,.055,228,.077,247,.124,253,.146,266,.192,273,.253,282],282,16,'#222d2c')
  const t=Math.min(1,w/580)
  inkPine(c,w*.036,241,148*t,.38,r,'#172220')
  inkPine(c,w*.105,260,96*t,.17,r,'#1c2927')
  inkPine(c,w*.955,198,95*t,-.23,r,'#1c2927')
  inkPine(c,w*.97,199,71*t,.08,r,'#25312f')
  for(let i=0;i<50;i++) {
    const x=r()*w*.19+(i%2===0?.75*w:0)
    const y=(i%2===0?bank:282)+r()*9
    path(c,[x-26,y,x+21,y-.38,x+9,y+1.3],i%3===1?'#f6f7ef88':'#18232275')
  }
  inkPaper(c,w,420)
  c.restore()
}
