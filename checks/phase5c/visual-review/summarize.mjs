import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const root=new URL('../../../.local/visual-review/',import.meta.url)
const evidence=new URL('evidence/',import.meta.url)
const digest=file=>readFile(file).then(b=>createHash('sha256').update(b).digest('hex'))
const read=label=>readFile(new URL(label+'/review.json',root),'utf8').then(JSON.parse)
const [main='paired',other='chosen']=process.argv.slice(2)
for(const n of [main,other])assert.match(n,/^[a-z0-9_-]+$/i)
const summary={synthetic:true,measure:'Canvas fillText with at least 11% glyph box overlap; CSS px under 12 is a review flag only.',sets:{}}
const views=[]
const tiny=c=>c.run.text.filter(t=>/\p{Script=Han}/u.test(t.str)&&t.px<12)
const covered=s=>s.text.filter(t=>t.overlaps.length)
const start=s=>s.ready.items.find(i=>i.key==='start')
const rowNames=['start','pause','reset','full','audio','action','up','left','right','down']
function stats(list){
  const names=f=>list.filter(f).map(c=>c.engine)
  const chars=list.flatMap(c=>c.run.text.filter(t=>/\p{Script=Han}/u.test(t.str)))
  return {n:list.length,canvas:list[0].run.canvas.w,
    centerMiss:names(c=>c.firstTap!=='playing'),partialHit:names(c=>start(c).good<9),
    blockedProbe:names(c=>c.blockedProbe?.state==='ready'),usedKeyboardFallback:names(c=>c.unreachable),
    guide:names(c=>c.ready.hasGuide).length,readyText:names(c=>covered(c.ready).length),
    runText:names(c=>covered(c.run).length),lowSize:names(c=>tiny(c).length),
    labels:chars.length,below12:chars.filter(t=>t.px<12).length,
    preScroll:names(c=>c.readyBeforeScroll||c.runBeforeScroll),
    activePadMiss:names(c=>c.run.items.some(i=>rowNames.includes(i.key)&&!i.hits)),
    canvasDirect:names(c=>c.run.direct),tapMismatch:names(c=>c.run.direct&&
      ['x','y','w','h'].some(k=>Math.abs(c.run.canvas[k]-c.run.tapSpace[k])>1)),
    outside:names(c=>[...c.ready.items,...c.run.items].some(i=>i.onScreen<99||i.overflow)),
    padOrHudOnCanvas:names(c=>c.run.items.some(i=>i.canvasPct>.01))}
}
for(const name of [main,other]){
  const a=await read(name),b=await read(name+'-candidate')
  assert.deepEqual(a.assets,b.assets)
  assert.equal(b.css,await digest(new URL('candidate.css',import.meta.url)))
  assert.equal(b.copy,await digest(new URL('touch-copy.mjs',import.meta.url)))
  for(const pack of [a,b]){
    assert.deepEqual(pack.errors,[])
    assert.equal(pack.cases.length,(name===main?21*5:7*4))
    for(const c of pack.cases){
      assert.ok(!c.failure,JSON.stringify(c.failure))
      assert.equal(c.ready.title,c.title)
      assert.equal(c.run.status,'playing')
      for(const shot of [c.ready,c.run]){
        assert.equal(await digest(new URL(pack.label+'/'+shot.frame,root)),shot.hash)
      }
    }
  }
  const group=summary.sets[name]={browser:a.browser,head:a.head,start:a.start,end:b.end,
    sources:Object.fromEntries(Object.entries(a.assets).filter(([k])=>/\/(runtime\.mjs|player\.css|app\.mjs|forge\.css|gestures\/index\.mjs)$/.test(k)||k.startsWith('/production/forge/')).map(([k,r])=>[k,r.hash])),
    candidateCss:b.css,candidateCopy:b.copy,rows:{}}
  for(const w of a.sizes){
    const baseline=a.cases.filter(c=>c.width===w),candidate=b.cases.filter(c=>c.width===w)
    group.rows[w]={before:stats(baseline),candidate:stats(candidate)}
    for(const c of baseline){
      const d=candidate.find(i=>i.engine===c.engine)
      assert.deepEqual(c.config,d.config)
      assert.equal(c.ready.canvas.w,d.ready.canvas.w)
      for(const mode of ['ready','run']){
        const compact=v=>({time:v[mode].time,img:(v===c?name:name+'-candidate')+'/'+v[mode].frame,
          text:covered(v[mode]).map(t=>t.str),guide:v.ready.hasGuide,hit:start(v).good,
          center:v.firstTap==='playing',fallback:!!v.unreachable,op:v.key,hint:v.run.hint})
        views.push({group:name,width:c.width,height:c.height,mode,engine:c.engine,title:c.title,pattern:c.config.pattern,
          url:c.url,before:compact(c),after:compact(d)})
      }
    }
    const {before,candidate:post}=group.rows[w]
    console.log(name,w,'中心未启动、准备压字、运行压字、开局说明可见',...[before,post].map(s=>
      [s.centerMiss.length,s.readyText.length,s.runText.length,s.guide].join('/')),'候选需滚动',post.preScroll.length,
      '候选操作/点按定位/画布覆盖异常',post.activePadMiss.length,post.tapMismatch.length,post.padOrHudOnCanvas.length,post.outside.length)
  }
}
const out=new URL(main+'-summary.json',root)
await writeFile(out,JSON.stringify(summary,null,2)+'\n')
const page=(await readFile(new URL('viewer.html',import.meta.url),'utf8')).replace('/*REPORT*/[]',()=>JSON.stringify(views).replaceAll('<','\\u003c'))
await writeFile(new URL(main+'-index.html',root),page)
if(process.argv.includes('--keep')){
  await mkdir(evidence,{recursive:true})
  await copyFile(out,new URL('metrics.json',evidence))
  for(const [set,file] of [[main,'logic-844-ready'],[main,'deck-780-run'],[main,'story-360-ready'],
    [main,'pulse-360-run'],[other,'logic-360-ready'],[main,'workshop-1440-ready'],[main,'settle-390-ready']]){
    for(const key of ['','-candidate']){
      await copyFile(new URL(set+key+'/'+file+'.png',root),new URL(file+key+'.png',evidence))
    }
  }
}
console.log(fileURLToPath(out),views.length*2,'张截图已核对')
