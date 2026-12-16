// 只对已录帧做整幅等比展示、定格和同帧局部放大。投票与结果字样不进入游戏画面。
export async function initArt({width:W,height:H,chapters,outro}){
  const canvas=document.createElement('canvas')
  canvas.width=W;canvas.height=H
  const g=canvas.getContext('2d',{alpha:false,willReadFrequently:true}),font='"Noto Sans SC","Microsoft YaHei",sans-serif'
  await document.fonts.load('900 108px '+font,'别被第一眼骗了')
  const ink='#1C2024',blue='#254CCF',orange='#EF572D',gold='#FFDB48',cream='#FFFDF3'
  const colors=[blue,'#007B62','#9B3672',blue]
  const metrics=window.metrics={},clamp=t=>Math.max(0,Math.min(1,t))
  let current=0,labels=[],windows=[],source=[]
  function box(x,y,w,h,fill){g.fillStyle=fill;g.fillRect(x,y,w,h)}
  function stroke(points,col,w,close=false){
    g.beginPath()
    points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y))
    if(close)g.closePath()
    g.lineCap='round';g.lineJoin='round';g.strokeStyle=col;g.lineWidth=w;g.stroke()
  }
  function poly(points,col){
    g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y))
    g.closePath();g.fillStyle=col;g.fill()
  }
  function round(x,y,r,col){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=col;g.fill()
  }
  function ring(x,y,r,col,w){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.strokeStyle=col;g.lineWidth=w;g.stroke()
  }
  function text(s,x,y,size,col=ink,align='left',max=950,weight=900){
    g.save()
    g.font=weight+' '+size+'px '+font
    g.textAlign=align;g.textBaseline='alphabetic'
    let m=g.measureText(s)
    if(m.width>max){size=Math.floor(size*max/m.width);g.font=weight+' '+size+'px '+font;m=g.measureText(s)}
    const h=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent
    const l=x-m.actualBoundingBoxLeft,r=x+m.actualBoundingBoxRight
    if(l<34||r>1046||y-h/2<55||y+h/2>1788||size<40)throw Error('文字越界 '+[current,s,size,l,r,y])
    labels.push([l,y-h/2,r,y+h/2,s])
    metrics[s]??={first:current,last:current,minSize:size}
    const info=metrics[s]
    info.last=current;info.minSize=Math.min(size,info.minSize)
    g.fillStyle=col
    g.fillText(s,x,y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2)
    g.restore()
    return m.width
  }
  function paper(i){
    const p=document.createElement('canvas');p.width=W;p.height=H
    const b=p.getContext('2d',{willReadFrequently:true})
    b.fillStyle=['#FFF2CE','#E3F5DA','#FFE9DE','#FFF2CE'][i];b.fillRect(0,0,W,H)
    b.fillStyle='#30212019'
    for(let y=0;y<H;y+=13)for(let x=y%2*6;x<W;x+=13){
      if(y>190&&y<1640&&x>55&&x<1025)continue
      b.fillRect(x,y,3,3)
    }
    // 固定纸纹，不向视频里引入随机闪烁。
    let n=19
    for(let j=0;j<42000;j++){
      n=n*16807%2147483647;const x=n%W
      n=n*16807%2147483647;const y=n%H
      b.fillStyle=j%2?'#281F160D':'#FFFFFF40';b.fillRect(x,y,2,2)
    }
    b.fillStyle=ink;b.fillRect(0,0,W,23);b.fillRect(0,H-34,W,34)
    for(let x=-80;x<W;x+=65){
      b.fillStyle=i===3?gold:colors[i]
      b.beginPath();b.moveTo(x,0);b.lineTo(x+30,0);b.lineTo(x+7,23);b.lineTo(x-23,23);b.fill()
      b.beginPath();b.moveTo(x,H);b.lineTo(x+30,H);b.lineTo(x+64,H-34);b.lineTo(x+34,H-34);b.fill()
    }
    return p
  }
  const papers=[0,1,2,3].map(paper)
  function eyes(x,y,f){
    const wave=f%87,blink=wave<67?1:Math.min(1,.1+Math.abs(wave-71)/5)
    for(const dx of [0,53]){
      g.save();g.translate(x+dx,y);g.scale(1,blink)
      g.beginPath();g.ellipse(0,0,30,41,.07,0,Math.PI*2)
      g.fillStyle=cream;g.fill();g.lineWidth=7;g.strokeStyle=ink;g.stroke()
      round(9*Math.cos(f*.059),6,16,ink)
      round(9*Math.cos(f*.059)-3,1,4,cream)
      g.restore()
    }
  }
  function head(i){
    g.drawImage(papers[i],0,0)
    eyes(94,110,current)
    text('别被第一眼骗了',206,112,54)
    if(i===3)text('造场出品',1016,112,45,ink,'right')
    else{
      text('0'+(i+1),860,109,62,colors[i],'center')
      text('/ 03',1008,112,44,ink,'right',112)
    }
    box(60,177,960,5,ink)
  }
  function picture(image,x,y,w){
    const h=w*9/16
    box(x+4,y+6,w+10,h+10,ink)
    box(x-6,y-6,w+12,h+12,ink)
    g.drawImage(image,x,y,w,h)
    windows.push([x,y,x+w,y+h])
  }
  function brush(x,y,w,t,col){
    const n=w*clamp(t)
    if(n<2)return
    poly([[x,y-15],[x+n,y-25],[x+n-13,y-6],[x+n+3,y+8],[x-10,y+19],[x+6,y+1]],col)
    stroke([[x-6,y+25],[x+n*.83,y+15]],col,6)
  }
  function magnify(c,t){
    const x=853,y=373,r=132,[u,v,w]=c.detail
    const a=2.34+Math.sin(t*.08)*.035
    const handle=[x+Math.cos(a)*203,y+Math.sin(a)*203]
    stroke([[x,y],handle],ink,43)
    stroke([[x,y],handle],gold,25)
    round(x+8,y+10,r+10,ink)
    round(x,y,r+12,ink);round(x,y,r+5,cream)
    g.save()
    g.beginPath();g.arc(x,y,r-5,0,Math.PI*2);g.clip()
    g.drawImage(source[0],u-w/2,v-w/2,w,w,x-r,y-r,r*2,r*2)
    g.restore()
    ring(x,y,r-4,ink,4)
    for(const [j,angle] of [-1.32,-.99,-.66].entries()){
      const dist=177+7*Math.sin(t*.2+j)
      stroke([155,dist].map(d=>[x+Math.cos(angle)*d,y+Math.sin(angle)*d]),ink,9)
    }
  }
  function badge(x,y,j,r=44){
    round(x,y,r,ink)
    text('AB'[j],x,y,Math.floor(r*1.28),cream,'center',r*1.44)
  }
  function vote(c,i,t){
    head(i)
    const col=colors[i]
    text(c.question[0],62,304,106,ink,'left',607)
    brush(72,502,Math.min(c.question[1].length*119,591),.72+.28*clamp(t/9),gold)
    text(c.question[1],61,457,128,col,'left',610)
    magnify(c,t)
    picture(source[0],60,588,960)
    // 两个选项同色同权重，倒计时不反映任何投票数据。
    for(const [j,tip] of c.tips.entries()){
      const x=60+j*492
      box(x+7,1230,468,192,ink)
      box(x,1220,468,192,ink);box(x+6,1226,456,180,cream)
      badge(x+69,1316,j)
      text(tip,x+281,1316,76,ink,'center',301)
    }
    const remaining=1-t/c.ask
    const count=Math.ceil(3*remaining)
    text('先选一个',62,1543,53,col)
    box(303,1531,593,26,ink);box(309,1537,581,14,cream)
    box(309,1537,Math.round(581*remaining),14,col)
    round(964,1544,53,ink);text(String(count),964,1544,67,cream,'center')
    box(60,1654,960,4,ink)
    text('造场出品',62,1720,45)
    text((c.id==='clip-57'?'作者改编  ·  ':'')+'实机定格   /   '+c.id,1018,1720,43,ink,'right',667,750)
  }
  function compare(c,i,pos){
    head(i)
    const col=colors[i],done=pos.answered
    for(let j=0;j<2;j++){
      const y=326+j*708
      badge(109,y-73,j,42)
      text(c.tips[j],180,y-73,65,ink,'left',340)
      if(done){
        const yes=j===c.better
        const w=Math.min(514,c.result[j].length*60+25)
        if(yes)brush(1007-w,y-54,w,clamp((current-c.answer+1)/6),gold)
        text(c.result[j],1016,y-73,63,yes?col:ink,'right',487)
      }
      picture(source[j],60,y,960)
    }
    if(done){
      text(c.line,540,1694,72,col,'center',945)
    }else{
      text('两种选法，同步回放',540,1694,54,ink,'center')
    }
  }
  function finalCard(){
    head(3)
    text('你猜对了几题？',62,319,108,ink,'left',948)
    brush(62,406,692,1,gold)
    for(const [i,c] of chapters.entries()){
      const y=485+i*369
      picture(source[i],60,y,544)
      text(c.id,654,y+43,47,ink,'left',351,800)
      text(c.short,650,y+168,81,colors[i],'left',359)
      box(654,y+251,354,5,ink)
    }
    text('找到片号，点「换我选」',540,1691,64,ink,'center')
  }
  window.renderArt=async({frame,pos,images})=>{
    current=frame;labels=[];windows=[]
    g.reset()
    g.imageSmoothingQuality='high'
    g.lineJoin=g.lineCap='round'
    if(images)source=await Promise.all(images.map(async data=>{
      const img=new Image()
      img.src='data:image/png;base64,'+data
      await img.decode()
      if(img.width!==960||img.height!==540)throw Error('原片比例错误')
      return img
    }))
    const c=chapters[pos.i]
    if(pos.phase==='outro')finalCard()
    else if(pos.phase==='vote')vote(c,pos.i,pos.elapsed)
    else compare(c,pos.i,pos)
    const all=[...labels,...windows]
    for(let i=0;i<all.length;i++)for(let j=0;j<i;j++){
      const [l,t,r,b]=all[i],[x,y,u,v]=all[j]
      if(Math.min(r,u)>Math.max(l,x)&&Math.min(b,v)>Math.max(t,y))throw Error('排版重叠 '+[frame,all[i],all[j]])
    }
    return canvas.toDataURL('image/png').split(',')[1]
  }
}
