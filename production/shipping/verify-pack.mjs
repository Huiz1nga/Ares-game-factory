import { execFileSync } from 'node:child_process'
import { readFileSync,readdirSync,mkdirSync,writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { gunzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
import { compile, readWorkspace, publishLocal, fork, filenames, playKeys } from './pack.mjs'
import { source } from './build.mjs'
import { createScene } from '../forge/workshop/index.mjs'
import { createRules } from './sample/src/rules.mjs'

export const sha=data=>createHash('sha256').update(data).digest('hex')
const unzip=data=>JSON.parse(gunzipSync(data))
function node(args, cwd) {return execFileSync(process.execPath,args,{cwd,windowsHide:true,encoding:'utf8'})}
function compareRules(config) {
  let ticks=0
  for (const target of [3,5,7]) {
    const original=createScene({...config,target}), split=createRules({...config,target})
    const step=(input={})=>{
      original.step(1/60,input)
      split.step(1/60,input)
      assert.deepEqual(split.snapshot(),original.snapshot())
      ticks++
    }
    for(let i=0;i<2000;i++) {
      const s=original.snapshot()
      const d=(s.recommended-s.selected+4)%4
      const key=!d?'action':d===3?'left':'right'
      if(s.status!=='playing')break
      if(s.move || (s.selected===0 && s.regrow>0) || i%5)step()
      else step({[key]:true})
    }
    assert.equal(original.snapshot().status,'won')
    original.reset()
    split.reset()
    for(let i=0;i<400;i++)step(i%11?{}:{[['up','right','left','action','down','action'][Math.floor(i/11)%6]]:true})
    original.step(150,{})
    split.step(150,{})
    assert.deepEqual(split.snapshot(),original.snapshot())
    assert.equal(original.snapshot().status,'lost')
  }
  return ticks
}
export function checkPacks(root,tmp) {
  const provenance=node(['import-original.mjs'],source).trim()
  const base=join(root,'versions'), game=join(base,'snow-juice')
  const files=readWorkspace(join(source,'sample'))
  const v1=compile(files)
  const v2=fork(v1.bytes['full.json.gz'],'v2','target',5)
  const packages=[]
  assert.equal(v1.play.game_code,v2.play.game_code)
  assert.deepEqual({...v1.play.game_config,target:5},v2.play.game_config)
  assert.deepEqual(Object.keys(v1.full.workspace.files).filter(k=>v1.full.workspace.files[k]!==v2.full.workspace.files[k]),['config.json','project.json'])
  assert.equal(v2.full.task_plan.sourceRef,'zaochang#snow-juice@v1')
  assert.deepEqual(readdirSync(game).sort(),['v1','v2'])
  for(const bundle of [v1,v2]){
    const {version}=bundle
    const dir=join(game,version), dest=join(tmp,'unpacked-'+version)
    const read=name=>readFileSync(join(dir,name))
    const play=unzip(read('play.json.gz')), full=unzip(read('full.json.gz'))
    assert.deepEqual(Object.keys(play),playKeys)
    assert.deepEqual(Object.keys(full),[...playKeys,'workspace','workspace_url','session_version_id'])
    assert.deepEqual(Object.keys(full.workspace),['files'])
    for(const k of playKeys)assert.deepEqual(play[k],full[k])
    assert.deepEqual(readdirSync(dir).sort(),[...filenames].sort())
    for(const name of filenames)assert.deepEqual(read(name),bundle.bytes[name],version+'/'+name)
    const digest=()=>Object.fromEntries(filenames.map(name=>[name,{sha256:sha(read(name)),bytes:read(name).length}]))
    const hashes=digest()
    assert.throws(()=>publishLocal(bundle,base),{code:'EEXIST'})
    assert.deepEqual(digest(),hashes)
    mkdirSync(dest)
    const tar=join(dir,'workspace.tar.gz')
    const list=execFileSync('tar.exe',['-tzf',tar],{encoding:'utf8',windowsHide:true}).trim().split(/\r?\n/)
    assert.deepEqual(list,Object.keys(full.workspace.files))
    execFileSync('tar.exe',['-xzf',tar,'-C',dest],{windowsHide:true})
    for(const name of list)assert.equal(readFileSync(join(dest,name),'utf8'),full.workspace.files[name])
    const result=node(['--test','--test-reporter=spec','tests/rules.test.mjs'],dest)
    assert.match(result,/pass 4\b/)
    const rebuilt=join(tmp,'rebuilt')
    node(['tools/pack.mjs','build','.',rebuilt],dest)
    for(const name of filenames)assert.deepEqual(readFileSync(join(rebuilt,bundle.id,version,name)),read(name),'重建不一致 '+name)
    packages.push({version,target:play.game_config.target,session:full.session_version_id,source:full.task_plan.sourceRef,files:list,hashes,unpackedRuleTests:4,byteIdenticalRebuild:true,rejectedOverwrite:true})
  }
  const forkDir=join(tmp,'forked')
  node(['tools/pack.mjs','fork',join(game,'v1','full.json.gz'),'v2','target','5',forkDir],join(tmp,'unpacked-v1'))
  for(const name of filenames)assert.deepEqual(readFileSync(join(forkDir,v2.id,'v2',name)),v2.bytes[name])
  const negative=[]
  const rejects=(name,fn)=>{assert.throws(fn);negative.push(name)}
  rejects('未知配置字段',()=>fork(v1.bytes['full.json.gz'],'v3','seed',36))
  rejects('非法目标值',()=>fork(v1.bytes['full.json.gz'],'v3','target',4))
  rejects('沿用父版本号',()=>fork(v1.bytes['full.json.gz'],'v1','target',5))
  rejects('版本路径越界',()=>fork(v1.bytes['full.json.gz'],'../outside','target',5))
  rejects('额外构建产物',()=>compile({...files,'dist/game.js':'junk'}))
  rejects('规则引用浏览器',()=>compile({...files,'src/rules.mjs':files['src/rules.mjs']+'\ndocument.title="x"'}))
  rejects('外部引用',()=>compile({...files,'game.js':files['game.js']+'\nfetch("https://example.invalid")'}))
  rejects('机器路径',()=>compile({...files,'README.md':'C:\\Users\\example\\temp'}))
  rejects('疑似密钥',()=>compile({...files,'README.md':'api_key = "mock-value-only"'}))
  const probe=join(tmp,'unpacked-v1')
  writeFileSync(join(probe,'.env'),'ignored')
  mkdirSync(join(probe,'dist'))
  writeFileSync(join(probe,'dist','junk.txt'),'ignored')
  assert.deepEqual(compile(readWorkspace(probe)).bytes,v1.bytes)
  return {provenance,sourceVsOriginalTicks:compareRules(v1.play.game_config),gameCodeSha256:sha(v1.play.game_code),identicalCode:true,onlyGameConfigDelta:'target 3 -> 5',forkedFromExtractedTool:true,excludedUnlistedFiles:true,negative,packages}
}
