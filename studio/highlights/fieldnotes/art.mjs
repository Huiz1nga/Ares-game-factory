// 原创收银台与小票。只将完整游戏画布 1:1 贴入中央屏幕。
export function install({width,height,pane,author}){
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height;document.body.append(canvas)
  const g=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
  const cream='#fff4d0',ink='#123d38',accent='#f45527',green='#11634c',honey='#ffdf65',mint='#97f6cd'
  const rect=(x,y,w,h,color,r=0)=>{
    g.fillStyle=color
    if(!r)return g.fillRect(x,y,w,h)
    g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
  }
  const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
  function line(nodes,color,w,pattern=[]){
    g.strokeStyle=color;g.lineWidth=w;g.setLineDash(pattern);g.beginPath()
    nodes.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();g.setLineDash([])
  }
  function text(str,x,y,size,color=ink,align='left',max=957,weight=700){
    g.font=weight+' '+size+'px "Microsoft YaHei", Arial, sans-serif'
    const m=g.measureText(str)
    if(m.width>max+1)throw Error('字幕过长 '+str+' '+m.width+' > '+max)
    g.textBaseline='alphabetic';g.textAlign=align;g.fillStyle=color
    g.fillText(str,x,Math.round(y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2))
  }
  const fade=(x,y,w,h,a,b,end)=>{
    const d=g.createLinearGradient(0,y,0,y+h);d.addColorStop(0,a);d.addColorStop(.6,b);d.addColorStop(1,end)
    rect(x,y,w,h,d)
  }
  function arrow(x,y,color,s=1){
    g.save();g.translate(x,y);g.scale(s,s)
    g.strokeStyle=color;g.lineWidth=8
    g.beginPath();g.moveTo(22,15);g.lineTo(22,1);g.quadraticCurveTo(22,-10,8,-10);g.lineTo(-19,-10);g.stroke()
    line([[-7,-23],[-21,-10],[-7,3]],color,8)
    g.restore()
  }
  function roll(){
    const paper=document.createElement('canvas')
    paper.width=920;paper.height=654
    const p=paper.getContext('2d')
    const gradient=p.createLinearGradient(0,0,0,paper.height)
    gradient.addColorStop(0,'#ccb896');gradient.addColorStop(.05,'#fff2ca');gradient.addColorStop(.25,'#fff9e5');gradient.addColorStop(1,'#f9ebc9')
    p.fillStyle=gradient;p.beginPath();p.moveTo(0,0);p.lineTo(920,0);p.lineTo(920,640)
    for(let j=920;j>0;j-=20){p.lineTo(j-10,651);p.lineTo(j-20,640)}
    p.closePath();p.fill()
    let seed=101
    const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
    for(let j=0;j<16000;j++){
      p.fillStyle=rnd()<.5?'#a6773720':'#fffad975';p.fillRect(Math.floor(rnd()*919),Math.floor(rnd()*639),1,2)
    }
    return paper
  }
  const paper=roll()
  const cache={}
  function backing(index){
    if(cache[index])return cache[index]
    const [light,dark,edge]=[
      ['#14625b','#052b2d','#338073'],['#9e432c','#4c201e','#b9643b'],['#364677','#131f42','#546498']
    ][index]
    fade(0,0,width,height,light,dark,dark)
    for(let i=-120;i<90;i++)line([[i*32,0],[i*32+1920,1920]],'#ffffff06',7)
    rect(24,20,1032,1869,'#0002',52)
    rect(27,22,1026,1850,edge,48)
    rect(31,26,1018,1842,dark,45)
    for(let x of [63,1017])for(let y of [63,1830]){
      dot(x,y,13,'#0007');dot(x,y-2,11,'#e2b571');line([[x-7,y+3],[x+7,y-7]],'#935826',4)
    }
    for(let i=0;i<4;i++)line([[715,78+i*14],[940,78+i*14]],'#ffffff2b',5)
    rect(46,386,988,574,'#ffffff38',16)
    rect(46,390,988,574,'#061d1e',16)
    rect(46,980,988,79,'#0007',30)
    rect(46,974,988,77,edge,25)
    rect(64,996,952,35,'#080f18',16)
    rect(64,1001,952,13,'#000b',7)
    g.save()
    g.shadowColor='#0007';g.shadowBlur=24;g.shadowOffsetY=18;g.drawImage(paper,80,1012)
    g.restore()
    const copy=document.createElement('canvas')
    copy.width=width;copy.height=height;copy.getContext('2d').drawImage(canvas,0,0)
    return cache[index]=copy
  }
  function fruit(x,y){
    dot(x,y+2,22,'#183761');dot(x,y,21,'#3484d4');dot(x-8,y-6,6,'#e5fbfb')
    line([[x-1,y-14],[x+5,y-5],[x+12,y-12]],'#153958',4)
  }
  function cake(x,y){
    rect(x-22,y-5,44,26,'#ad4824',4);rect(x-22,y+4,44,5,'#ffd971')
    rect(x-22,y-11,44,13,'#ffb6a5',6);dot(x,y-15,8,'#ce382c')
  }
  let cached,src
  window.compose=async({frame:c,picture,quality})=>{
    if(picture){
      const im=new Image();im.src='data:image/png;base64,'+picture;await im.decode()
      if(im.width!==960||im.height!==540)throw Error('异常源图')
      cached=im;src=c.source
    }
    if(!cached||src!==c.source)throw Error('缺少原帧')
    const end=c.phase==='outro',retry=c.route==='b'
    g.drawImage(backing(c.i),0,0)
    g.lineJoin='round'
    const color=[mint,honey,'#efc5ff'][c.i]
    rect(92,64,70,70,color,18)
    arrow(126,104,ink,.92)
    text(author,185,99,43,cream)
    text(c.name+'   #'+c.number,674,99,40,color,'right',310)
    const size=Math.min(92,Math.floor(949/c.heading.length))
    text(c.heading,540,218,size,cream,'center')
    rect(78,306,21,43,accent,5)
    text(c.action,124,327,47,color,'left',755)
    text(c.still?'定格':'实机',982,327,40,cream,'right')
    g.drawImage(cached,pane.x,pane.y)
    text(c.receipt,129,1097,52)
    if(end)text('下一步',948,1097,43,green,'right')
    else if(c.n!==undefined){
      const n=c.i===0?7:2
      for(let i=0;i<n;i++){
        const x=930-(n-1-i)*56
        if(i<c.n)(c.i===0?fruit:cake)(x,1097)
        else dot(x,1097,8,'#dac7a9')
      }
    }else{
      rect(718,1065,232,66,'#e7d9bc',10)
      text(c.active?'改口已用':'可改 1 次',834,1099,40,ink,'center',222)
    }
    line([[120,1161],[960,1161]],'#987d5a',3,[13,10])
    for(let j=0;j<2;j++){
      const [label,value]=c.lines[j],y=1237+j*121,active=c.active===j
      if(active)rect(112,y-49,856,98,'#f9df85',9)
      text(label,138,y,53,ink,'left',290)
      const size=end?50:52
      text(value,941,y,size,active?ink:j===1&&!end?'#805740':green,'right',555)
    }
    line([[120,1438],[960,1438]],'#987d5a',3,[13,10])
    if(c.stamp){
      g.save()
      g.translate(540,1534);g.rotate(-.023)
      const t=Math.min(1,c.since/7),s=1+.09*(1-t)**2
      g.scale(s,s)
      rect(-394,-66,788,132,'#ba381f',15)
      rect(-388,-60,776,120,'#fff1ca',10)
      rect(-377,-49,754,98,'#ba381f',6)
      text(c.note,0,0,Math.min(66,Math.floor(722/c.note.length)),'#fff6e3','center',740)
      g.restore()
    }else text(c.note,540,1531,Math.min(68,Math.floor(815/c.note.length)),green,'center',822)
    text(c.footer,540,1745,51,cream,'center',924)
    rect(120,1822,840,8,'#ffffff28',4)
    rect(120,1822,Math.ceil(840*c.fraction),8,color,4)
    return canvas.toDataURL('image/jpeg',quality).split(',')[1]
  }
}
