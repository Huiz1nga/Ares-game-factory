// One-time auditor CLI. There is deliberately no mode that reveals an index, seed or per-row digest.
import {existsSync,mkdirSync,writeFileSync,readFileSync,lstatSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {hash,jsonHash,sample,commitment} from './draw.mjs'
const dir=new URL('.',import.meta.url)
const file=name=>new URL(name,dir)
const text=name=>readFileSync(file(name),'utf8').replaceAll('\r\n','\n')
const json=name=>JSON.parse(text(name))
const ensure=(valid,why)=>{if(!valid)throw Error(why)}
const same=(a,b)=>jsonHash(a)===jsonHash(b)
const save=(name,obj)=>writeFileSync(file(name),JSON.stringify(obj,null,2)+'\n',{flag:'wx',flush:true})
const utc=()=>new Date().toISOString()
const vault='.vault/first.dpapi'
const pre='registration.json',claim='claim.json',locked='commitment.json'
const pinned=['protocol.json','pool.json','historical.json','baseline.mjs','pinned.mjs','draw.mjs',
  'signals.mjs','rubric.mjs','receipts.mjs','seal.mjs','audit.test.mjs','.gitignore']

// No user credentials, environment keys or machine IDs. Only locally generated audit material over anonymous pipes.
function dpapi(op,data,entropy){
  ensure(['Protect','Unprotect'].includes(op)&&/^[0-9a-f]{64}$/.test(entropy),'operation')
  const cmd="$ErrorActionPreference='Stop';$m=[IO.MemoryStream]::new();"+
    "[Console]::OpenStandardInput().CopyTo($m);$b=[Security.Cryptography.ProtectedData]::"+op+
    "($m.ToArray(),[Convert]::FromHexString('"+entropy+"'),[Security.Cryptography.DataProtectionScope]::CurrentUser);"+
    "[Console]::OpenStandardOutput().Write($b,0,$b.Length)"
  const r=spawnSync('pwsh.exe',['-NoLogo','-NonInteractive','-NoProfile','-Command',cmd],
    {input:data,timeout:20000,windowsHide:true})
  ensure(r.status===0&&r.stdout?.length,'dpapi')
  return r.stdout
}
function describe(){
  const p=json('protocol.json'),pool=json('pool.json')
  ensure(p.base===pool.base&&pool.idHash===p.population.idHash&&jsonHash(pool.ids)===pool.idHash&&
    pool.identityHash===p.population.identityHash&&pool.count===p.population.size&&
    pool.count===new Set(pool.ids).size&&pool.count===pool.ids.length&&
    same([...pool.ids].sort(),pool.ids)&&pool.count===3341&&p.sample.rows===1000,'frame')
  return {protocol:p.id,base:p.base,size:pool.count,count:p.sample.rows,slots:p.sample.rows*3,
    idHash:pool.idHash,identityHash:pool.identityHash,
    files:Object.fromEntries(pinned.map(name=>[name,hash(text(name))]))}
}
function register(){
  ensure(![pre,claim,locked,'.vault'].some(name=>existsSync(file(name))),'already registered')
  const meta={registeredUTC:utc(),...describe()}
  save(pre,{...meta,registration:jsonHash(meta)})
}
function frame(){
  const {registration,registeredUTC,...fields}=json(pre)
  ensure(same(fields,describe())&&registration===jsonHash({registeredUTC,...fields}),'changed inputs')
  return {registration,domain:fields.protocol+'/'+registration,count:fields.count,size:fields.size}
}
function reserve(f){
  ensure(![claim,locked,'.vault'].some(name=>existsSync(file(name))),'already claimed')
  const ignore=spawnSync('git',['check-ignore','--quiet','--',vault],{cwd:fileURLToPath(dir),windowsHide:true})
  ensure(ignore.status===0,'vault not ignored')
  const marker=Buffer.from('custody check')
  ensure(dpapi('Unprotect',dpapi('Protect',marker,f.registration),f.registration).equals(marker),'keystore')
  // Claim before entropy generation. A partial attempt cannot request another draw.
  save(claim,{registration:f.registration,claimedUTC:utc(),attempt:1})
  mkdirSync(file('.vault'))
  ensure(!lstatSync(file('.vault')).isSymbolicLink(),'vault')
  const key=randomBytes(32)
  const rows=sample(f.size,f.count,key,f.domain)
  const payload=Buffer.from(JSON.stringify({registration:f.registration,key:key.toString('hex'),rows}))
  const blob=dpapi('Protect',payload,f.registration)
  payload.fill(0);key.fill(0)
  writeFileSync(file(vault),blob,{flag:'wx',flush:true})
}
function result(f){
  const c=json(claim)
  ensure(c.registration===f.registration&&c.attempt===1,'claim')
  ensure(!lstatSync(file('.vault')).isSymbolicLink()&&lstatSync(file(vault)).isFile(),'vault')
  const blob=readFileSync(file(vault))
  const payload=dpapi('Unprotect',blob,f.registration)
  const packet=JSON.parse(payload.toString('utf8'))
  payload.fill(0)
  ensure(packet.registration===f.registration&&/^[a-f0-9]{64}$/.test(packet.key),'ciphertext')
  const key=Buffer.from(packet.key,'hex')
  const expected=sample(f.size,f.count,key,f.domain)
  ensure(same(expected,packet.rows),'draw')
  const proof=commitment(key,packet.rows,f)
  key.fill(0)
  return {registration:f.registration,claimHash:jsonHash(c),count:f.count,slots:3*f.count,
    ...proof,cipherHash:hash(blob)}
}
function main(){
  const action=process.argv[2]??'verify'
  ensure(process.argv.length<=3&&['register','seal','public','verify','recover'].includes(action),'action')
  if(action==='register')register()
  const f=frame()
  if(action==='register'){
    console.log(JSON.stringify({registered:true,registration:f.registration,count:f.count,size:f.size}))
    return
  }
  if(action==='seal')reserve(f)
  if(action==='seal'||action==='recover')save(locked,result(f))
  const pub=json(locked),c=json(claim)
  ensure(c.registration===f.registration&&c.attempt===1&&pub.registration===f.registration&&
    pub.count===f.count&&pub.slots===3*f.count&&pub.claimHash===jsonHash(c)&&
    [pub.keyCommitment,pub.drawCommitment,pub.cipherHash].every(s=>/^[a-f0-9]{64}$/.test(s)),'public binding')
  if(action!=='public')ensure(same(pub,result(f)),'commitments')
  console.log(JSON.stringify({registration:f.registration,drawCommitment:pub.drawCommitment,
    size:f.size,count:f.count,slots:pub.slots,check:action==='public'?'public-metadata-only':'private-replay-verified'}))
}
try{main()}catch{
  // Never echo exception text from the private decoder or malformed data.
  console.error('审计中止。请核对登记、文件完整性、独占领取和本机加密环境。保留全部现状，禁止补抽。')
  process.exitCode=1
}
