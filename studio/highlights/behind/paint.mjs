import {at,author,outro,panes,fps,chapters} from './timeline.mjs'
const white='#fffef2',lime='#defe49',ink='#0a174c',blue='#1f47e8',aqua='#6effdf',peach='#ffac86'
export function paint(g,f,images,scores,mask){
  const info=at(f)
  const shape=(fill,points)=>{
    g.fillStyle=fill;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()
  }
  const rect=(x,y,w,h,fill)=>{g.fillStyle=fill;g.fillRect(x,y,w,h)}
  function label(s,x,y,size,color=white,align='left',max=966,weight=700,face='Microsoft YaHei'){
    g.font=weight+' '+size+'px "'+face+'", "Microsoft YaHei", sans-serif'
    const measured=g.measureText(s)
    if(measured.width>max+.01)throw Error('超宽字幕 '+s+' '+measured.width)
    g.fillStyle=color;g.textAlign=align;g.textBaseline='alphabetic'
    g.fillText(s,x,Math.round(y+(measured.actualBoundingBoxAscent-measured.actualBoundingBoxDescent)/2))
  }
  function block(x,y,w,h,fill,slant=14){
    shape(fill,[[x+slant,y],[x+w,y],[x+w-slant,y+h],[x,y+h]])
  }
  function arrows(x,y,n,color,scale=1){
    g.save();g.translate(x,y);g.scale(scale,scale)
    for(let i=0;i<n;i++){
      shape(color,[[0,-21],[18,-21],[34,0],[18,21],[0,21],[16,0]])
      g.translate(27,0)
    }
    g.restore()
  }
  rect(0,0,1080,1920,blue)
  shape('#1334c7',[[0,1070],[1080,100],[1080,730],[0,1700]])
  shape('#1536cb',[[0,1870],[1080,920],[1080,1920],[0,1920]])
  for(let k=-1;k<11;k++){
    const x=k*109+(f*2)%109
    block(x,1795,148,142,'#2041d7',126)
  }
  arrows(58,65,3,lime,.97)
  label(author,162,65,40)
  if(info.outro){
    label('换你上场',1015,65,40,lime,'right')
    label(outro.heading,540,238,82,white,'center')
    block(60,345,472,97,lime)
    label('B   ·   漏圈定格',296,391,51,ink,'center')
    rect(52,452,976,556,ink)
    g.drawImage(images[1],60,460)
    const [origin,num,side,tap]=outro.lines
    label(origin,62,1140,52)
    label(num,60,1295,108,lime)
    label(side,68,1433,76)
    block(59,1554,962,152,ink,28)
    arrows(139,1630,3,lime,1.4)
    label('点「'+tap+'」',312,1630,69)
    rect(61,1780,958,7,'#6986ff')
    rect(61,1780,Math.ceil(958*(info.local+1)/(outro.end-outro.start)),7,lime)
    return
  }
  const {chapter:c,source,still,heading,note}=info,idx=chapters.indexOf(c)
  label('只换'+c.role,540,65,42,lime,'center')
  label('放映室 '+c.id.slice(-2),1020,65,40,white,'right')
  const size=Math.min(86,Math.floor(940/heading.length))
  label(heading,540,165,size,white,'center')
  for(const [i,p] of panes.entries()){
    const hue=i?peach:aqua
    const y=p.y-53
    block(58,y-35,105,70,hue)
    label(i?'B':'A',110,y,59,ink,'center',100,900,'Arial')
    label(c.labels[i],187,y,50)
    const count=scores[i]
    let read=count+' '+(c.unit==='灯'?'盏':c.unit)
    if(still&&source===52&&idx===1)read=i?'闪避未恢复':'闪避成功'
    if(idx===0&&count>0)read='亮了！'
    label(read,1016,y,49,hue,'right')
    rect(p.x-6,p.y-6,972,552,ink)
    g.drawImage(images[i],p.x,p.y)
  }
  const scale=Math.min(62,Math.floor(949/note.length))
  label(note,540,1595,scale,lime,'center')
  const y=1723
  block(57,y-58,966,116,ink,22)
  label(still?'定格':'同步按键',94,y,40,still?lime:white)
  if(still){
    label((source/fps).toFixed(2)+' 秒',254,y,43,white)
    label(source===52?'第二次闪避':'本段结束',962,y,43,white,'right')
  }else{
    for(const [i,s] of ['←','→','↑','↓',['冲刺','闪避','加速'][idx]].entries()){
      const x=298+110*i,w=i===4?229:94,on=!!(mask&1<<i)
      rect(x,y-37,w,74,on?lime:'#21397d')
      label(s,x+w/2,y,i===4?43:53,on?ink:'#a5bbff','center',w,700)
    }
  }
  const t=(info.local+1)/(c.end-c.start)
  for(let j=0;j<3;j++){
    const x=60+326*j
    rect(x,1821,307,9,'#6785ff')
    rect(x,1821,j===idx?Math.round(307*t):j<idx?307:0,9,lime)
  }
}
