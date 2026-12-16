import {finishes} from '../../../fusion/weave/appearance.mjs'
import {available} from '../../../fusion/weave/components.mjs'
import {games} from './lab.mjs'
import assert from 'node:assert/strict'
for(const name of games)assert.ok(available.includes(name))
// Deliberately synthetic, no pictures or IDs from the catalogue.
const low=['#111520','#41454d','#929698',24,6,22,-4]
const accent=['#170e39','#9e2e95','#ffd366',43,69,46,18]
const cool=['#061633','#0460a3','#7fe8fa',31,57,36,-22]
const high=['#854629','#eeac5b','#fff5ca',76,41,23,29]
export const rows=[
 ['deduce','sweep','neon'],['dispatch','pulse','ink'],['deck','switch','neon'],
 ['merge','sweep','neon'],['logic','switch','dusk'],['collect','switch','alpine'],
 ['circuit','pulse','neon'],['tactics','switch','ink'],['settle','sweep','dusk'],
 ['story','switch','ink'],['workshop','pulse','neon'],['idle','sweep','alpine'],
 ['aim','switch','ink'],['duel','sweep','dusk'],['stealth','pulse','neon'],
 ['quest','switch','alpine'],['sport','switch','neon'],['pulse','sweep','ink'],
 ['drive','pulse','neon'],['jump','switch','alpine'],['fly','sweep','dusk'],
 ['traverse','sweep','dusk'],['survive','pulse','ink']
].map(([engine,pattern,world])=>({engine,pattern,world,seed:7352,target:5,feel:'flow',difficulty:'normal'}))
assert.deepEqual(rows.map(c=>c.engine).sort(),[...games].sort())
export const modes={
  base:{},...Object.fromEntries(Object.keys(finishes).map(look=>[look,{look,...look==='spectrum'?{grade:low}:{}}])),
  accent:{look:'spectrum',grade:accent},ice:{look:'spectrum',grade:cool},sun:{look:'spectrum',grade:high},
  rain:{look:'noir',grade:low},night:{look:'deep',grade:low},mist:{look:'mono',grade:accent},
  lamp:{look:'tech',grade:cool},citrus:{look:'candy',grade:high}
}
export const labels=Object.fromEntries(Object.entries(finishes).map(([id,[label]])=>[id,label]))
export const cross=['base','mono','noir','tech','spectrum','accent','night','cosmos']
export const extended=['deduce','dispatch','deck','merge','quest']

// Only the existing, public synthetic image strips from our previous experiment.
export const retained={
  deduce:['night','mono','pixel','tech'],dispatch:['night','noir','spectrum','accent'],
  deck:['night','noir','cosmos','mono'],merge:['mono','accent','cosmos','night'],
  quest:['night','mono','citrus','rain'],story:['night','mono'],logic:['mono','night'],
  workshop:['night','noir'],circuit:['mono','night'],settle:['night','cosmos'],idle:['mono','night']
}
export const selected={
 dispatch:'night',deduce:'night',deck:'cosmos',merge:'mono',
 circuit:'mono',logic:'mono',quest:'night',story:'night',
 idle:'noir',workshop:'night',survive:'night',tactics:'mono'
}
