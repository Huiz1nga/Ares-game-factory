// 只用公开目录。固定第二位和第三位输出，让差异可归因于玩法。
import {plan,profiles} from '../../../studio/forge/all.mjs'
import {goalsFor} from '../../../production/goals/index.mjs'
import {games} from '../../../fusion/weave/components.mjs'
import {settings,seeds,engines,patterns,setup,blind,replay,outcome} from './play.mjs'
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'

export async function mapSources(){
  const settingsOnly={target:settings.target,difficulty:settings.difficulty,seed:seeds[0]}
  const output={records:profiles.length,missing:0,byKey:{}}
  const anchors=[1,2].map(i=>profiles.filter(x=>x.available[i][0]?.mode==='dossier'&&(i===1?x.world===settings.world:x.feel===settings.feel)))
  for(const engine of engines)for(const pattern of patterns){
    const v=engine+'.'+pattern
    output.byKey[v]={defaults:0,pass:0,selectable:0,selectablePass:0,sample:null}
  }
  for(const a of profiles){
    if(!a.available[0].length){output.missing++;continue}
    const b=anchors[0].find(x=>x.id!==a.id)
    const c=anchors[1].find(x=>x.id!==a.id&&x.id!==b.id)
    const ids=[a.id,b.id,c.id]
    for(const [i,v] of a.available[0].entries()){
      const key=v.key,row=output.byKey[key]
      const ok=v.proof.decision==='pass'
      const o=i?{...settingsOnly,picks:[key,null,null]}:settingsOnly
      const p=plan(ids,o)
      assert.equal(p.status,'ready')
      assert.equal(p.tentative.includes(0),!ok)
      assert.deepEqual(p.config,{...settings,...settingsOnly,engine:v.engine,pattern:v.pattern})
      if(!i){row.defaults++;row.pass+=Number(ok)}
      row.selectable++
      row.selectablePass+=Number(ok)
      if(!row.sample||ok&&!row.sample.pass)row.sample={ids,pass:ok,options:o}
    }
  }
  for(const engine of engines){
    const m=await setup(engine)
    for(const pattern of patterns){
      const row=output.byKey[engine+'.'+pattern]
      if(!goalsFor({...settings,engine,pattern}))continue
      const check={}
      for(const target of [3,5,7])for(const feel of ['flow','snap','weight']){
        const counter={}
        for(const name of ['march32','alternate']){
          const results=seeds.map(seed=>replay(m.create({...settings,engine,pattern,seed,target,feel}),blind[name]))
          counter[name]=results.map(outcome)
        }
        check[target+'.'+feel]=counter
      }
      row.sensitivity=check
    }
  }
  return output
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const data=await mapSources()
  const dest=new URL('./sources.json',import.meta.url)
  if(process.argv.includes('--record'))await writeFile(dest,JSON.stringify(data,null,2)+'\n')
  else assert.deepEqual(data,JSON.parse(await readFile(dest,'utf8')))
  const vals=Object.values(data.byKey)
  console.log(data.records,'款',data.missing,'缺项',vals.filter(v=>v.sample).length,'格有来源',vals.filter(v=>v.selectablePass).length,'格有通过来源')
}
