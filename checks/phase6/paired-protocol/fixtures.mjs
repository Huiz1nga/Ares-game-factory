import {vision} from './vision.mjs'
import {limits} from './register.mjs'
import {browser,js} from './offline.mjs'
function drawTests(v){
  const canvas=(w=960,h=540)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',{willReadFrequently:true})}
  function build({change=false,grade=false,cache=false,dust=false,extra=false,text=false,empty=false,crop=false}={}){
    const g=canvas()
    return v.grab(g,()=>{
      const base=grade?'#73474b':'#1d2739',ink=grade?'#ecdfa8':'#c4e6f2'
      g.fillStyle=base;g.fillRect(0,0,960,540)
      if(!empty){
        const o=cache?canvas(960,190):g
        o.fillStyle=ink
        for(let i=0;i<12;i++){
          const x=i*80+17
          if(change){
            o.beginPath();o.arc(x+19,46+(i%3)*27,24,0,2*Math.PI);o.fill()
            o.fillRect(x+13,118,13,57)
          }else{
            o.fillRect(x,44+(i%4)*15,46,62)
            o.fillRect(x+9,19+(i%4)*15,22,19)
          }
        }
        if(cache){
          if(crop)g.drawImage(o.canvas,0,0,960,185,0,0,960,185)
          else g.drawImage(o.canvas,0,0)
        }
        g.fillStyle=ink
        for(let i=0;i<16;i++)g.fillRect(13+58*i,267+29*(i%4),36,85)
      }
      if(dust||extra){
        const layer=canvas()
        let seed=extra?109:59
        layer.fillStyle='#d1ffbc29'
        const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
        for(let i=0;i<29000;i++)layer.fillRect(rnd()*960,rnd()*540,1.4,1.4)
        g.drawImage(layer.canvas,0,0)
      }
      if(text){g.fillStyle='#fff';g.font='160px sans-serif';g.fillText('LABEL',20,240)}
    })
  }
  const cases=[
    ['same',{}, {},false],['palette-only',{}, {grade:true},false],['text-only',{}, {text:true},false],
    ['texture-only',{dust:true},{extra:true},false],['empty',{empty:true},{empty:true},null],
    ['landmarks',{}, {change:true},true],['shared-grain',{dust:true},{change:true,dust:true},true],
    ['short-cache',{cache:true},{cache:true,change:true},true],
    ['cropped-cache',{cache:true,crop:true},{cache:true,crop:true,change:true},true]
  ]
  return cases.map(([name,a,b,expect])=>{
    const A=build(a),B=build(b)
    const q=v.compare([A,A,A],[B,B,B])
    return {name,expect,legacy:q.legacy,strict:q.strict,frame:q.frames[0]}
  })
}
export const controls=()=>browser(vision.toString()+'\nreturn ('+drawTests.toString()+')(vision('+js(limits)+'))')

