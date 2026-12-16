import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'
import {makeDriver,route} from './replay.mjs'

export const sample={engine:'logic',world:'alpine',pattern:'sweep',difficulty:'normal',feel:'flow',seed:29,target:5}
export const patterns=['sweep','switch','pulse']
export const example=pattern=>({...sample,pattern,world:{sweep:'alpine',switch:'dusk',pulse:'neon'}[pattern]})
const dt=1/60
// 换起手，避免用立即折返或撤销伪造第二条路。
export function alternative(config){
  const initial=createScene(config).snapshot(),first=route(initial)[0]
  for(const m of initial.previews){
    if(m.block||m.key===first)continue
    const scene=createScene(config)
    scene.step(dt,{[m.key]:true})
    const s=scene.snapshot(),tail=route(s,true)
    if(!tail||tail.length>s.remaining)continue
    if(s.previews.find(x=>x.key===tail[0])?.to===initial.player)continue
    return [m.key,...tail]
  }
  return null
}
export function run(config,mode='win'){
  const scene=createScene(config),pilot=makeDriver(config)
  const alt=mode==='alternate'?alternative(config):null
  const events=[],keys=[],marks={}
  let s=scene.snapshot(),previous=null
  for(let tick=0;tick<3600&&s.status==='playing';tick++){
    let input={}
    if(mode==='win')input=pilot(s,tick)
    if(mode==='hold')input={action:true}
    if(mode==='alternate'&&tick%18===0&&alt?.length)input={[alt.shift()]:true}
    if(mode==='detour'&&tick%15===0){
      const legal=s.previews.filter(x=>!x.block)
      const next=legal.find(x=>x.activate==null&&x.pushTo==null)||legal.find(x=>x.activate==null)||legal[0]
      if(next)input={[next.key]:true}
    }
    const key=Object.keys(input).find(k=>input[k])||''
    if(previous!==key)keys.push([1,input]);else keys.at(-1)[0]++
    previous=key
    scene.step(dt,input)
    const a=scene.snapshot()
    if(a.turn!==s.turn){
      events.push(a.last)
      if(!marks.motion&&a.last.tiles>=(s.pattern==='pulse'?2:1))marks.motion=a.tick+Math.floor(a.motionFrames*.5)
      if(!marks.mid&&a.score>=Math.ceil(a.target/2))marks.mid=a.tick+a.motionFrames
    }
    s=a
  }
  marks.finish=s.tick
  return {mode,status:s.status,score:s.score,turn:s.turn,remaining:s.remaining,budget:s.budget,
    tick:s.tick,seconds:+(s.tick/60).toFixed(2),travel:events.reduce((a,e)=>a+e.tiles,0),keys,marks,events}
}
export function matrix(){
  const worlds=['alpine','neon','ink','dusk'],feels=['snap','flow','weight']
  const levels=['easy','normal','hard'],seeds=[1,29,9999],targets=[3,5,7],rows={}
  for(const pattern of patterns){
    const row=rows[pattern]={plays:0,won:0,longest5:0,longest7:0}
    for(const world of worlds)for(const feel of feels)for(const difficulty of levels)
    for(const seed of seeds)for(const target of targets){
      const cfg={engine:'logic',pattern,world,feel,difficulty,seed,target}
      const r=run(cfg)
      assert.equal(r.status,'won',JSON.stringify(cfg))
      assert.equal(r.score,target)
      row.plays++;row.won++
      if(target!==3)row['longest'+target]=Math.max(row['longest'+target],r.seconds)
    }
  }
  return {worlds,feels,levels,seeds,targets,rows}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const examples=[]
  for(const pattern of patterns){
    const config=example(pattern),cases={}
    for(const mode of ['win','alternate','detour','idle','hold']){
      const r=run(config,mode)
      const expect=mode==='win'||mode==='alternate'?'won':mode==='detour'?'lost':'playing'
      assert.equal(r.status,expect)
      assert.equal(r.score,expect==='won'?5:0)
      if(expect==='playing')assert.equal(r.turn,0)
      console.log(pattern,mode,r.status,'分',r.score,'步',r.turn,'格',r.travel,'余',r.remaining,r.seconds+'s')
      cases[mode]=r
    }
    assert.notEqual(cases.win.events[0].key,cases.alternate.events[0].key)
    examples.push({config,cases})
  }
  const report=matrix()
  console.table(report.rows)
  if(process.argv.includes('--record')){
    const digest=async path=>createHash('sha256').update(await readFile(new URL(path,import.meta.url))).digest('hex')
    const source=await digest('../index.mjs'),driver=await digest('./replay.mjs')
    await writeFile(new URL('../evidence/replay.json',import.meta.url),JSON.stringify({synthetic:true,source,driver,dt:'1/60',report,examples},null,2)+'\n')
  }
}
