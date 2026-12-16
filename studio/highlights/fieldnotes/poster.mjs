// 独立海报只裁三张自有实机定帧。角标为站内片号。
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {dir,isolated} from './browser.mjs'
import {raw} from './sources.mjs'
import {title,author,duration,chapters} from './timeline.mjs'

export const panels=[
  ['b',68,0,'蓝莓往哪儿拐？'],
  ['a',44,7,'多一个炉子就赚了？'],
  ['revise',0,0,'送错信还能反悔吗？']
]
function create({title,author,duration}){
  const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1920
  const g=canvas.getContext('2d')
  const cream='#fff5d5',mint='#96f5c9',ink='#082e2c'
  const box=(x,y,w,h,c,r=0)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
  const label=(text,x,y,sz,col=cream,align='left',max=960)=>{
    g.fillStyle=col;g.font='bold '+sz+'px "Microsoft YaHei", sans-serif';g.textAlign=align
    const m=g.measureText(text)
    if(m.width>max)throw Error('海报文字越界')
    g.fillText(text,x,Math.round(y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2))
  }
  box(0,0,1080,1920,ink)
  for(let i=0;i<34;i++)box(i*32,0,3,1920,'#ffffff09')
  box(29,22,1022,1872,'#1a6556',46);box(32,25,1016,1866,ink,44)
  box(66,63,215,65,mint,30);label(author,174,94,41,ink,'center')
  label('三局实机   /   '+duration+' 秒',1005,94,42,mint,'right')
  label(title,540,227,103,cream,'center')
  box(50,338,980,1370,'#0006',24);box(59,321,962,1370,cream,12)
  for(let x=69;x<1021;x+=20){
    g.fillStyle=cream;g.beginPath();g.moveTo(x-10,1686);g.lineTo(x,1704);g.lineTo(x+10,1686);g.fill()
  }
  box(48,307,984,47,'#072222',20);box(53,305,974,27,'#3a9076',18)
  for(let i=0;i<30;i++)box(85+i*31,312,15,9,ink,4)
  label('前两局重来，最后一局直接改口。',540,1796,55,mint,'center')
  window.panel=async({i,no,line,data,top})=>{
    const y=355+i*442
    const image=new Image();image.src='data:image/png;base64,'+data;await image.decode()
    box(91,y+20,134,71,['#156851','#9d4024','#3a4980'][i],12)
    label('#'+no,158,y+54,49,cream,'center')
    label(line,260,y+55,57,ink,'left',700)
    const h=[333,340,314][i]
    g.drawImage(image,0,top,960,h,91,y+108,898,898*h/960)
  }
  window.finish=()=>canvas.toDataURL('image/jpeg',.966).split(',')[1]
}
await isolated(async({go,evaluate})=>{
  await go('/render.html')
  await evaluate(create,{title,duration,author})
  for(const [i,[route,f,top,line]] of panels.entries()){
    const id=chapters[i].id,data=readFileSync(raw(id,route,f)).toString('base64')
    await evaluate(p=>window.panel(p),{i,no:id.slice(-2),line,data,top})
  }
  writeFileSync(join(dir,'poster.jpg'),Buffer.from(await evaluate(()=>window.finish()),'base64'))
})
