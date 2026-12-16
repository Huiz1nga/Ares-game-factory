// Only compare the local written attribution trail. No fetch or external sign-in.
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {isDeepStrictEqual as same} from 'node:util'
import {posts,creators} from '../../studio/highlights/editorial/catalog.mjs'
import {profiles} from '../../studio/forge/recipe.mjs'
import {games} from '../../library/database.mjs'
import {read,now,hashFiles,save,counts,root} from './lib.mjs'
const forge=readdirSync(join(root,'studio/forge')).filter(f=>/\.(mjs|html)$/.test(f)).map(f=>'studio/forge/'+f)
const files=['studio/highlights/editorial/catalog.mjs','studio/highlights/index.html','studio/highlights/feed.mjs',
  'studio/highlights/model.mjs','studio/highlights/share/index.mjs','library/dna/index.mjs','library/dna/review.json',...forge]
const before=hashFiles(files)
const registry=read('library/dna/review.json')
const review=new Map(registry.records.map(r=>[r.id,r]))
const original=read('checks/phase5b/catalog-first.json')
const body=f=>readFileSync(join(root,f),'utf8')
const feed=body(files[2]),header=body(files[1]),model=body(files[3])
const records=[],gaps=[],changed=[]
for(const [i,post] of posts.entries()){
  const first=original.reference[i]
  if(!same(post.ids,first.ids)||!same(post.options,first.options)||post.id!==first.id)gaps.push(post.id+' 原题变化')
  if(first.challenge!==post.challenge)changed.push(post.id)
  for(const [j,id] of post.ids.entries()){
    const ref=profiles.find(x=>x.id===id),g=games.find(x=>x.id===id),reviewer=review.get(id)
    const ok=!!ref&&!!g&&!!reviewer&&ref.title===g.title&&ref.source===reviewer.source
    if(!ok)gaps.push([post.id,id,'档案、百科身份或出处不符'])
    records.push({clip:post.id,role:['玩法','画面','操控'][j],id,title:ref?.title,level:reviewer?.level,source:ref?.source,
      localIdentity:ok,encyclopediaAlternative:g?.url!==ref?.source?g?.url:null,localReviewMethod:reviewer?.method})
  }
}
const findings={
  producers:creators.map(x=>x.name),producerTag:feed.includes('造场出品'),footer:header.match(/<footer><span>([^<]+)/)?.[1],
  explicitAutoPlayback:/自动操作|合成按键|程序输入|程序操作|自动操控|测试输入/.test(feed+header),
  localSaveOnly:model.includes('localStorage.setItem')&&feed.includes('只保存在这台设备'),
  opensAtStart:/instance=mountPlayer\(/.test(feed)&&feed.includes("$('#stage [data-start]').click()"),
  linksSameOriginal:feed.includes("$('#remix').href=toPath(recipe,id)")&&feed.includes("$('#after').href=toPath(p.recipe,p.id)"),
  directForgeReader:forge.filter(f=>/\bfromParams\b|[('"]mix['"]|[?&]mix=/.test(body(f))),
  directForgeSave:forge.filter(f=>/saveEdit\b|highlights\/model/.test(body(f))),
  claimedCounterStrings:[...(feed+'\n'+header+'\n'+JSON.stringify([creators,posts])).matchAll(/\d+(\.\d+)?[万千亿]?\s*(?:人赞|人喜欢|次观看|人玩过|人点赞|次播放|获赞|粉丝|赞|人收藏)|玩家投稿|真人实录|粉丝数|虚构点赞/g)].map(m=>m[0])}
if(findings.claimedCounterStrings.length)gaps.push('需复核统计文案')
const summary={entries:records.length,unique:new Set(records.map(x=>x.id)).size,
  levels:counts(records.map(x=>x.level)),roles:Object.fromEntries(['玩法','画面','操控'].map(k=>[k,counts(records.filter(x=>x.role===k).map(x=>x.level))])),
  alternatives:records.filter(r=>r.encyclopediaAlternative).map(x=>x.id),challengeEdits:changed}
const after=hashFiles(files)
if(!same(before,after))gaps.push('运行期间文件变化')
save(process.argv[2],{synthetic:true,humanEvidence:false,at:now(),before,after,records,summary,findings,gaps})
console.log(JSON.stringify({summary,findings,gaps}))
if(gaps.length)process.exitCode=1
