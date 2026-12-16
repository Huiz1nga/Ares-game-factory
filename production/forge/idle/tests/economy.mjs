import {createScene} from '../index.mjs'
import {demo,dt,account} from './matrix.mjs'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

export function bench(options={}){
  const config={...demo,...options},scene=createScene(config),read=scene.snapshot
  let tick=0
  function hold(n,keys={}){
    for(let i=0;i<n;i++){scene.step(dt,keys);tick++}
    const s=read()
    account(s)
    return s
  }
  function at(t){return hold(t-tick)}
  function tap(key='action'){hold(1,{[key]:true});return hold(1)}
  function select(index){
    for(let i=0;i<3&&read().selected!==index;i++){
      tap((index-read().selected+4)%4===3?'left':'right')
      hold(read().move)
    }
    return read()
  }
  function use(i){select(i);return tap()}
  return {config,scene,read,hold,at,tap,select,use}
}
function reduced(s){
  const {time,coins,ore,crystals,refined,produced,mined,sold,passive,invested,income,score,capacity,heat,boost,burst,charge,best,error}=s
  return {time,coins,ore,crystals,refined,produced,mined,sold,passive,invested,income,score,capacity,heat,boost,burst,charge,best,error}
}
export function compare(){
  const r={}
  for(const name of ['double','drill','idle']){
    const b=bench()
    b.at(565)
    b.select(name==='double'?2:0)
    b.at(600)
    if(name!=='idle')b.tap()
    r[name]=reduced(b.at(880))
  }
  for(const sale of [false,true]){
    const b=bench({pattern:'switch'})
    b.select(2);b.at(540)
    if(sale)b.tap()
    b.at(545)
    const attempt=b.use(3)
    r[sale?'sellFirst':'buildFirst']=reduced(attempt)
  }
  for(const fast of [false,true]){
    const b=bench({pattern:'pulse'})
    for(let n=0;n<5;n++){b.at(fast?5+n*15:5+n*72);b.tap()}
    b.select(1);b.at(315)
    const start=b.tap()
    b.use(2)
    r[fast?'rapid':'spaced']={start:reduced(start),after:reduced(b.at(490))}
  }
  return r
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const data={synthetic:true,human:false,source:createHash('sha256').update(readFileSync(new URL('../index.mjs',import.meta.url))).digest('hex'),config:demo,...compare()}
  if(process.argv.includes('--record'))writeFileSync(new URL('../evidence/economy.json',import.meta.url),JSON.stringify(data,null,2)+'\n')
  for(const [k,v] of Object.entries(compare()))console.log(k,v.start?.boost,(v.after||v).produced,(v.after||v).mined,(v.after||v).refined,v.coins,v.score,v.error)
}
