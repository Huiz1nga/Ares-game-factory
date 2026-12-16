// 来源后绑定。允许生成新清单，不改变实机、决策、时间线或现有来源指纹。
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {readRecipe,plan,compact} from '../../forge/all.mjs'
import {assemble} from '../../forge/export.mjs'
import {signature,channels} from '../model.mjs'
import {posts} from './catalog.mjs'
import {base,read,specs,hash,digest,expand} from './choreography.mjs'
import {all} from './recording.mjs'
import {sourceFor,art} from './renderer.mjs'
import {reprise} from './reprise.mjs'

const clean=v=>JSON.parse(JSON.stringify(v))
export async function bundle(save=false){
  const roll=await all(),origins=read('./origins.json')
  assert.deepEqual(read('./timeline.json'),Object.fromEntries(roll.map(r=>[r.clip.id,r.timeline])))
  assert.deepEqual(read('./choices.json'),roll.map(r=>r.evidence))
  const recipes=[],clips=[],scenes={},authors={},cuts={}
  const put=(path,obj)=>{
    if(save)writeFileSync(base(path),JSON.stringify(obj,null,2)+'\n')
    else assert.deepEqual(read(path),clean(obj))
  }
  if(save)mkdirSync(base('./recipes/'),{recursive:true})
  assert.equal(posts.length,roll.length)
  for(const [i,item] of roll.entries()){
    const {clip:c,evidence,component,timeline}=item
    const {id,ids,author,options,caption,challenge,tag}=posts[i]
    const req=specs[i]
    assert.deepEqual([id,author,caption,challenge,tag],[c.id,c.author,c.caption,c.challenge,options.picks[0].startsWith('~')?'作者改编':c.tag])
    assert.ok(channels.has(author))
    authors[author]=channels.get(author).name
    assert.deepEqual(ids,req.ids)
    assert.equal(new Set(ids).size,3)
    assert.deepEqual(options.picks,req.keys)
    const source=plan(ids,options)
    assert.equal(source.status,'ready')
    assert.deepEqual(source.tentative,source.selections[0].proof?.decision==='confirm'?[0]:[])
    assert.deepEqual(source.missing,[])
    assert.deepEqual(source.selections.map(s=>s.key),options.picks)
    const manual=options.picks[0].startsWith('~')
    assert.equal(options.picks[0].replace(/^~/,''),c.engine+'.'+c.pattern)
    assert.ok(manual?source.selections[0].mode==='custom':['rule','dossier'].includes(source.selections[0].mode))
    assert.deepEqual(source.selections.slice(1).map(s=>s.mode),['dossier','dossier'])
    if(!manual)assert.ok(['pass','confirm'].includes(source.selections[0].proof.decision))
    for(const n of [1,2])assert.equal(source.selections[n].proof.decision,'pass')
    const recipe={version:1,ids,options}
    assert.deepEqual(source.config,c.config)
    assert.deepEqual(readRecipe(recipe).config,c.config)
    assert.deepEqual(readRecipe(compact(source)).config,c.config)
    const {recipe:exported,html}=await assemble(recipe,url=>readFileSync(url,'utf8'))
    assert.equal(hash(html),exported.sha256)
    assert.deepEqual(exported.applied,c.config)
    assert.deepEqual(readRecipe(exported).config,c.config)
    assert.equal(signature(recipe),timeline.sig)
    assert.ok(expand(timeline.runs).length>=c.lastTick)
    assert.deepEqual(component,origins[i].component)
    assert.equal(evidence.traceHash,origins[i].traceHash)
    const bytes=readFileSync(base('../../../'+component.path))
    assert.equal(component.sha256,hash(bytes))
    assert.deepEqual(art,origins[i].art)
    const create=(await import('data:text/javascript;base64,'+bytes.toString('base64'))).createScene
    scenes[c.engine]=sourceFor(create.toString(),false)
    const note=c.config.composition?'造场出品 · 编辑部脚本操作，采用原创自选构图。':manual?'造场出品 · 作者改编。编辑部自行选择玩法，不代表参考作品的原有规则。':source.tentative.length?'造场出品 · 编辑部手选改编。该玩法需要手动确认。':'造场出品 · 编辑部脚本操作。玩法按造场配方生成。'
    const supplied={...recipe,title:source.title,applied:c.config}
    put('./recipes/'+id+'.json',supplied)
    const {firstTick,lastTick,frames}=timeline
    cuts[id]=[c.engine,c.pattern,firstTick,lastTick,c.hero.tick,c.handoff.tick]
    const scores=evidence.maskEvents.filter(([t,,score],k,a)=>t>firstTick&&score>(a[k-1]?.[2]??0)).map(([t,,n])=>[t,n])
    assert.ok(scores.length>0)
    const proof={inputHash:digest(timeline.runs),totalTicks:lastTick,scores,finalHash:evidence.endHash}
    const roles=source.selections.map((sel,n)=>({id:ids[n],key:sel.key,mode:sel.mode,origin:sel.origin,decision:sel.proof?.decision??'manual'}))
    recipes.push({id,ids,options,config:c.config,modulePath:component.path,moduleSha256:component.sha256,proof,roles,note,tentative:source.tentative,
      cut:{firstTick,lastTick,frames,stride:2,seconds:frames/30,stillTick:c.hero.tick,handoffTick:c.handoff.tick,scores,events:evidence.maskEvents}})
    clips.push({...c,topic:c.tag,tag,recipe,note})
  }
  put('./recipes.json',recipes)
  const manifest=`// 造场出品 · 本地素材。主站入口由上层片库管理。
import {creators,posts} from './catalog.mjs'
export {creators,posts}
export const season={base:'./season12/',creators,posts}
export const cuts=${JSON.stringify(cuts,null,2)}
export const clips=${JSON.stringify(clips,null,2)}
export const manifest={credit:'造场出品',synthetic:true,humanEvidence:false,width:1280,height:720,fps:30,hz:60,
  timeline:'./timeline.json',recipes:'./recipes.json',origins:'./origins.json',choices:'./choices.json',clips}
`
  const bonus=await reprise(roll)
  put('./reprise.json',bonus)
  const standalone=clips.map((clip,i)=>({clip,reprise:bonus.find(x=>x.id===clip.id),author:authors[clip.author],timeline:roll[i].timeline,otherRuns:roll[i].evidence.alternateRuns}))
  const player='// 仅供本地试片。原场景函数直接取自对应交付版本，未重写玩法。\n'+
    'const rescueGames={'+Object.entries(scenes).map(([key,fn])=>key+':'+fn).join(',\n')+'}\nconst rescueClips='+JSON.stringify(standalone)+'\n'
  for(const [path,text] of [['./manifest.mjs',manifest],['./scenes.js',player]]){
    if(save)writeFileSync(base(path),text)
    else assert.equal(hash(readFileSync(base(path))),hash(text),path+' 与录制源不一致')
  }
  return clips
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const clips=await bundle(process.argv.includes('--record'))
  console.log('配方、输入、来源锁定通过',clips.map(c=>c.id))
}
