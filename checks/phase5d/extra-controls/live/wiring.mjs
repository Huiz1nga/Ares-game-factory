// Only inspect the public player's imports. Do not execute the app or load any library, storage or URLs.
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const root=new URL('../../../../',import.meta.url)
const url=f=>new URL(f,root)
const read=f=>readFileSync(url(f))
const home='studio/forge/'
const app=home+'app.mjs'
const local='checks/phase5d/extra-controls/live/'

export function routeFor(source) {
  const imports=[...source.matchAll(/^\s*import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/gm)]
  const matches=imports.filter(([,names])=>names.split(',').some(n=>n.trim()==='createGestures'))
  assert.equal(matches.length,1,'不能确定 app 的唯一手势入口，停止归因')
  const route=matches[0][2]
  assert.ok(['./controls.mjs','./gestures/index.mjs'].includes(route),'未知手势入口 '+route)
  assert.match(source,/mountPlayer\([^;\n]*,\s*createGestures\s*\)/,'app 未传入手势入口')
  assert.match(source,/decorate\(\s*(?:wrapGoal\(\s*createScene\s*\)|createScene)\s*\)/,'场景包装已变化')
  return {entry:home+route.slice(2),legacy:route==='./gestures/index.mjs',
    goal:/decorate\(\s*wrapGoal\(/.test(source)}
}

export const route=routeFor(read(app).toString())
const sources=[app,route.entry,home+'runtime.mjs',home+'finish.mjs','fusion/weave/components.mjs',
  'production/forge/dispatch/index.mjs','production/forge/deduce/index.mjs',
  ...['check','guide','integrate','wiring','player','stage','deduce','dispatch'].map(n=>local+n+'.mjs')]
if(!route.legacy){
  const controls=read(route.entry).toString()
  for(const leaf of ['gestures/index.mjs','extra-controls/index.mjs']){
    if(controls.includes('./'+leaf))sources.push(home+leaf)
  }
}
if(route.goal)sources.push('production/goals/index.mjs')
export function hashes(){
  return Object.fromEntries(sources.map(p=>[p,createHash('sha256').update(read(p)).digest('hex')]))
}
export const before=hashes()
export function stable(){assert.deepEqual(hashes(),before,'运行时公开入口发生变化，本次结果不能合并')}
const {createGestures}=await import(url(route.entry))
assert.equal(typeof createGestures,'function')
const {mountPlayer,controlScheme}=await import(url(home+'runtime.mjs'))
const {decorate}=await import(url(home+'finish.mjs'))
const wrapGoal=route.goal?(await import(url('production/goals/index.mjs'))).wrapGoal:f=>f
const make={}
for(const e of ['dispatch','deduce']){
  const {createScene}=await import(url('production/forge/'+e+'/index.mjs'))
  make[e]=decorate(wrapGoal(createScene))
}
stable()
export {make,mountPlayer,createGestures,controlScheme}

