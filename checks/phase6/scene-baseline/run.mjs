// Local public synthetic scenarios only. Does not import the old benchmarking programs.
import {join,basename} from 'node:path'
import {existsSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {bytes,local,dir,sha,here} from './sources.mjs'
import {indexPath,refs,geometry} from './batch.mjs'
import {readRun,stats} from './stats.mjs'
import {motion} from './motion.mjs'
import {continuity} from './continuity.mjs'
import {picks,capture} from './panels.mjs'
import {gallery} from './gallery.mjs'
import {build,markdown} from './report.mjs'
const run=readRun(indexPath),faults=[...run.info.errors]
const focus=process.argv.find(x=>x.startsWith('--case='))?.slice(7)
const images=process.argv.includes('--pictures')||!!focus
const requested=()=>{
  if(!focus)return picks(run)
  const [engine,pattern,world,style,...rest]=focus.split(',')
  const {spec}=run.info
  assert.ok(!rest.length&&run.engines.includes(engine)&&spec.patterns.includes(pattern)&&spec.worlds.includes(world)&&
    spec.looks.some(([name])=>name===style),'--case=玩法,变体,世界,画法')
  const to=spec.worlds[(spec.worlds.indexOf(world)+1)%4]
  const have=side=>run.info.slots.some(x=>x.engine===engine&&x.side===side&&!x.missing)
  const comparisons=[['H','I'],['I','C']].filter(a=>a.every(have))
  return comparisons.map(tags=>({engine,pattern,world,to,title:'指定机位 '+tags.join(' → '),panels:tags.map(side=>({side,style}))}))
}
const scripts=Object.fromEntries(['run','sources','spec','stats','batch','browser','headless','motion','panels','sanity','report','gallery','continuity'].map(k=>[k+'.mjs',sha(bytes(join(here,k+'.mjs')))]))
const key=basename(indexPath,'.json')+'-'+sha(JSON.stringify(scripts)).slice(0,10)+(focus?'-'+sha(focus).slice(0,12):images?'-pictures':'')
const folder=dir(join(local,'reports',key))
console.log('Verifying real keyboard steps, scene state and action controls.')
const m=await motion(run,refs,faults)
const check=await continuity(run,refs)
faults.push(...check.faults)
const summary={...build(run,stats(run),m,check),faults}
const panels=[],assets={}
const save=(name,body)=>{
  const file=join(folder,name)
  writeFileSync(file,body)
  assets[name]=sha(bytes(file))
}
const json=v=>JSON.stringify(v,null,2)+'\n'
if(images){
  const selection=requested()
  for(const [i,p] of selection.entries()){
    console.log('drawing',i+1,'/',selection.length,p.title,p.engine)
    try{
      const [a,b]=p.panels.map(x=>x.side)
      const ok=p.panels.every(x=>{
        const pair=check.pairs[[x.side,p.engine,p.pattern,p.world].join('/')]
        return pair?.display&&pair.numeric
      })
      const version=a===b||[p.world,p.to].every(w=>check.comparisons[a+'_'+b]?.some(x=>
        x.engine===p.engine&&x.pattern===p.pattern&&x.world===w&&x.display&&x.exact))
      if(!ok||!version)throw Error('此机位的输入或状态未配准，保留矩阵，不生成误导图片')
      const page=await capture(run,refs,geometry,p,folder,i)
      panels.push(page)
      for(const {filename} of page.rows)assets[filename]=sha(bytes(join(folder,filename)))
    }catch(e){
      faults.push({stage:'panel',title:p.title,engine:p.engine,message:e.message.slice(0,140)})
      console.warn('panel gap',faults.at(-1))
    }
  }
}
save('stats.json',json(summary))
save('panels.json',json(panels))
save('scenarios.json.gz',gzipSync(JSON.stringify({rows:run.rows,actions:run.actions,motion:m,check})))
save('REPORT.md',markdown(run,summary,panels))
save('index.html',gallery(panels))
const manifest={kind:'public-synthetic-scenes',artifacts:assets,scripts,experiment:run.info}
const manifestJson=json(manifest)
writeFileSync(join(folder,'manifest.json'),manifestJson)
console.log('Report',folder)
console.table(Object.fromEntries(Object.entries(summary.stats).map(([s,x])=>[s,x.screen.all])))
console.table(Object.fromEntries(Object.entries(summary.versionPairs).map(([k,v])=>[k,v.screen.all])))
console.log('Faults',faults.length,'panels',panels.length,'integrity',sha(manifestJson))
if(faults.length)process.exitCode=1
if(process.argv.includes('--publish')){
  assert.ok(!focus&&images&&panels.length&&faults.length===0&&run.engines.length===23,'只导出含图的完整基线')
  const dest=dir(join(here,'evidence'))
  for(const [name,expected] of Object.entries({...assets,'manifest.json':sha(manifestJson)})){
    assert.ok(basename(name)===name)
    const file=join(dest,name),data=bytes(join(folder,name))
    assert.equal(sha(data),expected)
    if(!existsSync(file))writeFileSync(file,data,{flag:'wx'})
    assert.equal(sha(bytes(file)),expected,'保留现有基线，新实验请使用默认本地目录')
  }
  console.log('Public evidence',dest)
}
