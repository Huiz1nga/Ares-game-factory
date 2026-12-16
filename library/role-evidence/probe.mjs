import {writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {rankActions} from '../verb-rank/index.mjs'
import {contrasts} from './counterexamples.mjs'

const test = contrasts.map(([label,expected,text]) => {
  const hits = rankActions(text)
  return {label,expected,first:hits[0]?.code??null,strong:hits.some(x=>x.strong)}
})
const count = predicate => test.filter(predicate).length
const result = {n:test.length,direct:count(x=>x.expected),correctDirect:count(x=>x.expected&&x.expected===x.first),
  noAssignment:count(x=>!x.expected),unwantedIfApplied:count(x=>!x.expected&&x.first),
  unwantedStrongIfApplied:count(x=>!x.expected&&x.strong),observations:test}
if(process.argv.includes('--verify'))assert.deepEqual(result,JSON.parse(readFileSync(new URL('./context-probe.json',import.meta.url),'utf8')))
if(process.argv.includes('--write'))writeFileSync(new URL('./context-probe.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
console.log(JSON.stringify(result,null,2))
