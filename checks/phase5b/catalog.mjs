// Independently reconcile the source, local remix model and offline assembly.
// All storage below is confined to an ephemeral Node Map.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
import {readFileSync} from 'node:fs'
import {posts,creators} from '../../studio/highlights/editorial/catalog.mjs'
import {feed,remixChoices,saveEdit,shelf,bookmarks,saveBookmarks,changed,toPath,fromParams} from '../../studio/highlights/model.mjs'
import {compact,readRecipe,plan} from '../../studio/forge/recipe.mjs'
import {assemble} from '../../studio/forge/export.mjs'
import {prove} from '../phase5/proof-200.mjs'
import {now,empty,save,sha,read,modules,factories,mode,key,hashFiles,counts} from './lib.mjs'
const files=[...modules,'studio/highlights/index.html','studio/highlights/feed.mjs','studio/highlights/editorial/catalog.mjs','studio/highlights/model.mjs','studio/highlights/share/index.mjs',
  'studio/forge/export.mjs','studio/forge/runtime.mjs','studio/forge/player.css']
const before=hashFiles(files),start=now()
const first=read('checks/phase5b/catalog-first.json')
const tapes=read('checks/phase5/batch-200-live.json').proofs
const store=new Map()
Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},configurable:true})
const issues=[],evidence=[]
function auditCopy(){
  const redFlags=[]
  for(const row of [...creators,...posts]){
    for(const [k,v] of Object.entries(row)){
      if(/like|fans|authorId|subscriber|viewCount|popularity|shares|followers?|avatarUrl|verified|heat|rank|comment/i.test(k))redFlags.push([row.id,k])
      if(typeof v==='string'&&/(?:真人|网友投稿|玩家投稿|本人实录|粉丝|人气榜|点赞数|热门排行|[0-9.万亿千]+\s*(?:次观看|人玩过|次转发|人点赞|获赞|赞|粉丝))/.test(v))
        redFlags.push([row.id,v])
    }
  }
  return redFlags
}
function route(id,r){
  const path=toPath(r,id),back=fromParams(new URL(path,'http://127.0.0.1').searchParams)
  assert.equal(back.postId,id)
  assert.deepEqual(back.recipe,r)
  assert.deepEqual(compact(readRecipe(back.recipe)),r)
  return {length:path.length,sha256:sha(path)}
}
async function packagePair(recipe){
  const p=readRecipe(recipe),pack=await assemble(recipe,u=>readFileSync(u,'utf8'))
  assert.equal(sha(pack.html),pack.recipe.sha256)
  assert.deepEqual(pack.recipe.applied,p.config)
  assert.deepEqual(compact(readRecipe(pack.recipe)),recipe)
  assert(pack.html.includes(JSON.stringify(p.config)))
  const parts=[...pack.html.matchAll(/data:text\/javascript;base64,([\w+/=]+)/g)].map(m=>sha(Buffer.from(m[1],'base64')))
  assert.deepEqual(parts,[before['production/forge/'+p.config.engine+'/index.mjs'],before['studio/forge/runtime.mjs']])
  return {hash:pack.recipe.sha256,bytes:Buffer.byteLength(pack.html),title:pack.recipe.title,embedded:parts}
}
function assess(post,c){
  const tape=tapes[key(c)],scene=factories[c.engine](c),opening=scene.snapshot()
  const scores=[],released=[],alignment=[],out=[],landings=[],inputs=[]
  let tick=0,prev=opening,previous=0,nAction=0,maxTurn=0,everOff=false
  for(const [mask,n] of tape.runs){
    const input=Object.fromEntries(Object.keys(empty).map((k,i)=>[k,Boolean(mask&(1<<i))]))
    if(prev.score===0&&mask&3)maxTurn=Math.max(maxTurn,n)
    if(previous&3&&!(mask&3))released.push(tick+1)
    previous=mask
    for(let i=0;i<n;i++){
      scene.step(1/60,input);tick++;inputs.push(mask)
      const s=scene.snapshot()
      if(input.action)nAction++
      if(s.landings>prev.landings)landings.push({tick,jumps:s.jumps,platform:s.platform,score:s.score})
      if(s.aligned&&!prev.aligned)alignment.push({tick,gate:s.gateIndex+1,mask})
      if(s.offRoad&&prev.score===0)everOff=true
      if(s.score!==prev.score){
        scores.push({tick,score:s.score,x:s.x,jumps:s.jumps,landings:s.landings,misses:s.misses,actionTicks:nAction,mask,nextXY:[Math.sign(s.dx||0),Math.sign(s.dy||0)]})
      }
      if(prev.score===1&&mask&15)out.push(tick)
      prev=s
    }
  }
  assert.equal(prev.status,'won')
  assert.deepEqual(scores.map(r=>r.score),[1,2,3,4,5])
  const observations={opening:opening.hint,tape:tape.inputHash,tick,scores,alignment,landings,firstRelease:released[0],maxFirstTurn:maxTurn,
    everOff,lastSecondGateAdjustment:out.at(-1)}
  let challenge=false
  const [a,b,d]=scores
  const at=t=>inputs[t-1]
  const edges=[a,b,d].map(x=>at(x.tick+1));observations.nextMasks=edges
  switch(post.id){
    case 'clip-01':challenge=inputs.slice(0,a.tick).includes(17)&&Boolean(edges[0]&2)&&b.score===2;break
    case 'clip-02':challenge=a.x>opening.x&&b.x<a.x&&b.jumps===2;break
    case 'clip-03':challenge=a.nextXY.every(v=>v<0)&&edges[0]===9&&b.misses===0;break
    case 'clip-04':challenge=!everOff&&released[0]<a.tick&&opening.hint.includes('左');break
    case 'clip-05':challenge=a.x>opening.x&&b.x>a.x&&d.x>b.x&&d.jumps===3;break
    case 'clip-06':challenge=d.misses===0&&nAction===0;break
    case 'clip-07':challenge=!everOff&&maxTurn<=12&&opening.hint.includes('左');break
    case 'clip-08':challenge=a.x>opening.x&&b.x>a.x&&d.x>b.x&&landings.length>=3&&landings.slice(0,3).every((s,i)=>s.jumps===i+1&&s.platform===i+1&&s.tick>=scores[i].tick);break
    case 'clip-09':challenge=at(1)===6&&edges[0]===9&&opening.dx>0&&opening.dy>0&&a.nextXY.every(k=>k<0)&&b.misses===0;break
    case 'clip-10':challenge=d.score===3;break
    case 'clip-11':challenge=scores.every((s,i)=>s.jumps===i+1&&Math.sign(s.x-(scores[i-1]?.x??opening.x))===(i%2?-1:1));break
    case 'clip-12':{
      const align=alignment.find(x=>x.gate===3)
      const release=inputs.slice(0,d.tick).findLastIndex(m=>m&15)+2
      observations.thirdGateRelease=release
      challenge=edges[1]===6&&b.nextXY.every(z=>z>0)&&d.misses===0&&align&&release>align.tick&&release<d.tick
      break
    }
  }
  return {...observations,challenge}
}
const markup=readFileSync(new URL('../../studio/highlights/index.html',import.meta.url),'utf8')
const feedCode=readFileSync(new URL('../../studio/highlights/feed.mjs',import.meta.url),'utf8')
const sourceLabels={footer:markup.match(/<footer>(.*?)<\/footer>/)?.[1],
  channel:feedCode.includes('造场出品'),fallback:feedCode.includes('画面预览'),
  activeRecipe:feedCode.includes('toPath(recipe,id)')&&feedCode.includes('toPath(p.recipe,p.id)'),
  staticCountClaims:[...(markup+feedCode).matchAll(/\d+[万千亿]?\s*(?:人赞|人喜欢|次观看|人玩过|人点赞|次播放|获赞|粉丝)/g)].map(x=>x[0])}
