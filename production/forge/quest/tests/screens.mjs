import {isolated,data,runtime,hash,dir,record} from './browser.mjs'
import {writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {makeDriver} from './replay.mjs'
import {createScene} from '../index.mjs'
import assert from 'node:assert/strict'

const frames=[
  ['ink','sweep','flow','contract',s=>s.tick===0],
  ['alpine','switch','weight','recruit',s=>s.tick===0],
  ['neon','pulse','snap','training',s=>s.tick===0],
  ['ink','switch','flow','third',s=>s.phase==='recruit'&&s.score===1&&s.phaseTick===3],
  ['dusk','switch','flow','pair',s=>s.phase==='pair'&&s.score===2&&s.phaseTick===14],
  ['dusk','sweep','weight','fork',s=>s.phase==='run'&&s.phaseTick===37],
  ['ink','sweep','flow','harvest',s=>s.phase==='run'&&s.cursor===1&&s.height===0&&s.fruits===0],
  ['neon','pulse','snap','magic',s=>s.phase==='run'&&s.activated&&s.height>92],
  ['alpine','switch','weight','double',s=>s.phase==='run'&&s.link&&s.height>85],
  ['dusk','sweep','flow','upgrade',s=>s.phase==='report'&&s.score===4&&s.phaseTick===9]
]
const report=await isolated(async open=>{
  const shots=[]
  for(const width of [960,352]){
    const page=await open(width)
    await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}canvas{display:block;width:100%}</style><canvas width="960" height="540"></canvas>')
    await page.evaluate(async url=>{window.createScene=(await import(url)).createScene},data(runtime))
    for(const [world,pattern,feel,label,at] of frames){
      const config={engine:'quest',world,pattern,feel,seed:42,difficulty:'normal',target:5}
      const g=createScene(config),driver=makeDriver(config)
      const commands=[]
      let state=g.snapshot()
      while(!at(state)&&commands.length<3600){
        const input=driver(state,state.tick)
        commands.push(input)
        g.step(1/60,input)
        state=g.snapshot()
      }
      assert.ok(at(state),label)
      const observed=await page.evaluate(({config,commands})=>{
        const g=createScene(config),cv=document.querySelector('canvas')
        const ctx=cv.getContext('2d',{willReadFrequently:true})
        const initial=JSON.stringify(g.snapshot())
        g.draw(ctx)
        const first=cv.toDataURL()
        const unchanged=initial===JSON.stringify(g.snapshot())
        for(const input of commands)g.step(1/60,input)
        const live=g.snapshot()
        g.draw(ctx)
        const final=cv.toDataURL()
        g.reset()
        g.draw(ctx)
        const reset=first===cv.toDataURL()&&initial===JSON.stringify(g.snapshot())
        for(const input of commands)g.step(1/60,input)
        g.draw(ctx)
        return {unchanged,reset,state:live,same:cv.toDataURL()===final}
      },{config,commands})
      assert.ok(observed.unchanged&&observed.reset&&observed.same,JSON.stringify([label,observed.unchanged,observed.reset,observed.same]))
      assert.deepEqual(observed.state,state)
      const file=label+'-'+width+'.png'
      const b=await page.locator('canvas').screenshot()
      assert.equal(b.readUInt32BE(16),width)
      assert.equal(b.readUInt32BE(20),width*9/16)
      if(record)await writeFile(join(dir,file),b)
      shots.push({file,sha256:hash(b),config,immediateStatic:true,resetSame:true,state})
      console.log(file,state.tick,state.hint)
    }
    await page.close()
  }
  return {shots}
})
if(record)await writeFile(join(dir,'screens.json'),JSON.stringify(report,null,2)+'\n')
