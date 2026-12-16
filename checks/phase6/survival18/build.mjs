import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {readRecipe} from '../../../studio/forge/all.mjs'
import {lookup} from '../../../studio/highlights/model.mjs'
import {chooseFeel} from '../../../studio/forge/feel-meter.mjs'

const path=name=>new URL(name,import.meta.url)
const read=name=>readFile(path(name),'utf8')
const engine=await read('../../../production/forge/survive/index.mjs')
const prior=JSON.parse(await read('../survive-choice17/facts.json'))
const engineSha256=createHash('sha256').update(engine).digest('hex')
const recipe=JSON.parse(await read('../survive-choice17/edited.recipe.json'))
const base=lookup.get('clip-91').recipe
const {config}=readRecipe(recipe)
const selection=chooseFeel(readRecipe(base).config,'snap')
assert.deepEqual(recipe,{...base,options:{...base.options,picks:[null,null,selection.key]}})
assert.deepEqual(config,selection.preview)
assert.equal(engineSha256,prior.engineSha256)
const parts={
  TAKES_JSON:JSON.stringify({a:{up:24,flash:16},b:null}),
  ENGINE_FUNCTION:engine,
  TRIAL_FUNCTION:await read('trial.mjs'),
  EPISODE_JSON:JSON.stringify({config,recipe,engineSha256}),
  APP_SOURCE:await read('player.mjs')
}
let html=await read('page.template')
for(const [key,value] of Object.entries(parts)){
  assert.ok(!/<\/script/i.test(value))
  html=html.replace(key,()=>value)
}
assert.doesNotMatch(html,/<(?:script|img|link)\b[^>]*\b(?:src|href)\s*=|\bimport\s*[{(]/i)
if(process.argv.includes('--write'))await writeFile(path('index.html'),html)
assert.equal(await read('index.html'),html,'成品与当前生产来源不一致')
console.log('index.html',Buffer.byteLength(html),createHash('sha256').update(html).digest('hex'))