const redFlags=auditCopy()
if(redFlags.length)issues.push({redFlags})
assert.equal(posts.length,12)
assert.equal(new Set(posts.map(p=>p.id)).size,12)
assert.equal(creators.length,6)
assert.equal(bookmarks().size,0)
for(const p of posts){
  const row={id:p.id,author:p.author,challengeText:p.challenge,caption:p.caption}
  evidence.push(row)
  try{
    const item=feed.find(x=>x.id===p.id),original=first.reference.find(r=>r.id===p.id)
    assert(creators.some(x=>x.id===p.author))
    assert.deepEqual(item.recipe,{version:1,ids:original.ids,options:original.options})
    row.recipe=structuredClone(item.recipe)
    const {config}=plan(p.ids,p.options)
    assert.deepEqual(config,original.config)
    row.mode=mode(config)
    row.config=config
    row.challenge=assess(p,config)
    row.share=route(p.id,item.recipe)
    assert(!saveEdit(p.id,item.recipe))
    row.original=await packagePair(item.recipe)
    row.changes=[]
    for(const dim of ['world','feel']){
      const alternatives=remixChoices(item.recipe,dim)
      assert.equal(alternatives.length,dim==='world'?3:2)
      for(const x of alternatives){
        const q=readRecipe(x.recipe)
        assert.deepEqual(q.config,{...config,[dim]:x.key})
        assert.deepEqual(changed(item.recipe,x.recipe),[dim==='world'?'画面':'手感'])
        assert.deepEqual(p.ids.map((id,i)=>id!==q.ids[i]),[false,dim==='world',dim==='feel'])
        const transfer=route(p.id,x.recipe)
        const proof=prove(q.config)
        assert(proof.ok,proof.issue)
        const pack=await packagePair(x.recipe)
        assert.notEqual(pack.hash,row.original.hash)
        assert(saveEdit(p.id,x.recipe))
        assert.deepEqual(shelf()[0].recipe,x.recipe)
        row.changes.push({dim,value:x.key,ids:q.ids,hash:pack.hash,transfer,tape:proof.inputHash,
          tapesDiffer:proof.inputHash!==row.challenge.tape,firstPoint:proof.live.scores[0][0]})
      }
    }
    assert.deepEqual(item.recipe,row.recipe)
    if(!row.challenge.challenge)issues.push({id:p.id,message:'挑战需专项复核'})
  }catch(e){row.issue=e.message.slice(0,270);issues.push({id:p.id,message:row.issue})}
}
saveBookmarks([posts[0].id,posts[0].id])
assert.deepEqual([...bookmarks()],[posts[0].id])
saveBookmarks([])
const after=hashFiles(files)
if(!same(before,after))issues.push('运行中源码变化')
const report={synthetic:true,humanEvidence:false,start,finish:now(),before,after,redFlags,sourceLabels,evidence,issues,localOnly:{
  changedStored:shelf().length,favoritesAfterRemoval:bookmarks().size},counts:{
  channels:counts(evidence.map(r=>r.author)),engines:counts(evidence.map(r=>r.config?.engine)),worlds:counts(evidence.map(r=>r.config?.world)),
  feel:counts(evidence.map(r=>r.config?.feel)),patterns:counts(evidence.map(r=>r.config?.pattern)),
  modes:new Set(evidence.map(r=>r.mode)).size,uniqueSources:new Set(posts.flatMap(p=>p.ids)).size,
  originalPairs:evidence.filter(r=>r.original).length,challengeChecks:evidence.filter(r=>r.challenge?.challenge).length,
  variants:['world','feel'].map(dim=>{const a=evidence.flatMap(x=>x.changes||[]).filter(x=>x.dim===dim)
    return {dim,total:a.length,changedTape:a.filter(x=>x.tapesDiffer).length,uniqueHashes:new Set(a.map(x=>x.hash)).size}})}}
save(process.argv[2],report)
console.log(JSON.stringify({counts:report.counts,localOnly:report.localOnly,issues:issues.slice(0,4)}))
if(issues.length)process.exitCode=1
