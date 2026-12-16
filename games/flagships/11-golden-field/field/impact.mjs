// Screen-space facets follow the world positions of the two combatants.
// A seed belongs to a single shard throughout its lifetime, including its fade.
import {cap,rng,TAU} from '../play/valley.mjs'
import {aura} from '../play/pixel.mjs'
const {sin,cos,atan2,max,min,abs,PI}=Math
function facet(g,x,y,r,a,s,fill,stroke){
 const u=cos(a)*r,v=sin(a)*r
 g.beginPath();g.moveTo(x+u,y+v)
 g.lineTo(x-.34*u+v*s,y-.34*v-u*s);g.lineTo(x-u,y-v)
 if(s>.4)g.lineTo(x-.12*u-v*s*.7,y-.12*v+u*s*.7)
 g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=stroke;g.lineWidth=1;g.stroke()
}
function remnant(g,k,x,y,angle,t,fade,reduce){
 g.save();g.translate(x,y);g.rotate(angle)
 const rand=rng(719),pulse=cap(1-abs(t-.65)*6),breaking=cap((t-.77)/.50)
 const radius=2.26+.09*pulse+.18*breaking
 const dx=-.31,alpha=cap(fade)*(reduce?.72:1)
 // The honeycomb curves away from the camera. The outer shell fractures first.
 for(let j=-5;j<=5;j++)for(let i=-1;i<=2;i++){
  let v=(j+(i&1)*.5)*.415
  if(v*v+(i-.25)**2*.206>3.99)continue
  const seed=rand(),spin=rand()*6-3,life=rand(),side=v<0?-1:1
  const drift=cap((breaking-.68*life-.09*(2-abs(v)))*2.18)
  const cx=dx+Math.sqrt(radius**2-v*v)+i*.176
  g.globalAlpha=alpha*cap((1-drift)*2.3)
  g.beginPath()
  for(let n=0;n<6;n++){
   const b=n*PI/3+drift*spin
   const ly=v+.238*sin(b)
   const lx=cx+.238*cos(b)*(.53+drift*.4)-(ly-v)*v*.59
   g.lineTo(k*(lx+drift*(.41+seed*.94)),k*(ly+drift*side*life*1.42+drift*drift*.35))
  }
  g.closePath()
  g.fillStyle=seed>.71?'#95eeff34':'#5ba8f11a';g.fill()
  g.strokeStyle=seed>.45?'#d7fbff':'#62ceff';g.lineWidth=k*(.012+.011*seed);g.stroke()
 }
 g.globalAlpha=alpha*(1-breaking*.66)
 for(const side of [-1,1]){
  for(const [off,width,col] of [[.017,.125,'#56beff35'],[.02,.043,'#c5f9ff'],[-.063,.019,'#67dfff']]){
   g.beginPath();g.arc(dx*k,0,k*(radius+off),side*.036,side*(1.088-.46*breaking),side<0)
   g.strokeStyle=col;g.lineWidth=max(.84,k*width);g.stroke()
  }
  const theta=side*(1.088-.46*breaking)
  aura(g,k*(dx+cos(theta)*radius),k*sin(theta)*radius,k*.44,'#43d9ff',.77)
 }
 aura(g,k*(dx+radius),0,k*(.59+pulse*.4),'#92faff',.47)
 g.restore()
}
export function shear(g,k,x,y,u,sign,line,reduce){
 const v=cap((u-.53)/.17)
 const a=-.56*sign,dx=k*14*cos(a),dy=k*14*sin(a)
 g.save();g.globalAlpha=(1-v*.68)*(reduce?.48:1)
 for(const [sz,c] of [[.19,'#fa663372'],[.074,'#ffb46b'],[.034,'#fffdee']]){
  line(x-dx,y-dy,x+dx,y+dy,max(1,sz*k*(1-v*.55)),c)
 }
 g.restore()
}
export function exchange(g,pos,k,c,reduce,line){
 const u=c.age,m=c.m
 const [X,Y]=pos(m,m.kind==='tank'?1.14:1.94)
 const [px,py]=pos({x:c.tx,z:c.tz},1.94)
 if(u<.20){
  const [bx,by]=pos(c,1.93)
  remnant(g,k,bx,by,atan2(Y-by,X-bx),0,cap((.20-u)*12.4),reduce)
 }
 if(u>.164){
  remnant(g,k,px,py,atan2(py-Y,px-X),u,cap((u-.164)*15.5)*cap((1.25-u)*6.8),reduce)
 }
 if(u<.53)return
 if(u<.70)shear(g,k,X,Y,u,c.tilt,line,reduce)
 const seed=rng(m.id*157+853),age=u-.53,fade=cap((1.26-u)*5)
 g.save()
 const gain=fade*(reduce?.61:1)
 g.globalAlpha=gain
 aura(g,X,Y,k*(1.59+age),'#ffbd52',cap(1.03-2*age)*.76)
 for(let i=0;i<88;i++){
  const side=i&1?1:-1,bias=seed(),speed=seed(),delay=seed()*.138,lifetime=.33+.382*seed()
  const theta=i<37?-.56*c.tilt+side*PI*.5+(bias-.5)*1.17:bias*TAU
  const phase=cap((age-delay)/lifetime)
  if(phase<=0||phase>=1)continue
  const r=k*((.36+speed*1.05)+(1-(1-phase)**3)*(.42+speed*2.42))
  const dx=cos(theta),dy=sin(theta)
  const x=X+r*dx,y=Y+r*dy*.85+k*.62*phase**2
  const n=k*(.037+speed*.082)*(1-.39*phase)
  const cold=i%3===0
  const col=cold?'#adf6ff':i%2?'#fff3ca':'#ffbb57'
  g.globalAlpha=gain*cap(phase*11)*cap((1-phase)*2.4)
  if(i%5===1){
   line(x-n*1.73,y,x+n*1.73,y,1.3,col);line(x,y-n*1.73,x,y+n*1.73,1.2,'#fffbea')
   aura(g,x,y,n*4.7,col,.78)
  }else if(i%3===1){
   line(x,y,x+dx*k*.64*(1-phase),y+dy*k*.49*(1-phase),1.64,col)
  }else{
   facet(g,x,y,n*1.48,theta+side*phase*5,.32+.42*bias,cold?'#4faafca6':'#ffad44bb',col)
   if(i%2===0)aura(g,x,y,n*3.9,col,.51)
  }
 }
 g.restore()
}
export function shock(g,pos,k,e,u,reduce,line){
 const [x,y]=pos(e,e.y),[gx,gy]=pos(e)
 const r=k*e.k,theta=atan2(.6*cos(e.a),sin(e.a)),f=1-(1-u)**3
 const rng1=rng(e.seed)
 g.save()
 const alpha=cap((1-u)*1.45)*(reduce?.49:.96)
 g.globalAlpha=alpha
 for(const sign of [-1,1]){
  g.beginPath()
  g.ellipse(gx,gy,r*(.32+f*2.57),r*(.19+f*1.5),0,sign*.24,sign*2.93,sign<0)
  g.lineWidth=max(.72,2*(1-u));g.strokeStyle='#ffe9afad';g.stroke()
 }
 for(let j=0;j<37;j++){
  const a=theta+(rng1()-.5)*2.41,dx=cos(a),dy=sin(a)*.85
  const l=r*(.14+f*(1.26+rng1()*2.03)),speed=rng1()
  const sx=x+dx*l,sy=y+dy*l+r*u*(u-.51)
  const col=j%3?'#fff5b3':'#baffff'
  if(j%2===0){
   line(sx,sy,sx-dx*r*(1-u)*.69,sy-dy*r*(1-u)*.69,max(.73,speed*2.6),col)
  }else facet(g,sx,sy,r*(.039+.067*speed)*(1-u*.68),a+u*3,.43,'#ff9938bd',col)
 }
 aura(g,x,y,r*1.5,'#ff9138',.48*(1-u))
 g.restore()
}

