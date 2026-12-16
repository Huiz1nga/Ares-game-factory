// 全种子可达性核查，每个方向按一帧、松一帧。画面与手感组合由另一个矩阵覆盖。
import {createScene} from '../index.mjs'
import {route} from './replay.mjs'
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'

const hash=async path=>createHash('sha256').update(await readFile(new URL(path,import.meta.url))).digest('hex')
const report={synthetic:true,first:1,last:9999,world:'ink',feel:'flow',target:[3,5,7],
  source:await hash('../index.mjs'),driver:await hash('./replay.mjs'),rows:[],count:0}
const keys={up:{up:true},down:{down:true},left:{left:true},right:{right:true}}
for(const pattern of ['sweep','switch','pulse'])for(const difficulty of ['easy','normal','hard']){
  const row={pattern,difficulty,won:0,shortest:1e9,longest:0,largestBudget:0,extraClearance:0}
  for(const target of report.target)for(let seed=report.first;seed<=report.last;seed++){
    const config={engine:'logic',world:report.world,feel:report.feel,pattern,difficulty,seed,target}
    const game=createScene(config),s=game.snapshot(),path=route(s)
    if(!path||path.length>s.budget)throw Error('没有可行路线 '+JSON.stringify(config))
    if(pattern!=='sweep')assert.equal(s.minimumRemaining,path.length)
    for(const key of path){game.step(1/60,keys[key]);game.step(1/60,{})}
    const end=game.snapshot()
    if(end.status!=='won'||end.turn!==path.length||end.score!==target)
      throw Error('公开输入未能达成 '+JSON.stringify({config,path,end}))
    row.won++;report.count++
    row.shortest=Math.min(row.shortest,path.length)
    row.longest=Math.max(row.longest,path.length)
    row.largestBudget=Math.max(row.largestBudget,s.budget)
    if(!s.walls.length||pattern==='switch'&&s.walls.length===3||pattern==='pulse'&&s.walls.length===6)
      row.extraClearance++
  }
  report.rows.push(row)
  console.log(pattern,difficulty,row.won,row.shortest,row.longest,row.extraClearance)
}
console.log('预算内到达',report.count)
if(process.argv.includes('--record'))await writeFile(new URL('../evidence/seeds.json',import.meta.url),JSON.stringify(report,null,2)+'\n')

