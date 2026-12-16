// Exercise manual reference decisions as an author. Only a real file from
// the download button is admitted as proof of a change to the playable build.
import assert from 'node:assert/strict'
import {harness,pathOf,local} from '../cut21/browser.mjs'
import {readRecipe} from '../../../studio/forge/all.mjs'
import {read} from './draw.mjs'
const {manual,added}=read('references.json')
const {open,load,capture,fit,shot,save,report,path,close}=await harness(process.argv[2]||'.local/p22/guides')
const modes=[['web',local+'/studio/forge/'],['kit',pathOf(process.argv[3]+'/editor.html')]]
const change=i=>'#roles [data-edit-trait="'+i+'"]'
const tag=k=>'#trait [data-trait="'+k+'"]'
const awaitOpen=async(p,rec,name)=>{
  const file=name+'.json'
  save(file,JSON.stringify(rec))
  await load(p,path(file))
  await p.locator('#player [data-start]').waitFor()
}
const verifyCopy=async(p,rec,name)=>{
  const copy=await capture(p,'#portable',name+'.html')
  assert.deepEqual(copy.config,readRecipe(rec).config,name)
  assert(!copy.point&&!copy.ticket&&!copy.take)
}
let err
try{
 for(const [mode,desk] of modes){
  for(const [i,x] of manual.entries()){
    const id=mode+'-'+x.id
    const w=i===0?(mode==='kit'?1366:320):390
    const p=await open(desk,w,875,false)
    await awaitOpen(p,x.before,id)
    await verifyCopy(p,x.before,id+'-before')
    await p.locator(change(2)).click()
    const pick=p.locator(tag('snap.steady'))
    await pick.waitFor()
    assert.equal(await pick.count(),1)
    assert((await pick.innerText()).includes(x.limit),x.title+' must expose the caveat')
    assert.equal(await pick.getAttribute('aria-pressed'),'false')
    await fit(p,'#trait')
    await shot(p,id+'-offer')
    await pick.click()
    await verifyCopy(p,x.selected,id+'-selected')
    assert(!(await p.locator('#roles .reference').nth(2).innerText()).includes(' · 自定'))
    await p.locator('#undo').click()
    await verifyCopy(p,x.before,id+'-undo')
    await p.locator('#redo').click()
    await verifyCopy(p,x.selected,id+'-redo')
    await p.close()
    const other=await open(desk,w,875,false)
    await awaitOpen(other,x.incompatible,id+'-cross')
    await verifyCopy(other,x.incompatible,id+'-cross')
    const card=await other.locator('#roles .reference').nth(2).innerText()
    assert(card.includes('自定')&&card.includes('自选设置'),card)
    await other.locator(change(2)).click()
    const text=await other.locator('#trait').innerText()
    assert(!text.includes(x.limit)&&!text.includes('这局可以试的原作操作'))
    assert.equal(await other.locator('#trait a').count(),0)
    await other.close()
    report.checks.push({mode,id:x.id,host:x.host,w,optional:true,downloadVerified:true,undo:true,redo:true,crossRemainsCustom:true})
  }
  for(const [i,item] of added.entries()){
    const key=mode+'-move-'+i,w=[390,1140,320][i%3],p=await open(desk,w,865,false)
    await awaitOpen(p,item.recipe,key)
    await verifyCopy(p,item.recipe,key)
    const selected=await p.locator('#roles .reference').first().innerText()
    assert(selected.includes(item.title))
    assert.equal(selected.includes('联想'),item.gate==='confirm',key)
    await p.locator(change(0)).click()
    const stored=p.locator(tag(item.action))
    await stored.waitFor()
    assert.equal(await stored.getAttribute('aria-pressed'),'true',key)
    await fit(p,'#trait')
    await p.close()
    report.checks.push({mode,id:item.id,action:item.action,w,gate:item.gate,scope:item.scope,downloadVerified:true})
  }
 }
 assert.equal(report.checks.length,24)
 assert.equal(report.files.length,40)
}catch(e){err=e}
await close(err)
