// No local snapshots required. Cases are generated internally.
import { sourceMarks } from '../../../library/store-zh/extract.mjs'
import * as rules from '../../../library/store-zh/rules.mjs'
import { challenge } from './challenge.mjs'
import { pairs } from './pairs.mjs'
const {summary,examples}=challenge(sourceMarks,rules)
const matrix=pairs(sourceMarks)
const issues=examples.filter(e=>!['outside','suppressed','retained'].includes(e.result))
const eligible=new Set(matrix.trials.filter(t=>t.frame==='直接'&&t.level).map(t=>t.name))
const disagreements=matrix.trials.filter(t=>eligible.has(t.name)&&Boolean(t.level)!==(t.kind==='positive'))
const sample=Object.values(Object.groupBy(disagreements,t=>t.frame)).map(xs=>xs[0])
console.log(JSON.stringify({summary,paired:matrix.summary,issues:issues.map(e=>[e.line,e.result,e.text]),sample},null,2))
if(process.argv.includes('--strict')&&(issues.length||disagreements.length||matrix.summary.skipped.length||summary.uncovered.length))process.exitCode=1
