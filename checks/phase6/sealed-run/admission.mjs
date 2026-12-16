import {join,relative,sep} from 'node:path'
import {lstatSync,realpathSync} from 'node:fs'
import assert from 'node:assert/strict'
import {root,here,state,regular,owned} from './paths.mjs'
import {sha,canon,entries,publicPath} from './common.mjs'
import {method,host,fingerprint,receipt} from './pins.mjs'
import {modes} from './register.mjs'
import {planner} from './isolation.mjs'
const standard={format:'J-Y-admission-1',n:1000,modes,seed:42,target:5,difficulty:'normal',simulatedConsent:true}
export function template(pins){
  const placeholder='<64 lowercase hex>'
  return {...standard,methodDigest:pins.methodDigest,hostDigest:pins.hostDigest,
    frozenRoot:'.local/frozen-j/product',manifest:'docs/pm/evidence/phase6j/closure.json',
    manifestSha256:placeholder,candidateDigest:placeholder,
    pool:{count:3341,ids:placeholder,sourceOrder:placeholder,identity:placeholder}}
}
const digest=x=>assert.ok(typeof x==='string'&&/^[a-f0-9]{64}$/.test(x))
function safe(p){
  assert.ok(typeof p==='string'&&/^(?:\.local|docs\/pm\/evidence)\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+(?:\.json)?$/.test(p))
  assert.ok(!/(?:^|\/)(?:benchmark|audit|private|scratch|vault|reserved|holdout|temp|tmp|old)(?:[-_.\/]|$)/i.test(p))
  return p
}
function location(base,name,folder=false){
  const file=join(base,...name.split('/'))
  assert.equal(relative(base,file).split(sep).join('/'),name)
  assert.equal(realpathSync(file),file)
  const st=lstatSync(file)
  assert.ok(!st.isSymbolicLink()&&(folder?st.isDirectory():st.isFile()))
  return file
}
function decode(buf){
  const s=buf.toString()
  assert.ok(Buffer.from(s).equals(buf))
  return JSON.parse(s.replace(/^\uFEFF/,''))
}
export function verifyPackage(base,request,expect,pins){
  const demo=base!==root
  if(demo)owned(base)
  assert.equal(realpathSync(base),base)
  digest(expect)
  assert.ok(safe(request).endsWith('.json'))
  const raw=regular(location(base,request))
  assert.equal(sha(raw),expect)
  const a=decode(raw)
  assert.deepEqual(Object.keys(a).sort(),Object.keys(template(pins)).sort())
  const expected=demo?{...standard,format:'Y-synthetic-admission',n:3,seed:271}:standard
  for(const [k,v] of Object.entries(expected))assert.deepEqual(a[k],v)
  assert.equal(a.methodDigest,pins.methodDigest);assert.equal(a.hostDigest,pins.hostDigest)
  assert.equal(a.pool.count,demo?9:3341)
  assert.deepEqual(Object.keys(a.pool).sort(),['count','identity','ids','sourceOrder'])
  for(const hash of [a.methodDigest,a.hostDigest,a.candidateDigest,a.manifestSha256,a.pool.ids,a.pool.identity,a.pool.sourceOrder])digest(hash)
  assert.ok(safe(a.manifest).endsWith('.json')&&!safe(a.frozenRoot).endsWith('.json'))
  const pkg=location(base,a.frozenRoot,true)
  const mb=regular(location(base,a.manifest))
  assert.equal(sha(mb),a.manifestSha256)
  const m=decode(mb)
  assert.equal(m.digest,a.candidateDigest)
  const {digest:ignored,...content}=m
  assert.equal(sha(canon(content)),m.digest)
  assert.equal(m.format,'W-public-closure-v1')
  assert.deepEqual(m.entries,entries)
  assert.deepEqual(m.pool,a.pool)
  const sources={}
  function verifyFiles(load=false){
    assert.equal(sha(regular(location(base,request))),expect)
    assert.equal(sha(regular(location(base,a.manifest))),a.manifestSha256)
    assert.equal(location(base,a.frozenRoot,true),pkg)
    for(const [name,meta] of Object.entries(m.files)){
      assert.ok(publicPath(name))
      const b=regular(location(pkg,name))
      assert.equal(b.length,meta.bytes);assert.equal(sha(b),meta.hash)
      if(load){
        sources[name]=b.toString('utf8')
        assert.ok(Buffer.from(sources[name]).equals(b))
      }
    }
  }
  verifyFiles(true)
  Object.freeze(sources)
  const {ids,manifest}=planner(demo?base:here,sources)
  assert.deepEqual(manifest,m)
  verifyFiles()
  const binding={...expected,format:demo?'Y-synthetic-only':'J-custody-1',admission:expect,
    candidateDigest:m.digest,manifestSha256:a.manifestSha256,pool:m.pool,
    methodDigest:pins.methodDigest,hostDigest:pins.hostDigest}
  const version=pins.host.chrome,stamps=fingerprint(version)
  function check(full){
    assert.equal(method().methodDigest,pins.methodDigest)
    assert.equal(fingerprint(version),stamps)
    if(full){
      verifyFiles()
      assert.equal(host().hostDigest,pins.hostDigest)
    }
  }
  return {work:demo?base:state,binding,sources,ids:Object.freeze(ids),check}
}
export function admit(request,expected){
  const pkg=verifyPackage(root,request,expected,receipt())
  pkg.check(true)
  return pkg
}