// The load at first contact and wake of the vault use two clocks. Holding the
// shield only extends the first phase. Each echo uses sampled articulated joints.
export function resonance(g,pos,k,c,reduce,line){
 const u=c.age
 g.save()
 if(u<.189){
  const [bx,by]=pos(c,1.88),[X,Y]=pos(c.m,1.89)
  const x=bx+(X-bx)*.61,y=by+(Y-by)*.61
  const a=atan2(Y-by,X-bx),f=cap(c.held*2),rand=rng(734)
  const t=c.clock
  g.globalAlpha=cap((.189-u)*10.5)*cap(t*14)*(reduce?.4:1)
  g.save();g.translate(x,y);g.rotate(a)
  const r=k*(2.23-.12*f+.023*sin(t*32))
  for(let j=0;j<3;j++){
   g.beginPath()
   g.arc(-r,0,r+j*k*.064,-1.03+.05*j,1.03-.05*j)
   g.strokeStyle=['#e2fcff','#78d7ff94','#dcfbff53'][j];g.lineWidth=[2.5,6,1][j];g.stroke()
  }
  for(let j=0;j<56;j++){
   const phase=(t*(1.7+rand())+rand())%1
   const theta=(j%2?1:-1)*(.14+1.12*phase)
   const d=r+k*rand()*.132
   const X=cos(theta)*d-r,Y=sin(theta)*d
   const speed=k*(.059+.21*rand())*phase
   line(X,Y,X+speed*cos(theta+.5),Y+speed*sin(theta+.5),1.5,j%3?'#a0faff':'#ffcb52')
   if(j%4===0)aura(g,X,Y,k*.174,'#59cbff',.49)
  }
  g.restore()
  aura(g,x,y,k*(.61+.41*f),'#8ce8ff',.87)
  const sx=sin(a)*k,sy=cos(a)*k
  line(x-sx*.57,y+sy*.57,x+sx*.57,y-sy*.57,2.3,'#fff8cb')
  for(let j=0;j<22;j++){
   const phi=j*2.4,f=(t*3.36+rand())%1,d=k*(1.4+f*(.33+rand()*1.14))
   const dx=cos(phi)*d,dy=sin(phi)*d*.84
   line(x+dx,y+dy,x+dx*1.153,y+dy*1.153,.95,j%3?'#b0ebf4':'#fff1a5')
  }
 }
 // The scrape is projected from both boot sockets, independently of the torso trails.
 for(let j=1;j<c.echoes.length;j++){
  const b=c.echoes[j],a=c.echoes[j-1],age=u-b.born
  if(age>.319)continue
  for(let i=0;i<2;i++){
   const [x,y]=pos(a.feet[i],.06),[X,Y]=pos(b.feet[i],.06)
   g.globalAlpha=cap(1-age/.319)*(reduce?.42:.91)
   line(x,y,X,Y,k*.112,'#78aeff6e');line(x,y,X,Y,k*.033,'#faffff')
   const r=rng(127+j*51+i)
   for(let l=0;l<4;l++){
    const f=cap(age*(2+r()*2.4)),v=r()
    const dx=(x-X)*(.32+r())+(r()-.5)*k,dy=k*.47*sin(f*PI)
    const xx=x+(X-x)*v+dx*f,yy=y+(Y-y)*v-dy
    line(xx,yy,xx-dx*.12,yy+dy*.09,1.5,l%2?'#ffe4a8':'#96e4ff')
   }
  }
 }
 for(const echo of c.echoes){
  const age=u-echo.born
  if(age>.34)continue
  const [cx,cy]=pos(echo.from,echo.from.y)
  const rand=rng(285)
  g.globalAlpha=cap(age*34)*cap((.34-age)*5.8)*(reduce?.23:.47)
  for(const v of [echo.eye,...echo.feet,...echo.jets,echo.tip,echo.shield]){
   let [x,y]=pos(v,v.y)
   const limb=v!==echo.tip
   for(let j=0;j<(limb?16:9);j++){
    const t=rand(),w=(rand()-.5)*k*.43
    const px=cx+(x-cx)*t+w,py=cy+(y-cy)*t+(rand()-.5)*k*.33
    const len=(.87+rand()*3.1)
    g.fillStyle=j%5?'#6bb6ff':'#dcffff'
    g.fillRect(Math.round(px),Math.round(py),len,len)
   }
   if(limb)line(cx,cy,x,y,2.65,'#8fc9ff6b')
  }
  aura(g,cx,cy,k*1.54,'#377eff',.73)
  if(age>.085){
   const peel=cap((age-.085)/.255)
   for(let i=0;i<35;i++){
    const a=rand()*TAU,l=k*(.49+rand()*1.09+peel*.82)
    const X=cx+l*cos(a),Y=cy+sin(a)*l*.87-peel*k*.37
    const s=k*(.022+rand()*.051)
    g.fillStyle=i%5?'#86beff':'#f3fbff'
    g.fillRect(Math.round(X),Math.round(Y),s,s)
   }
  }
 }
 g.restore()
}
