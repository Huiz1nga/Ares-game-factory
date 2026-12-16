// 独立验证。链接真实 plan / assemble / makePortable 的源码到隔离依赖图。
// 使用内部合成行，不加载百科、任务库、历史样本或任何已保存的配方。
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {relayGame,relayActions,relayChoice,relayPlayerSource,isRelayPlan,loadRelay} from './index.mjs'
import {controlScheme,describeMechanism,describeResponse,openingPrompt} from '../author/index.mjs'
import {makeDriver} from '../adapter.mjs'
import {createScene as native} from '../index.mjs'
import {gameSource} from '../../../../studio/forge/embed.mjs'
import * as portableEditor from '../../../../studio/highlights/portable/editor.mjs'
import {goalsFor} from '../../../goals/index.mjs'
import {authorChoice} from '../../../../fusion/weave/intent.mjs'
import {games,available,labels,worldName} from '../../../../fusion/weave/components.mjs'

if(!vm.SourceTextModule)throw Error('请运行 node --experimental-vm-modules verify.mjs')
const root=new URL('../../../../',import.meta.url)
const local=path=>new URL(path,root)
const read=url=>{
  if(!['production/forge/relay/index.mjs','studio/forge/runtime.mjs','studio/forge/player.css',
       'studio/forge/finish.mjs'].some(p=>local(p).href===url.href))throw Error('未列入本地组件的文件')
  return readFileSync(url,'utf8')
}
const rows=['alpha','beta','gamma'].map((k,i)=>({id:'synthetic-'+k,title:'合成参考'+i,genre:'',tags:[],available:[[],[],[]]}))
const ids=rows.map(r=>r.id)
const catalog={
  profiles:rows,byId:new Map(rows.map(r=>[r.id,r])),
  offer:(row,i,key)=>row&&typeof key==='string'&&(i===0?relayChoice(i,key):authorChoice(i,key))||null,
  describe:(v,i)=>v&&i===0?relayGame.variants[v.pattern]:v?.reason||'待补充',
  label:()=>'',question:()=>null,search:()=>false
}
const classic={roles:['玩法','画面','手感'],presets:{},labels:{},defaults:{seed:42,target:5,difficulty:'normal'},
  compact:p=>({version:1,ids:p.ids,options:p.options})}
