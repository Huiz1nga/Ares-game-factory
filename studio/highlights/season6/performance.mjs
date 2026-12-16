// 只从公开快照决定按键。分数、订单和车次都由生产场景产生。
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
export const output=fileURLToPath(new URL('./reels/',import.meta.url))
// 定向更新使用独立的临时目录。由 refresh.mjs 创建并清理。
export const work=fileURLToPath(new URL(/^capture-[a-zA-Z0-9]+$/.test(process.env.ZC_S6_TEMP||'')?
  './'+process.env.ZC_S6_TEMP+'/':'../../../.local/highlights-s6/',import.meta.url))
export const sha=data=>createHash('sha256').update(data).digest('hex')
export const hz=60,fps=30,stride=hz/fps
export const keys=['left','right','up','down','action']
export const decode=mask=>Object.fromEntries(keys.map((k,i)=>[k,Boolean(mask&1<<i)]))
export const mask=input=>keys.reduce((m,k,j)=>input[k]?m|(1<<j):m,0)

const data=b=>'data:text/javascript;base64,'+Buffer.from(b).toString('base64')
export function sceneModule(engine){
  assert.ok(['dispatch','deduce'].includes(engine))
  const modulePath='production/forge/'+engine+'/index.mjs'
  const bytes=readFileSync(new URL('../../../'+modulePath,import.meta.url))
  const finish=readFileSync(new URL('../../forge/finish.mjs',import.meta.url))
  const moduleURL=data("import {createScene as create} from '"+data(bytes)+"';import {decorate} from '"+data(finish)+"';export const createScene=decorate(create,false)")
  return {modulePath,moduleURL,moduleSha256:sha(bytes)}
}

export async function act(config){
  const {engine}=config
  const scene=sceneModule(engine)
  const {createScene}=await import(scene.moduleURL)
  const {makeDriver}=await import('../../../production/forge/'+engine+'/tests/replay.mjs')
  const driver=makeDriver(config),game=createScene(config)
  const states=[game.snapshot()],inputs=[],runs=[],scores=[]
  let wait=13
  for(let tick=0;tick<3600&&states[tick].status==='playing';tick++){
    const s=states[tick]
    let input=0
    if(engine==='deduce'){
      // 等票面切换完成再划票，给看线索的人留时间。
      if(s.settling===1)wait=tick+15
      if(tick>=wait){
        input=mask(driver(s,tick))
        if(input)wait=tick+(input===16?55:42)
      }
    }else if(config.pattern==='pulse'&&tick>=679&&tick<916){
      // 第二艇也赶去云桥。保留超额派艇的掉心结果，再由公开快照决定如何挽回。
      input=tick===778?8:0
    }else input=mask(driver(s,tick))
    inputs.push(input)
    if(runs.at(-1)?.[0]===input)runs.at(-1)[1]++
    else runs.push([input,1])
    game.step(1/hz,decode(input))
    const next=game.snapshot()
    assert.equal(next.tick,tick+1)
    if(next.score!==s.score)scores.push([tick+1,next.score,next.status])
    states.push(next)
  }
  const last=states.at(-1)
  assert.deepEqual([last.status,last.score],['won',config.target])
  return {states,inputs,runs,scores,...scene}
}
