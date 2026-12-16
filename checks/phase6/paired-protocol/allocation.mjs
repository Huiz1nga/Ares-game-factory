// Heterogeneous public route smoke test: each role can create a different runtime configuration.
// One independent browser per answer. No catalogue, real title, sample import or resampling.
import {join} from 'node:path'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {read,here,snapshot,digests,hash} from './offline.mjs'
import {router} from './assembly.mjs'
import {first,classify,pairedReport} from './paired.mjs'
import {fixtures,modes} from './register.mjs'
import {observe} from './probe.mjs'
if(process.argv.length!==2)throw Error('no external input')
const source=snapshot(),files=digests(source),controller=router()
assert.equal(files['studio/forge/all.mjs'],controller.files.all)
assert.equal(files['studio/forge/arrange.mjs'],controller.files.arrange)
const matrix=['mixed','CPP','PPP','-PC']
const data=fixtures(),list=[]
for(let q=0;q<25;q+=5){
  const byRow=[data[3*q],data[3*((q+9)%25)+1],data[3*((q+17)%25)+2]]
  const {api,ids}=controller.setup(byRow[0],matrix,byRow)
  for(const mode of modes){
    const answer=first(api,ids,mode,mode!=='original',true)
    const expected={original:[0,1,2],auto:[1,2,0],lockPlay:[0,2,1]}[mode]
    assert.deepEqual(answer.order,expected)
    const [p,a,f]=expected.map(i=>byRow[i])
    const fields=['engine','pattern','world','look','grade','feel','tempo']
    const values=[p.engine,p.pattern,a.world,a.look,a.grade,f.feel,f.tempo]
    assert.deepEqual(fields.map(k=>answer.config[k]),values)
    list.push({answer,link:'public-mixed-'+q})
  }
}
let pos=0
const cells=[]
async function worker(){
  while(pos<list.length){
    const i=pos++,{answer,link}=list[i]
    let row
    try{[row]=await observe(source,[answer.config])}catch{row={error:'renderer'}}
    cells[i]={row,result:{link,...classify(answer,row)}}
  }
}
await Promise.all([worker(),worker()])
const groups=Object.fromEntries(modes.map(m=>[m,cells.map(t=>t.result).filter(a=>a.mode===m)]))
const report=pairedReport(groups,5)
const run={kind:'mixed-synthetic-only',files,matrix,code:Object.fromEntries(['assembly','register','paired','probe','vision','offline','allocation'].map(f=>[f,hash(read(f+'.mjs'))])),cells,report}
const name='allocation-'+hash(JSON.stringify(run)).slice(0,16)+'.json'
const text=JSON.stringify(run,null,2)+'\n',path=join(here,name)
if(!existsSync(path))writeFileSync(path,text,{flag:'wx'})
assert.equal(readFileSync(path,'utf8'),text)
console.log(name)
for(const m of modes)console.log(m,Object.fromEntries(['ready','confirmation','changedPlay','trial','progress','legacy','strict','joint'].map(k=>[k,report.totals[m].flags[k].yes])))
if(cells.some(t=>t.row.error||t.row.visual.error||t.row.action.error))process.exitCode=1