const bindings={
  'production/goals/index.mjs':{goalsFor},
  'studio/forge/extended.mjs':classic,
  'studio/forge/language.mjs':{anchorIdea:()=>{throw Error('自选不走自然语言推断')}},
  'fusion/weave/catalog.mjs':catalog,
  'fusion/weave/components.mjs':{games:{...games,relay:relayGame},available,labels:{...labels,relay:relayGame.label},worldName},
  'fusion/weave/evidence.mjs':{artFor:v=>v.reason,responseFor:describeResponse,boundary:()=>relayGame.omits},
  'studio/forge/embed.mjs':{gameSource,playerSource:relayPlayerSource},
  'studio/highlights/portable/editor.mjs':portableEditor,
  'library/decision-contracts/index.mjs':{describeMechanism}
}
const modules=new Map()
for(const [path,b] of Object.entries(bindings)){
  const keys=Object.keys(b)
  modules.set(local(path).href,new vm.SyntheticModule(keys,function(){
    for(const key of keys)this.setExport(key,b[key])
  },{identifier:local(path).href}))
}
async function load(path){
  const url=local(path)
  const module=new vm.SourceTextModule(readFileSync(url,'utf8'),{
    identifier:url.href,initializeImportMeta(meta){meta.url=url.href}
  })
  await module.link((name,from)=>{
    const next=modules.get(new URL(name,from.identifier).href)
    if(!next)throw Error('请先复核新增的宿主导入 '+name)
    return next
  })
  await module.evaluate()
  modules.set(url.href,module)
  return module.namespace
}
const plans=await load('studio/forge/all.mjs')
const {assemble}=await load('studio/forge/export.mjs')
const {makePortable}=await load('studio/highlights/portable/index.mjs')
const save=process.argv.includes('--save')
const digest=s=>createHash('sha256').update(s).digest('hex')
function store(file,body){
  const url=new URL('examples/'+file,import.meta.url)
  if(save)writeFileSync(url,body,{flag:'wx'})
  // 交付版留在目录中，主线后续有变化只报告，不覆盖旧版本。
  if(save||process.argv.includes('--check-files'))assert.equal(digest(readFileSync(url)),digest(body),file+' 字节有变')
}
async function unpack(html){
  assert.match(html,/connect-src 'none'/)
  assert.doesNotMatch(html,/synthetic-|合成参考|<script[^>]+src=/)
  const imports=Array.from(html.matchAll(/from "(data:text\/javascript;base64,[A-Za-z0-9+/=]+)"/g),m=>m[1])
  assert.equal(imports.length,2)
  for(const uri of imports){
    const code=Buffer.from(uri.split(',')[1],'base64').toString()
    assert.doesNotMatch(code,/makeDriver|nextMove|authorChoice|synthetic-|合成参考|\bfetch\s*\(|from\s*["'](?:\.\.?\/|https?:)/)
  }
  const [{createScene},player]=await Promise.all(imports.map(uri=>import(uri)))
  return {createScene,player}
}
function configFrom(html,id){
  const match=html.match(new RegExp('<script type="application/json" id="'+id+'">([^<]*)</script>'))
  assert.ok(match)
  return JSON.parse(match[1])
}
function exercise({createScene,player},config){
  const scene=createScene(config),begin=scene.snapshot()
  assert.deepEqual(begin,native(config).snapshot())
  assert.deepEqual(player.controlScheme(config),controlScheme(config))
  assert.deepEqual(player.openingPrompt(config,begin),openingPrompt(config,begin))
  const touch=player.createGestures(config)
  assert.equal(touch.tap(852,493,begin),true)
  assert.deepEqual(touch.step(begin),{action:true})
  const gesture=player.createGestures(config)
  if(config.pattern==='pulse')assert.equal(gesture.tap(480,282,begin),true)
  else{
    const {x,y}=begin.platforms[begin.active][begin.start+begin.direction]
    assert.equal(gesture.tap(x,y,begin),true)
  }
  for(let t=0;t<26;t++)scene.step(1/60,gesture.step(scene.snapshot())||{})
  const moved=scene.snapshot()
  assert.ok(config.pattern==='pulse'?moved.lastStroke:moved.moves===1)
  gesture.clear();scene.reset()
  assert.deepEqual(scene.snapshot(),begin)
  const drive=makeDriver(config),frames=[]
  let s=scene.snapshot()
  while(s.status==='playing'&&s.tick<3600){
    const key=drive(s,s.tick)
    frames.push(key);scene.step(1/60,key);s=scene.snapshot()
  }
  assert.equal(s.status,'won')
  assert.equal(s.score,config.target)
  scene.reset()
  assert.deepEqual(scene.snapshot(),begin)
  for(const key of frames)scene.step(1/60,key)
  assert.deepEqual(scene.snapshot(),s)
  return {action:player.controlScheme(config)[0],frames:frames.length,score:s.score}
}
const receipts=[]
for(const {pattern,code} of relayActions){
  const recipe={version:1,ids,options:{seed:137,target:5,difficulty:'normal',picks:['~'+code,'~ink.base','~flow.standard']}}
  const plan=plans.readRecipe(recipe)
  assert.ok(isRelayPlan(plan))
  assert.equal((await loadRelay(plan)).createScene,native)
  assert.deepEqual(plans.compact(plan),recipe)
  const standard=await assemble(recipe,read)
  assert.equal(digest(standard.html),standard.recipe.sha256)
  const serialized=JSON.parse(JSON.stringify(standard.recipe))
  const recovered=plans.readRecipe({...serialized,applied:{engine:'other'},sha256:'invalid'})
  assert.deepEqual(recovered.config,plan.config)
  assert.equal((await assemble(serialized,read)).html,standard.html)
  const revised={...recipe,options:{...recipe.options,picks:['~'+code,'~dusk.base','~weight.standard']}}
  const changed=await assemble(revised,read)
  assert.notEqual(changed.recipe.sha256,standard.recipe.sha256)
  assert.equal(changed.recipe.applied.feel,'weight')
  assert.equal(changed.recipe.applied.world,'dusk')
  exercise(await unpack(changed.html),changed.recipe.applied)
  const embedded=JSON.parse(standard.html.match(/mountPlayer\(document.getElementById\("screen"\),createScene,(\{[^<]*?\}),createGestures/)[1])
  assert.deepEqual(embedded,plan.config)
  const proof=exercise(await unpack(standard.html),embedded)
  store(pattern+'.html',standard.html)
  const share=await makePortable(recipe,read),shared=await unpack(share.html)
  const config=configFrom(share.html,'zc-config'),variations=configFrom(share.html,'zc-variations')
  assert.deepEqual(config,plan.config)
  assert.equal(share.filename,'zaochang-remix-relay-'+portableEditor.revisionTag(config)+'.html')
  const remixes=relayActions.map(({pattern:next})=>{
    const edited={...config,pattern:next},rule=describeMechanism(edited)
    assert.deepEqual(variations[next],{verb:rule.verb,choice:rule.choice,cost:rule.cost})
    return {pattern:next,...exercise(shared,edited)}
  })
  assert.deepEqual(exercise(shared,config),proof)
  // 每条分支都实际生成并解包。只保存一份可切三分支的分享版。
  if(pattern==='sweep')store('remix.html',share.html)
  receipts.push({pattern,...proof,sha256:digest(standard.html),portable:share.filename,portableSHA256:digest(share.html),remixes})
}
const bad={version:1,ids,options:{picks:[null,'~ink.base','~flow.standard']}}
assert.equal(plans.plan(ids,bad.options).status,'blocked')
for(const k of [null,'relay','relay.sweep','@relay','@relay.switch','?relay.pulse','~relay','~relay.fake','~relay.pulse.more']){
  await assert.rejects(assemble({...bad,options:{picks:[k,...bad.options.picks.slice(1)]}},read))
}
await assert.rejects(makePortable({...bad,options:{challenge:'decision',picks:['~relay.switch',...bad.options.picks.slice(1)]}},read))
store('receipts.json',JSON.stringify(receipts,null,2)+'\n')
console.log(receipts.map(v=>[v.pattern,v.action,v.frames,v.score,v.remixes.map(m=>m.action).join('/')]))
