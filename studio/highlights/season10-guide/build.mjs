// 只在本目录写入。产品按键和场景只读，所有标题、改法、观测点在 edits.mjs。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync,gunzipSync} from 'node:zlib'
import {clips} from '../season10/manifest.mjs'
import {notes} from './edits.mjs'
import {readRecipe,compact} from '../../forge/all.mjs'
import {makePortable} from '../portable/index.mjs'
import {play,expand} from '../reel-maker/select.mjs'
import {changed} from '../model.mjs'
const url=f=>new URL(f,import.meta.url),json=f=>JSON.parse(readFileSync(url(f)))
const timelines=json('../season10/timeline.json'),origins=json('../season10/origins.json')
const sha=b=>createHash('sha256').update(b).digest('hex')
const digest=obj=>sha(JSON.stringify(obj))
const data=[],receipts=[],archives={}
function emit(path,text){
  if(process.argv.includes('--build'))writeFileSync(url(path),text)
  else assert.equal(sha(readFileSync(url(path))),sha(text),path+' 已变化')
}
function edit(base,pick){
  const next=structuredClone(base)
  if(['easy','hard'].includes(pick))next.options.difficulty=pick
  else if(['weight','snap'].includes(pick))next.options.picks[2]='~'+pick+'.standard'
  else next.options.picks[0]='~'+base.options.picks[0].replace(/^~/,'').split('.')[0]+'.'+pick
  return next
}
const peek=(s,k)=>{let x=k.split('.').reduce((p,n)=>p[n],s);return typeof x==='number'?+x.toFixed(2):x}
const configDiff=(x,y)=>[...new Set([...Object.keys(x),...Object.keys(y)])].filter(k=>JSON.stringify(x[k])!==JSON.stringify(y[k]))
function difference(base,next){
  const diff=configDiff(base,next)
  assert.equal(diff.length,1,'每个改法只能动一个配置字段')
  assert.ok(['pattern','feel','difficulty'].includes(diff[0]),'仅换标题或颜色不能作为改法')
  return diff[0]
}
assert.equal(clips.length,notes.length)
for(const [i,c] of clips.entries()){
  const {id,config:base,recipe:original,firstTick,lastTick}=c,t=timelines[id],o=origins[i],input=expand(t.runs)
  const source=url('../../../'+o.component.path)
  assert.equal(sha(readFileSync(source)),o.component.sha256)
  for(const path of [c.video,c.poster])assert.equal(sha(readFileSync(url('../season10/'+path))),o.media[path])
  const {createScene}=await import(source)
  const raw=play(()=>createScene(base),input)
  assert.equal(input.length,lastTick)
  assert.equal(digest(raw.map(digest)),o.traceHash)
  const variants=[]
  for(const [n,[editKey,tick,action,effect,tip,claims]] of notes[i].entries()){
    const recipe=edit(original,editKey),plan=readRecipe(recipe),config=plan.config
    const key=id+'-'+(n?'b':'a'),kind=difference(base,config),roles=plan.selections.map(s=>s.key)
    assert.deepEqual(recipe.ids,original.ids)
    assert.deepEqual(roles,recipe.options.picks)
    assert.deepEqual(readRecipe(compact(plan)).config,config)
    assert.equal(changed(original,recipe).length,1)
    assert.ok(tick>=firstTick&&tick<=lastTick&&(tick-firstTick)%2===0)
    const states=play(()=>createScene(config),input)
    assert.ok(states.length>tick)
    const facts=Object.fromEntries(Object.keys(claims).map(k=>[k,[peek(raw[tick],k),peek(states[tick],k)]]))
    assert.deepEqual(facts,claims,key+' 断言不符 '+JSON.stringify(facts))
    assert.ok(Object.values(facts).some(([x,y])=>x!==y))
    const pack=await makePortable(recipe)
    const embedded=JSON.parse(pack.html.match(/id="zc-config">([^<]+)</)[1])
    assert.deepEqual(embedded,config)
    // 同一玩法的两个文件仅配置不同。共用压缩模板，按原始字段顺序还原，逐字节核对。
    const marker='__ZC_EMBED_CONFIG__'
    const payload=JSON.stringify(embedded)
    const template=pack.html.replace('id="zc-config">'+payload+'<','id="zc-config">'+marker+'<')
    const zipped=gzipSync(template,{level:9})
    archives[id]??=zipped.toString('base64')
    assert.equal(gunzipSync(Buffer.from(archives[id],'base64')).toString().replace(marker,payload),pack.html)
    const label={pattern:'改玩法',feel:'改手感',difficulty:'改难度'}[kind]
    const note=kind==='difficulty'?'原三款 · '+(plan.tentative.length?'玩法手选 · ':'')+(config.difficulty==='hard'?'挑战':'轻松'):'原三款 · 编辑自选'+(kind==='pattern'?'玩法':'手感')
    const item={key,action,effect,tip,kind,label,note,recipe,config:embedded,tick,seek:(tick-firstTick+1)/60,filename:pack.filename,sha256:sha(pack.html)}
    variants.push(item)
    const s=states.at(-1)
    receipts.push({key,roles,kind,tick,facts,config,sourceSha:o.component.sha256,videoSha:o.media[c.video],inputs:digest(t.runs),
      rawTrace:o.traceHash,variantTrace:digest(states.map(digest)),rawFrame:digest(raw[tick]),variantFrame:digest(states[tick]),
      originalEnd:lastTick,variantEnd:states.length-1,status:s.status,score:s.score,htmlSha:item.sha256})
  }
  assert.notDeepEqual(variants[0].config,variants[1].config)
  data.push({id,caption:c.caption,subject:c.name,author:c.author,recipe:original,firstTick,lastTick,video:'../season10/'+c.video.slice(2),poster:'../season10/'+c.poster.slice(2),variants})
  console.log(id,variants.map(v=>v.key+' '+v.kind+' T'+v.tick).join(' | '))
}
const rejected=[]
for(const [reason,patch] of [['只换场景',{world:'ink'}],['没改设置',{}],['同时换规则和难度',{pattern:'switch',difficulty:'hard'}]]){
  const base=clips[0].config
  assert.throws(()=>difference(base,{...base,...patch}))
  rejected.push(reason)
}
const only=data[0].variants[0].recipe
assert.throws(()=>readRecipe({...only,ids:Array(3).fill(only.ids[0])}))
rejected.push('同一参考重复三次')
emit('./catalog.mjs','// 造场出品。纯数据，无启动副作用。\nexport const choices='+JSON.stringify(data,null,2)+'\n')
emit('./offline.js','// 由 build.mjs 生成。仅含编辑数据与正式离线分享版文件，不含视频。\nconst guideData='+JSON.stringify(data)+'\nconst archives='+JSON.stringify(archives)+'\n')
emit('./proof.json',JSON.stringify({author:'造场出品',hz:60,fps:30,synthetic:true,receipts,rejected},null,2)+'\n')
console.log('双路实机验证通过',receipts.length,'拒绝',rejected.length)
