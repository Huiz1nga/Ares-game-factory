// Minimal compatibility reproduction from the already captured failures.
// Copy no store descriptions, inline hints, or game-specific conditions here.
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {local,root,sha} from './snapshot.mjs'
const {compiler}=JSON.parse(readFileSync(new URL('SUMMARY.json',import.meta.url),'utf8'))
assert.match(compiler.fingerprint,/^[a-f0-9]{64}$/)
const dir=join(local,compiler.fingerprint)
const {lost}=JSON.parse(readFileSync(join(dir,'replay.json'),'utf8'))
const mod=p=>import(pathToFileURL(join(p,'studio/forge/all.mjs')).href)
const off=await mod(join(dir,'off'))
const on=await mod(process.argv.includes('--live')?root:join(dir,'on'))
const actual=[]
for(const {recipe,oldConfig,id,role,key} of lost){
  const slot=['play','art','touch'].indexOf(role)
  const code=recipe.ids[slot]
  assert.equal(sha(code).slice(0,16),id)
  assert.equal(recipe.options.picks[slot],key)
  assert.deepEqual(off.readRecipe(recipe).config,oldConfig)
  const keys=api=>api.question(api.byId.get(code),slot)?.choices.map(c=>'?'+c.value)??[]
  assert.ok(keys(off).includes(key))
  const before=off.plan(recipe.ids,recipe.options)
  assert.equal(before.status,'ready')
  assert.deepEqual(off.compact(before),recipe)
  let status
  try{
    const q=on.readRecipe(recipe)
    status=JSON.stringify(q.config)===JSON.stringify(oldConfig)?'same':'changed'
  }catch{status='rejected'}
  actual.push({id,role,key,before:before.status,after:status,priorChoices:keys(off),newChoices:keys(on)})
}
console.log(JSON.stringify(actual,null,2))
if(process.argv.includes('--strict')&&actual.some(x=>x.after!=='same'))process.exitCode=1
