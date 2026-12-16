// Additional controls on the default browser backend. Measure both A/A and
// A/B at the same coordinates, with reversed ordering on the second pass.
import {base,modes,engines} from './settings.mjs'
import {launch,output} from './lab.mjs'
const save=await output('repeat-'+Date.now())
function check(cfg,style){
  const demo=makeDemo(cfg),t=Math.floor(demo.frames*.58)
  const rg=make(960,540,true),small=make(352,198,true)
  function get(ctor){
    const s=ctor(games[cfg.engine])({...cfg,...style})
    for(let k=0;k<t;k++)s.step(1/60,demo.keys(k))
    rg.clearRect(0,0,960,540);s.draw(rg)
    small.drawImage(rg.canvas,0,0,352,198)
    return small.getImageData(0,0,352,198).data
  }
  function diff(a,b){
    let peak=0,sum=0
    for(let i=0;i<a.length;i++){
      const v=Math.abs(a[i]-b[i]);sum+=v;if(v>peak)peak=v
    }
    return {mean:+(sum/(a.length*.75)).toFixed(5),peak}
  }
  const [a,b,c,d]=[decorate,decorate,trial,trial].map(get)
  const [e,f,g,h]=[trial,decorate,decorate,trial].map(get)
  return {name:cfg.engine,AA:[diff(a,b),diff(f,g)],BB:[diff(c,d),diff(e,h)],AB:[diff(a,c),diff(b,c),diff(e,f),diff(g,h)]}
}
await launch(async({invoke,errors,outside,version,sources})=>{
  const list=[]
  for(const cfg of base.filter(c=>!engines.includes(c.engine)))list.push(await invoke(check,cfg,modes.night))
  for(const k of ['AA','BB','AB']){
    const all=list.flatMap(o=>o[k])
    console.log(k,'max channel gap',Math.max(...all.map(o=>o.peak)),'largest mean',Math.max(...all.map(o=>o.mean)),'means > .02',all.filter(o=>o.mean>.02).length)
  }
  await save('repeat.json',{list,errors,outside,version,sources})
})
