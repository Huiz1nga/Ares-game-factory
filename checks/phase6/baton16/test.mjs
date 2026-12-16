// Independent replay: do not use a saved state, reward override or the player's DOM.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import {decodeStep,encodeStep} from '../../../studio/highlights/portable/transfer.mjs'
import {clipCommands} from '../../../studio/highlights/portable/cuts.mjs'
import {makePortable} from '../../../studio/highlights/portable/index.mjs'
import {lookup} from '../../../studio/highlights/model.mjs'
import {moments} from '../../../studio/highlights/moments.mjs'
import {available,plan,presets} from '../../../studio/forge/all.mjs'
import {trace,buttons,apply,factory} from '../../phase5c/playback.mjs'
import {readFileSync} from 'node:fs'
const kit=batonKit(),c=lookup.get('clip-89').config,make=await factory(c)
const runs=clipCommands('clip-89',kit.tag(c)),point=kit.seal(make,c,runs)
const read=f=>JSON.parse(readFileSync(new URL('../'+f,import.meta.url),'utf8'))
const cut=(r,n)=>{const a=[];for(const [m,k]of r){if(n<=0)break;a.push([m,Math.min(k,n)]);n-=k}return a}

test('受支持的审核片段逐字段复验，无动作的切点继续保留限制',async()=>{
  const skipped=[]
  for(const [id,m]of moments){
    const {config}=lookup.get(id),runs=clipCommands(id,kit.tag(config))
    if(!runs){skipped.push(id);continue}
    const create=await factory(config)
    const raw=kit.seal(create,config,runs)
    const r=kit.open(create,config,decodeStep(encodeStep(raw,config),config))
    const base=create(config)
    apply(base,runs)
    assert.equal(r.count,m.tick,id)
    assert.deepEqual(base.snapshot(),r.s,id)
    assert.equal(clipCommands(id,kit.tag({...config,seed:config.seed+1})),null)
    assert.equal(kit.open(create,{...config,seed:config.seed+1},raw),null)
  }
  assert.deepEqual(skipped,['clip-87'])
  assert.equal(moments.size-skipped.length,41)
})

test('目标、配置、掩码、长度、结束校验或格式改变时拒绝，禁止导入得分',async()=>{
  assert(point)
  for(const x of [{v:2},{runs:[]},{runs:[[0,60]]},{runs:[[-1,8]]},{runs:[[32,2]]},{runs:[[1,0]]},
    {runs:[[1,10],[1,4]]},{runs:[[16,1.5]]},{runs:[[1,3601]]},{runs:[[4,3600],[1,1]]},{runs:[[1,4,0]]},
    {score:3},{text:'<script>'},{end:'wrong'},{code:'99999999'},{end:'00000000'},{runs:[[4,18]]}]){
    assert.equal(kit.open(make,c,{...point,...x}),null,JSON.stringify(x))
  }
  for(const change of [{engine:'story'},{pattern:'sweep'},{seed:409},{world:'neon'},{difficulty:'easy'},
    {feel:'snap'},{tempo:'think'},{look:'pixel'},{grade:[5,4,3]},{target:7},{challenge:'decision'},{composition:'station'}]){
    assert.equal(kit.clean(point,{...c,...change}),null)
  }
  assert.equal(kit.supported({engine:'relay'}),false)
  for(const data of [null,'','#step1-a','x'.repeat(9700),encodeStep(point,c)+'!','#step1-'+point.code+'-'+point.end+'-AAA']){
    assert.equal(decodeStep(data,c),null)
  }
  for(const r of [[[2,3600]],Array.from({length:3600},(_,i)=>[(i%2)+1,1])]){
    const ref={...point,runs:r}
    assert.deepEqual(decodeStep(encodeStep(ref,c),c),ref)
  }
  await assert.rejects(makePortable(lookup.get('clip-89').recipe,undefined,{point:{...point,score:100}}))
  const normal=await makePortable(lookup.get('clip-89').recipe)
  const share=await makePortable(lookup.get('clip-89').recipe,undefined,{point})
  assert.notEqual(normal.filename,share.filename)
  assert.match(normal.html,/id="zc-baton">null</)
  assert(!share.html.includes('http://')&&!share.html.includes('https://'))
})

