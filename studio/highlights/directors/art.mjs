// 只绘制片外版式，两个游戏窗口均为 960 × 540 原生帧，无裁剪或贴字。
export async function initArt({width,height,chapters,total,outro,lead,split}){
  const el=document.createElement('canvas')
  el.width=width;el.height=height
  document.body.append(el)
  const g=el.getContext('2d',{alpha:false}),font='"Noto Sans SC","Microsoft YaHei",sans-serif'
  await document.fonts.load('900 120px '+font,'造场出品')
  const W=width,H=height,G='#C4B1FF',P='#FFCC6D',Y='#E1FF58',white='#FCFAF2',ink='#0B0F1B'
  const clamp=t=>Math.max(0,Math.min(t,1)),ease=t=>1-Math.pow(1-clamp(t),3),smooth=t=>{t=clamp(t);return t*t*(3-2*t)}
  const boards=[],metrics={}
  let current=0
  function box(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
  function poly(points,col){
    g.beginPath()
    points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y))
    g.closePath();g.fillStyle=col;g.fill()
  }
  function line(points,col,weight=3){
    g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y))
    g.strokeStyle=col;g.lineWidth=weight;g.stroke()
  }
  function circle(x,y,r,col){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=col;g.fill()
  }
  function alpha(a,fn){g.save();g.globalAlpha*=clamp(a);fn();g.restore()}
  // 文字不进入实机画面，记录可见区域供逐帧校验。
  let windows=[],labels=[]
  function text(s,x,y,size,col,align='left',weight=900,max=960,slant=0){
    g.save()
    g.font=weight+' '+size+'px '+font
    g.textAlign=align;g.textBaseline='alphabetic'
    let m=g.measureText(s)
    if(m.width>max){size=Math.floor(size*max/m.width);g.font=weight+' '+size+'px '+font;m=g.measureText(s)}
    const a=m.actualBoundingBoxAscent,d=m.actualBoundingBoxDescent,h=a+d
    const l=Math.floor(x-m.actualBoundingBoxLeft-Math.abs(slant)*h/2),r=Math.ceil(x+m.actualBoundingBoxRight+Math.abs(slant)*h/2)
    if(g.globalAlpha>.08){
      if(l<24||r>1056||y-h/2<88||y+h/2>1770)throw Error('文字越界 '+[current,s,l,r,y])
      labels.push([l,y-h/2,r,y+h/2,s])
      metrics[s]??={first:current,last:current,minSize:size}
      metrics[s].last=current;metrics[s].minSize=Math.min(size,metrics[s].minSize)
    }
    g.translate(x,y);g.transform(1,0,-slant,1,0,0)
    g.fillStyle=col;g.fillText(s,0,(a-d)/2)
    g.restore()
  }
  function arrow(x,y,size,direction,col){
    g.save();g.translate(x,y);g.scale(size/100,size/100);g.rotate(({right:0,left:Math.PI,up:-Math.PI/2})[direction]||0)
    poly([[-50,-11],[5,-11],[-13,-29],[2,-44],[48,0],[2,44],[-13,29],[5,11],[-50,11]],col)
    g.restore()
  }
  function mark(x,y){
    g.save();g.translate(x,y)
    poly([[0,23],[0,4],[17,-13],[17,-23],[36,-23],[36,-5],[18,13],[18,23]],Y)
    poly([[26,23],[26,15],[44,-3],[44,-23],[61,-23],[61,5],[43,23]],white)
    g.restore()
  }
  function makeBG(i){
    const bg=document.createElement('canvas');bg.width=W;bg.height=H
    const b=bg.getContext('2d')
    const fill=['#272052','#103C42','#312156','#202C49'][i]
    b.fillStyle=ink;b.fillRect(0,0,W,H)
    const grad=b.createRadialGradient(999,487,22,960,650,1200)
    grad.addColorStop(0,fill);grad.addColorStop(1,ink)
    b.fillStyle=grad;b.fillRect(0,0,W,H)
    b.fillStyle='#ffffff09'
    for(let y=8;y<H;y+=18)for(let x=8;x<W;x+=18)b.fillRect(x,y,2,2)
    b.strokeStyle='#ffffff08';b.lineWidth=19
    for(let k=0;k<11;k++){
      b.beginPath();b.moveTo(670+k*52,0);b.lineTo(1550+k*52,870);b.stroke()
      b.beginPath();b.moveTo(-580+k*52,1330);b.lineTo(20+k*52,1930);b.stroke()
    }
    return bg
  }
  for(let i=0;i<=3;i++)boards.push(makeBG(i))
  function header(c){
    mark(63,152)
    text('造场出品',141,152,44,white,'left',800)
    if(c){
      text(c.id,683,152,46,Y,'right',900)
      box(715,135,3,37,'#758095')
      text('接手 '+c.seekLabel+' 秒',1016,152,42,white,'right',700)
    }else text('同一帧，两种走法',1015,152,43,Y,'right',800)
    box(60,209,960,2,'#ffffff44')
  }
  function progress(f,i){
    for(const [k,c] of chapters.entries()){
      const x=60+324*k
      box(x,1760,312,7,'#ffffff34')
      box(x,1760,Math.floor(clamp((f-c.start)/(c.next-c.start))*312),7,Y)
    }
  }
  function film(image,y,col){
    const x=60,h=540,w=960
    windows.push([x,y,x+w,y+h])
    box(x-3,y-3,w+6,h+6,'#FFFFFF4A')
    g.drawImage(image,x,y)
    line([[x-7,y+51],[x-7,y-7],[x+51,y-7]],col,7)
    line([[x+w+7,y+h-51],[x+w+7,y+h+7],[x+w-51,y+h+7]],col,7)
  }
  function title(c,t){
    const [s,q]=c.question
    const a=ease((t+7)/14)
    text(s,66,329-15*(1-a),119,white,'left',950,913,.075)
    text(q,66,483+40*(1-ease((t+3)/13)),139,Y,'left',950,935,.075)
    const x=Math.min(923,142+119*s.length)
    for(let j=0;j<3;j++){
      const u=x+j*34
      const v=326+Math.sin(.19*t-.6*j)*5
      poly([[u-4,v+13],[u+10,v-38],[u+28,v-38],[u+12,v+13]],j===0?white:'#ffffff66')
    }
  }
  function options(c,t){
    const k=ease((t+10)/19)
    // 从原片一分为二。只画说明线与方向，不伪造按钮、触摸和操作记录。
    box(535,1196,10,56,white)
    poly([[540,1278],[521,1259],[540,1240],[559,1259]],Y)
    for(let j=0;j<2;j++){
      const col=j?G:P,dir=j?1:-1
      const x=540+dir*239
      line([[540+dir*18,1259],[540+dir*(18+221*k),1259],[x,1259+54*k]],col,7)
      const n=8*Math.sin(t*.115-j*.33)
      arrow(x+(c.directions[j]==='up'?0:n*dir),1390+(c.directions[j]==='up'?n:0),112,c.directions[j],col)
      text(c.tips[j],x,1514,79,col,'center',900,406,.075)
    }
    text('同一帧接手',540,1670,56,white,'center',800)
    box(222,1668,117,3,'#ffffff50');box(741,1668,117,3,'#ffffff50')
  }
  function labelsFor(c,j,y,s){
    const col=j?G:P,dir=c.directions[j],move=ease((s-c.step/2+1)/6)
    const nudge=move*(1-ease((s-c.step/2-6)/10))*17
    const reveal=ease((s-c.reveal+1)/7)
    const base=dir==='right'?nudge:dir==='left'?-nudge:0
    arrow(122+base,y+(dir==='up'?-nudge:0),87,dir,col)
    text(c.tips[j],202,y,69,col,'left',900,353,.055)
    if(reveal>0){
      alpha(reveal,()=>{
        const ww=406,ex=1016,stamp=c.better===j?'#8EF5DB':'#FF917B'
        poly([[ex-ww+20,y-48],[ex,y-48],[ex-18,y+48],[ex-ww,y+48]],stamp)
        text(c.result[j],ex-ww/2,y+9*(1-reveal),66,ink,'center',950,370,.055)
      })
    }else{
      for(let k=0;k<3;k++){
        const x=924+k*33
        poly([[x-7,y+13],[x+2,y-13],[x+17,y-13],[x+8,y+13]],k===1?col:'#ffffff46')
      }
    }
  }
  function scene(f,pos,c,imgs){
    const trans=pos.phase==='handoff',dual=pos.phase==='compare'||pos.phase==='hold'
    const s=dual?pos.elapsed:trans?pos.elapsed-split:-split
    const k=dual?1:trans?smooth((pos.elapsed+1)/14):0
    const fade=trans?1-smooth((pos.elapsed+1)/3):1
    if(!dual&&fade>0)alpha(fade,()=>{title(c,f-c.start);options(c,f-c.start)})
    if(dual||trans){
      const u=Math.round(634-264*k),v=Math.round(634+426*k)
      film(imgs[0],u,P)
      film(dual?imgs[1]:imgs[0],v,G)
      const open=dual?1:smooth((pos.elapsed-12)/5)
      if(open>0)alpha(open,()=>{
        labelsFor(c,0,289,s);labelsFor(c,1,985,s)
        text(c.line,540,1686,56,white,'center',850)
      })
    }else film(imgs[0],634,Y)
  }
  function endcard(t,imgs){
    text('换你接手。',66,369+20*(1-ease(t/9)),147,Y,'left',950,956,.075)
    text('打开原片，点「换我选」',68,531,63,white,'left',800,946)
    for(let j=0;j<3;j++){
      const c=chapters[j],y=654+j*338
      const k=ease((t+6-j*2)/12),x=60+Math.round(56*(1-k))
      g.drawImage(imgs[j],x,y,480,270)
      line([[x-4,y+24],[x-4,y-4],[x+24,y-4]],Y,6)
      text(c.id,603,y+87,83,white,'left',900)
      text(c.seekLabel+' 秒',604,y+201,58,Y,'left',750)
      if(j<2)box(60,y+303,960,2,'#ffffff38')
    }
    text('再点「从这个时刻接手」',540,1700,58,white,'center',800)
  }
  window.renderArt=async ({frame,pos,images})=>{
    current=frame;labels=[];windows=[]
    const imgs=[]
    for(const data of images){
      const img=new Image()
      img.src='data:image/png;base64,'+data;await img.decode()
      if(img.width!==960||img.height!==540)throw Error('原片尺寸不符')
      imgs.push(img)
    }
    g.drawImage(boards[pos.i??3],0,0)
    const c=chapters[pos.i]
    header(c)
    if(c)scene(frame,pos,c,imgs)
    else endcard(pos.elapsed,imgs)
    progress(frame,pos.i)
    for(const [a,b,d,e,s] of labels)for(const [x,y,r,h] of windows)
      if(a<r&&d>x&&b<h&&e>y)throw Error('文案覆盖游戏 '+[frame,s,y])
    return el.toDataURL('image/png').split(',')[1]
  }
  window.metrics=metrics
}
