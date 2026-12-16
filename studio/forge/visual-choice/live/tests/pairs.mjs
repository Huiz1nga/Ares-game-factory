import {setup,meta} from './setup.mjs'
import {launch,output} from './browser.mjs'
import assert from 'node:assert/strict'
const save=await output('pairs')
await launch(async({version,invoke,errors,outside})=>{
  await setup(invoke)
  const rows=[]
  for(const world of ['ink','neon'])for(const pattern of ['sweep','switch','pulse']){
    const part=await invoke((world,pattern)=>{
      function canvas(){
        const box=document.createElement('canvas')
        box.width=960;box.height=540
        return box.getContext('2d',{alpha:false,willReadFrequently:true})
      }
      const a=canvas(),b=canvas(),packed=canvas(),o=canvas(),raw=canvas()
      const pixels=g=>new Uint32Array(g.getImageData(0,0,960,540).data.buffer)
      const result=[]
      for(const [f,feel] of ['snap','flow','weight'].entries())for(const [d,difficulty] of ['easy','normal','hard'].entries()){
        const seed=[1,5291,9999][d],target=[3,5,7][(d+f)%3]
        const c={engine:'quest',seed,pattern,world,feel,target,difficulty,tempo:['think','relaxed','quick'][d]}
        if(pattern==='switch')c.challenge='decision'
        if(d===1)c.look='mono'
        if(d===2){c.look='paper';c.grade=['#224460','#47afa0','#fff2b0',46,38,58,-21]}
        if(f===2)c.reducedMotion=true
        const config={...c,composition:world==='ink'?'waterwheel':'station'}
        const original=JSON.stringify(config)
        const base=decorate(create)(c),preview=decorate(art.withQuestArt(create))(config)
        const offline=decorate(serialized.withQuestArt(create))(config)
        const reference=create(c),layer=old.selectScene(c),fresh=art.withQuestArt(create)(config)
        const actors=[base,preview,offline,reference,fresh]
        const initial=JSON.stringify(base.snapshot())
        let tick=0,time=0
        for(const end of [0,37,77]){
          for(;tick<end;tick++){
            const keys={action:tick===0||tick===47,right:tick>2}
            for(const s of actors)s.step(1/60,{...keys})
            time+=1/60
          }
          const before=JSON.stringify(base.snapshot())
          base.draw(a);preview.draw(b);offline.draw(packed);fresh.draw(raw)
          const applied=layer.drawScene(o,reference,time)
          const left=pixels(a),right=pixels(b),download=pixels(packed),ref=pixels(o),actual=pixels(raw)
          let bottom=0,changed=0,transfer=0,copy=0
          for(let i=0;i<right.length;i++){
            if(left[i]!==right[i]){changed++;if(i>=388*960)bottom++}
            if(download[i]!==right[i])transfer++
            if(ref[i]!==actual[i])copy++
          }
          result.push({world,pattern,feel,seed,difficulty,target,end,phase:base.snapshot().phase,look:c.look||'base',
            goal:!!base.snapshot().goal,same:actors.every(s=>JSON.stringify(s.snapshot())===before),
            config:JSON.stringify(config)===original,applied,changed,bottom,transfer,copy})
        }
        for(const s of actors){s.reset();if(JSON.stringify(s.snapshot())!==initial)throw Error('reset mismatch')}
      }
      return result
    },world,pattern)
    rows.push(...part)
    console.log(world,pattern,part.length)
  }
  const rejected=rows.filter(r=>!r.same||!r.config||!r.applied||!r.changed||r.bottom||r.transfer||r.copy)
  const negative=await invoke(()=>{
    const c={engine:'quest',world:'ink',feel:'flow',seed:3273,pattern:'sweep',target:5,difficulty:'normal'}
    const canvas=()=>new OffscreenCanvas(960,540).getContext('2d',{willReadFrequently:true})
    const a=canvas(),b=canvas(),data=g=>g.getImageData(0,0,960,540).data
    const original=decorate(create)(c)
    original.draw(a)
    const left=data(a)
    const tests=[]
    for(const [composition,quality] of [[null],['station'],['anything'],['waterwheel','off']]){
      const same=decorate(serialized.withQuestArt(create,{quality}))({...c,composition})
      same.draw(b)
      tests.push({composition,quality,same:data(b).every((v,i)=>v===left[i])})
    }
    const native=window.OffscreenCanvas
    let hidden,available,disabled
    try{
      Object.defineProperty(window,'OffscreenCanvas',{configurable:true,value:undefined})
      hidden=ui.mountVisualChoice(el('#pick'),{config:c,create,decorate,onConfirm(){}})===null&&!el('#pick').childElementCount
      const plain=decorate(create)(c),fallback=decorate(serialized.withQuestArt(create))({...c,composition:'waterwheel'})
      plain.draw(a);fallback.draw(b)
      const baseline=data(a)
      available=data(b).every((v,i)=>v===baseline[i])
    }finally{Object.defineProperty(window,'OffscreenCanvas',{value:native,configurable:true,writable:true})}
    let drops=0,draws=0
    const incompatible=serialized.withQuestArt(()=>({draw(g){
      draws++;g.fillStyle='#78fabb';g.fillRect(0,0,960,540)
      g.drawImage(new OffscreenCanvas(80,80),0,0)
    }}),{onFallback(){drops++}})({...c,composition:'waterwheel'})
    incompatible.draw(b);incompatible.draw(b)
    disabled=draws===2&&drops===1&&data(b)[0]===120
    return {tests,hidden,available,disabled}
  })
  await save('pairs.json',{version,meta,count:rows.length,rejected:rejected.length,negative,errors,outside,rows})
  console.log('Failing pairs',rejected.length,rejected[0]||'',negative,'bytes',meta.bytes)
  assert.equal(rows.length,162);assert.equal(rejected.length,0)
  assert.ok(negative.tests.every(q=>q.same)&&negative.disabled&&negative.hidden&&negative.available)
})