test('只有本人在原片后动过才开放转交，重开清空，上限后拒绝，未知输入不截取',()=>{
  const tr=kit.track(make(c))
  apply(tr.scene,runs);tr.afterPrefix()
  assert.equal(tr.pin(make,c),null)
  apply(tr.scene,[[16,3],[0,27]])
  assert(tr.pin(make,c).point)
  tr.scene.reset()
  assert.equal(tr.pin(make,c),null)
  tr.scene.step(1/60,{left:true,gesture:5})
  assert.equal(tr.pin(make,c),null)
  tr.scene.reset();apply(tr.scene,[[16,1],[0,3600]])
  assert.equal(tr.pin(make,c),null)
  const rx=kit.track(kit.open(make,c,point).scene,{inherited:true})
  apply(rx.scene,[[16,6],[0,25]])
  assert.equal(rx.pin(make,c),null)
  rx.scene.reset();apply(rx.scene,[[16,3],[0,15]])
  assert(rx.pin(make,c))
})

test('25 类正式预设真实走到中途，转交后同输入逐字段一致，结束局面不导入',async()=>{
  assert.equal(available.length,25)
  for(const engine of available){
    const cfg=plan(presets[engine],{target:5,difficulty:'normal',seed:42}).config
    assert.equal(cfg.engine,engine)
    const create=await factory(cfg),drive=await trace(cfg),screen=kit.track(create(cfg))
    const stop=Math.min(3000,Math.max(1,Math.floor(drive.frame*.4)))
    const prefix=cut(drive.runs,stop)
    apply(screen.scene,prefix)
    const saved=screen.pin(create,cfg)
    assert(saved,engine+' cannot capture at '+stop+' '+screen.reason())
    const raw=decodeStep(encodeStep(saved.point,cfg),cfg)
    const rebuild=kit.open(create,cfg,raw)
    const control=create(cfg)
    apply(control,raw.runs)
    assert.deepEqual(rebuild.s,control.snapshot(),engine)
    for(const m of [0,2,2,18,0,1,0,4,0,16,16,0,1,0]){
      for(const o of [rebuild.scene,control])o.step(1/60,buttons(m))
      assert.deepEqual(rebuild.scene.snapshot(),control.snapshot(),engine)
    }
    if(drive.frame<=3600&&drive.status!=='playing')assert.equal(kit.seal(create,cfg,drive.runs),null)
  }
})

test('三组独立窗口的交接位置能作出相反决定',async()=>{
  const a=read('challenge16/sample.json'),b=read('traverse-relay16/sample.json')
  const resolve=async(config,runs,choice)=>{
    const create=await factory(config),x=kit.open(create,config,kit.seal(create,config,runs))
    apply(x.scene,choice);return x.scene.snapshot()
  }
  const route=[...a.source,...a.keys]
  const left=await resolve(a.config,route,[[1,3],[0,18],[16,3],[0,18]])
  const right=await resolve(a.config,route,[[2,3],[0,18],[16,3],[0,18]])
  assert.deepEqual([left.raw,left.goods,left.coins,left.score],[5,2,3,1])
  assert.deepEqual([right.raw,right.goods,right.coins,right.score],[2,0,17,2])
  const slow=await resolve(b.config,b.runs,[[2,54],[0,48]])
  const fast=await resolve(b.config,b.runs,[[18,54],[0,48]])
  assert.deepEqual([slow.score,fast.score],[2,1])
  const d=lookup.get('clip-91').config,create=await factory(d)
  const base=kit.seal(create,d,clipCommands('clip-91',kit.tag(d)))
  const next=kit.earlier(create,d,base)
  assert.equal(kit.valid(base.runs),144)
  assert.equal(kit.valid(next.runs),132)
  const before=kit.open(create,d,base).s,after=kit.open(create,d,next).s
  assert.deepEqual([after.score,after.hp],[before.score,before.hp])
  const loss=await resolve(d,next.runs,[[0,120]])
  const escape=await resolve(d,next.runs,[[0,24],[4,6],[20,3],[4,21],[1,90]])
  assert.equal(loss.status,'lost')
  assert.equal(escape.status,'playing')
  assert(escape.score>=2)
})
