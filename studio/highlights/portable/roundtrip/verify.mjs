// Run from a checkout, without starting a server or touching an installed package.
import {execFileSync} from 'node:child_process'
import {readFile,writeFile,readdir,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {launch} from './browser.mjs'
import {makePortable} from '../index.mjs'
import {revisionTag} from '../editor.mjs'
import {profiles,readRecipe} from '../../../forge/all.mjs'

const root=fileURLToPath(new URL('../../../../',import.meta.url))
const cli=(...args)=>JSON.parse(execFileSync(process.execPath,['production/authoring/cli.mjs',...args],{cwd:root,encoding:'utf8',windowsHide:true}))
const sha=b=>createHash('sha256').update(b).digest('hex')
const config=b=>JSON.parse(b.toString('utf8').match(/id="zc-config">([^<]+)</)[1])
const meta=b=>({bytes:b.length,sha256:sha(b)})
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const before=process.argv.includes('--before')
const evidence=process.argv.find(a=>a.startsWith('--save='))?.slice(7)
if(evidence&&!/^[a-z0-9-]+$/.test(evidence))throw Error('Use a new local evidence name')

// Diagnostic only. Require the full original buffer plus the reported inserts
// to produce every byte of the observed file, including the last byte.
function insertions(a,b){
  const changes=[],segments=[]
  let i=0,j=0,last=0
  while(i<a.length){
    if(a[i]===b[j]){i++;j++;continue}
    const k=b.indexOf(a.subarray(i,i+20),j)
    assert.ok(k>j&&k-j<100,'Not a small insertion at '+i)
    const n=k-j
    while(i>last&&a[i-1]!==62&&a[i-1]===b[j+n-1]){i--;j--}
    const added=b.subarray(j,j+n)
    changes.push({byte:i,added:added.toString(),left:a.subarray(i-16,i).toString(),right:a.subarray(i,i+13).toString()})
    segments.push(a.subarray(last,i),added)
    j+=n;last=i
  }
  assert.ok(Buffer.concat([...segments,a.subarray(last)]).equals(b))
  return changes
}

function synthetic(engine,world,composition){
  const picks=[]
  for(const [slot,match] of [
    v=>v.engine===(engine==='relay'?'circuit':engine)&&(engine!=='quest'||v.pattern==='switch'),
    v=>v.world===world&&v.grade&&v.look,
    v=>v.tempo&&v.feel==='flow'
  ].entries()){
    const row=profiles.find(p=>!picks.some(x=>x.id===p.id)&&p.available[slot].some(match))
    picks.push({id:row.id,key:row.available[slot].find(match).key})
  }
  if(engine==='relay')picks[0].key='~relay.switch'
  const options={picks:picks.map(x=>x.key),seed:8961,target:7,difficulty:'hard'}
  if(engine==='quest')options.challenge='decision'
  if(composition)options.composition=composition
  const recipe={version:1,ids:picks.map(x=>x.id),options}
  assert.equal(readRecipe(recipe).config.engine,engine)
  return recipe
}

await launch(async({work,version,call,js,invoke,errors,outside})=>{
  const report={version,before,source:{},samples:{},comparisons:[],errors,outside}
  for(const name of ['index','editor'])report.source[name]=sha(await readFile(new URL('../'+name+'.mjs',import.meta.url)))
  let serial=0
  const generate=async(name,input)=>{
    const file=join(work,name+'.json'),out=join(work,name)
    await writeFile(file,JSON.stringify(input))
    const review=cli('inspect',file).review
    assert.ok(review)
    const answer=cli('make',file,review,out)
    assert.equal(answer.published,false)
    const path=join(out,'remix.html'),bytes=await readFile(path)
    const receipt=JSON.parse(await readFile(join(out,'receipt.json'),'utf8'))
    assert.equal(sha(bytes),receipt.sha256['remix.html'])
    const recipe=JSON.parse(await readFile(join(out,'recipe.json'),'utf8'))
    assert.ok(Buffer.from((await makePortable(recipe)).html).equals(bytes))
    return {path,bytes,recipe}
  }
  const open=async path=>{
    await call('Page.navigate',{url:pathToFileURL(path).href})
    for(let i=0;i<180;i++){
      if(await js('document.readyState==="complete"&&document.querySelectorAll("#game canvas").length===1&&!!document.querySelector("#download").onclick'))return
      await sleep(25)
    }
    throw Error('No playable page. '+errors.join().slice(0,300))
  }
  const change=(q,value)=>invoke((q,value)=>{
    const control=document.querySelector(q)
    if(!control||control.disabled||!control.getBoundingClientRect().width)throw Error('No control: '+q)
    if(control.type==='checkbox')control.checked=value
    else control.value=value
    control.dispatchEvent(new Event('change',{bubbles:true}))
  },q,value)
  const click=q=>invoke(q=>document.querySelector(q).click(),q)
  const save=async()=>{
    const dir=join(work,'copy-'+(++serial))
    await mkdir(dir)
    await call('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:dir})
    await click('#download')
    for(let n=0;n<120;n++){
      const [file]=(await readdir(dir)).filter(x=>x.endsWith('.html'))
      if(file){
        const path=join(dir,file),bytes=await readFile(path),c=config(bytes)
        assert.equal(file,'zaochang-remix-'+c.engine+'-'+revisionTag(c)+'.html')
        return {bytes,path}
      }
      await sleep(28)
    }
    throw Error('No download')
  }
  const check=async(label,original,step)=>{
    const {bytes,path}=await save(),same=bytes.equals(original)
    const row={label,step,...meta(bytes),delta:bytes.length-original.length,same}
    if(!same&&JSON.stringify(config(bytes))!==JSON.stringify(config(original)))row.reordered=config(bytes)
    report.comparisons.push(row)
    if(!same&&before&&step==='direct')row.insertions=insertions(original,bytes)
    if(step==='direct'&&before)assert.deepEqual(row.insertions?.map(x=>x.added),['<head>','</head><body>','=""','=""','=""','=""','</body>'])
    if(!before)assert.ok(same,label+' / '+step+' drift '+row.delta+' bytes. Expected '+sha(original)+' got '+sha(bytes))
    return {bytes,path}
  }
  const city=await generate('city',{version:1,idea:'转动几块弯镜，让一束光沿管道点亮终点。'})
  const snow=await generate('snow',{version:1,base:city.recipe,locked:[true,false,true],manual:{world:'alpine'}})
  const cases={city,snow}
  for(const [name,engine,world,art] of [['waterwheel','quest','ink','waterwheel'],['station','quest','neon','station'],['relay','relay','ink'],['layered','circuit','neon']]){
    const recipe=synthetic(engine,world,art)
    const page=await makePortable(recipe)
    // Exercise stylesheet line endings found in Windows checkouts.
    if(!before){
      const win=await makePortable(recipe,async url=>{
        const raw=await readFile(url,'utf8')
        return url.pathname.endsWith('.css')?raw.replace(/\r?\n/g,'\r\n'):raw
      })
      assert.ok(Buffer.from(page.html).equals(Buffer.from(win.html)))
    }
    const path=join(work,name+'.html'),bytes=Buffer.from(page.html)
    await writeFile(path,bytes)
    cases[name]={path,bytes}
  }
  const world='[data-change=world]'
  for(const [name,{path,bytes}] of Object.entries(cases)){
    const c=config(bytes)
    report.samples[name]={...meta(bytes),config:c}
    await open(path)
    if(c.engine==='quest')assert.equal(await js('document.querySelector("[data-composition]").value'),name)
    const direct=await check(name,bytes,'direct')
    await change(world,c.world==='alpine'?'neon':'alpine')
    if(name==='city')await check('snow',snow.bytes,'changed-from-city')
    if(name==='snow')await check('city',city.bytes,'changed-from-snow')
    await click('#restore')
    await check(name,bytes,'restored')
    if(c.look&&c.tempo){
      for(const q of ['[data-keep=look]','[data-keep=tempo]']){
        await change(q,false);await change(q,true)
        await check(name,bytes,q+'-reenabled')
      }
    }
    if(!before){
      if(c.look&&c.tempo){
        // Turning one layer back on must not resurrect a different deleted layer.
        await change('[data-keep=tempo]',false)
        await change('[data-keep=look]',false)
        await change('[data-keep=look]',true)
        const ref=await save(),expected={...c}
        delete expected.tempo
        assert.deepEqual(config(ref.bytes),expected)
        await open(ref.path)
        await check(name+'-tempo-off',ref.bytes,'one-layer-removed')
        await open(direct.path)
      }
      if(c.composition){
        await change('[data-challenge]',false)
        await change('[data-challenge]',true)
        await check(name,bytes,'goal-reenabled')
        await change('[data-composition]','')
        const plain=await makePortable(synthetic('quest',c.world))
        await check(name+'-plain',Buffer.from(plain.html),'composition-removed')
        await click('#undo')
        await check(name,bytes,'undo')
      }
      await click('[data-start]')
      await sleep(100)
      assert.equal(await js('document.querySelector(".zcplay").dataset.state'),'playing')
      await check(name,bytes,'in-play')
    }
    await open(direct.path)
    await check(name,bytes,'reopened')
    console.log(name,report.comparisons.filter(x=>x.label===name).map(x=>x.step+' '+x.delta).join(' | '))
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(outside,[])
  if(evidence)await writeFile(new URL(evidence+'.json',import.meta.url),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
  console.log(version,report.comparisons.length,'whole-file comparisons;',report.comparisons.filter(c=>c.same).length,'identical')
})
