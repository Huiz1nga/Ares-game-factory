import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {join,resolve,dirname,isAbsolute,relative,sep} from 'node:path'
import {execFileSync} from 'node:child_process'
import {existsSync,readFileSync,writeFileSync,mkdirSync,realpathSync,lstatSync} from 'node:fs'
import assert from 'node:assert/strict'
export const here=dirname(fileURLToPath(import.meta.url)),root=resolve(here,'../../..')
export const local=join(root,'.local','scene-baseline')
export const sha=x=>createHash('sha256').update(x).digest('hex')
const digest=v=>sha(JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x))
export const id='b310d6b4288627c76080c9c903f8ae6fa84d4ed8ff39b7684ebf1103623c5666'
const pub=JSON.parse(readFileSync(join(root,'docs/pm/evidence/phase5d','candidate-'+id+'.json')))
assert.equal(digest(pub),id)
assert.equal(Object.keys(pub.next).length,131)
export const names=pub.engines[1]
export const scene=e=>'production/forge/'+e+'/index.mjs'
export const finish='studio/forge/finish.mjs',runtime='studio/forge/runtime.mjs'
const geo='checks/phase5c/audit/actions/visual.mjs',signal='checks/phase5c/audit/signals.mjs',contract='checks/phase5c/audit/actions/contracts.mjs'
const allowed=p=>/^(checks|fusion|production|studio|library)\/[A-Za-z0-9_/.\-]+\.mjs$/.test(p)&&!p.includes('..')&&!p.includes('/.')
export function dir(d){
  assert.ok(d===local||d.startsWith(local+sep)||d===here||d.startsWith(here+sep))
  assert.equal(resolve(d),d)
  if(!existsSync(d)){dir(dirname(d));mkdirSync(d)}
  assert.equal(realpathSync(d),d)
  return d
}
export function bytes(p){
  assert.ok(lstatSync(p).isFile()&&realpathSync(p)===resolve(p))
  return readFileSync(p)
}
function copy(p,data){
  dir(dirname(p))
  if(!existsSync(p))writeFileSync(p,data,{flag:'wx'})
  assert.equal(sha(bytes(p)),sha(data),'副本发生变化')
}
function ensureI(){
  const base=dir(join(local,'I'))
  for(const [p,h] of Object.entries(pub.next)){
    assert.ok(allowed(p))
    const out=join(base,p)
    if(!existsSync(out)){
      const b=bytes(join(root,p))
      assert.equal(sha(b),h,'缺少 I 版公开原字节，拒绝用当前文件替代 '+p)
      copy(out,b)
    }
    assert.equal(sha(bytes(out)),h,'I 清单校验失败 '+p)
  }
  return base
}
const readGit=p=>execFileSync('git',['show','d82e151:'+p],{cwd:root,maxBuffer:16*1024*1024,windowsHide:true})
const subset=engines=>[runtime,finish,...engines.map(scene)]
function gitH(){
  const base=dir(join(local,'H-d82e151'))
  for(const p of [...subset(pub.engines[0]),geo,signal,contract]){
    const b=readGit(p)
    if([geo,signal,contract].includes(p))
      assert.equal(sha(b.toString().replaceAll('\r\n','\n')),sha(bytes(join(local,'I',p)).toString().replaceAll('\r\n','\n')),'公开量尺内容变化')
    else assert.equal(sha(b),pub.old[p],'历史场景字节变化')
    copy(join(base,p),b)
  }
  return base
}
const snapshot=(tag,base,engines)=>{
  const files=Object.fromEntries(subset(engines).filter(f=>existsSync(join(base,f))).map(f=>[f,sha(bytes(join(base,f)))]))
  assert.ok(files[finish]&&files[runtime])
  return {tag,base,files,version:digest(files)}
}
export function sources(candidate='.'){
  const I=ensureI(),H=gitH()
  const base=resolve(root,candidate)
  const sub=relative(root,base)
  assert.ok(!isAbsolute(sub)&&!sub.split(sep).some(f=>f.startsWith('.')||['checks','brief','docs'].includes(f)))
  assert.equal(realpathSync(base),base)
  const current=snapshot('C',base,names)
  const locked=dir(join(local,'candidate-'+current.version.slice(0,20)))
  for(const [f,h] of Object.entries(current.files)){
    const b=bytes(join(base,f));assert.equal(sha(b),h);copy(join(locked,f),b)
  }
  const refs=[snapshot('H',H,pub.engines[0]),snapshot('I',I,names),snapshot('C',locked,names)]
  return {refs,geometry:probe(H)}
}
export function source(side,p){
  const data=bytes(join(side.base,p))
  assert.equal(sha(data),side.files[p])
  const s=data.toString()
  assert.ok(!/import\s*[\s({]|fetch\s*\(|XMLHttpRequest|WebSocket|<\/script|eval\s*\(|sendBeacon|window\.open|new\s+Worker/i.test(s),'不是独立场景 '+p)
  return s.replace(/\bexport (?=(function|const) )/g,'')
}
function probe(H){
  const string=p=>bytes(join(H,p)).toString()
  const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert.ok(i>=0&&j>i);return s.slice(i,j)}
  const c=string(contract)
  assert.match(c,/artControl:\{alpine:'ink',ink:'neon',neon:'dusk',dusk:'alpine'\}/)
  const metrics=cut(string(signal),'export function edges(','function near(').replaceAll('export function ','function ')
  const measure=cut(string(geo),'function measure(','export function visual(')
  assert.match(measure,/  return cases\.map/)
  // Only expose the existing per-world take() to reuse a rendered world in both adjacent comparisons.
  // Keep the original measure too, for a byte-for-byte result calibration.
  const sampler=measure.slice(0,measure.indexOf('  return cases.map')).replace('function measure(','function sampler(')+'  return take\n}\n'
  return 'const check=(ok,why)=>{if(!ok)throw Error(why)};\n'+metrics+measure+sampler
}

