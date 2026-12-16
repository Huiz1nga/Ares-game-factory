import {DatabaseSync} from 'node:sqlite'
import {randomBytes} from 'node:crypto'
import {existsSync,writeFileSync,readdirSync,lstatSync,realpathSync,renameSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {initializeKey,unlock,seal,unseal,advance,commitment} from './chain.mjs'
import {add,validate,interrupted,dispatch} from './measure.mjs'
import {owned,state,regular,dropProfile} from './paths.mjs'
import {sha,canon} from './common.mjs'
import {modes} from './register.mjs'
function db(dir,name){
  const file=join(dir,name)
  for(const extra of ['','-journal','-shm','-wal']){
    if(!existsSync(file+extra))continue
    const st=lstatSync(file+extra)
    assert.ok(st.isFile()&&st.nlink===1&&realpathSync(file+extra)===file+extra)
  }
  const conn=new DatabaseSync(file,{enableDoubleQuotedStringLiterals:false,allowExtension:false})
  conn.exec('PRAGMA trusted_schema=OFF; PRAGMA busy_timeout=0; PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL; PRAGMA secure_delete=ON; PRAGMA temp_store=MEMORY;')
  return conn
}
export function acquire(dir){
  const gate=db(owned(dir),'lease.db')
  try{gate.exec('BEGIN EXCLUSIVE')}
  catch{gate.close();throw Error('busy')}
  return ()=>gate.close()
}
function schema(s,n){
  assert.ok(Number.isInteger(s.done)&&s.done>=0&&s.done<=n)
  assert.ok(s.sent===s.done||s.sent===s.done+1&&s.sent<=n)
  assert.equal(s.tail===null,s.sent===n)
  if(s.sent===n)assert.equal(s.chain,s.commit.sequence)
  if(s.sent===0)assert.equal(s.chain,s.commit.prefix)
  assert.ok(s.phase==='active'||s.phase==='closed'&&s.done===n)
  validate(s.summary,s.done)
}
function transaction(conn,fn){
  conn.exec('BEGIN IMMEDIATE')
  try{fn();conn.exec('COMMIT')}
  catch(e){if(conn.isTransaction)conn.exec('ROLLBACK');throw e}
}
function save(conn,s,key,tag,n){
  schema(s,n)
  const body=seal(s,key,tag)
  transaction(conn,()=>assert.equal(conn.prepare('UPDATE checkpoint SET body=? WHERE id=1').run(body).changes,1))
}
function keep(dir,name,data){
  const path=join(dir,name)
  const text=JSON.stringify(data,null,2)+'\n'
  assert.ok(['commitment.json','aggregate.json'].includes(name))
  const pending=join(owned(dir),name+'.pending')
  if(!existsSync(path)){
    // A torn staging file is disposable. An already published file must match byte for byte.
    if(existsSync(pending))regular(pending)
    writeFileSync(pending,text,{flag:existsSync(pending)?'w':'wx',flush:true})
    assert.equal(sha(regular(pending)),sha(text))
    assert.ok(!existsSync(path))
    renameSync(pending,path)
  }
  assert.equal(sha(regular(path)),sha(text))
  return sha(text)
}
function clearAbandoned(dir){
  for(const name of readdirSync(owned(dir))){
    if(/^profile-[a-z0-9]{6}$/i.test(name))dropProfile(dir,join(dir,name))
  }
}
function initialize(conn,tag,ids,n,demo){
  const {key,protectedKey}=initializeKey()
  // No material from the public exercise is ever used to derive the official chain.
  const seed=demo?sha('Y/synthetic-only/v1'):randomBytes(32).toString('hex')
  const commit=commitment(seed,ids,n,tag)
  const s={phase:'active',sent:0,done:0,summary:null,tail:seed,chain:commit.prefix,commit}
  schema(s,n)
  transaction(conn,()=>{
    conn.exec('CREATE TABLE checkpoint(id INTEGER PRIMARY KEY CHECK(id=1), pin TEXT NOT NULL, protectedKey TEXT NOT NULL, body BLOB NOT NULL) STRICT')
    conn.prepare('INSERT INTO checkpoint VALUES (1,?,?,?)').run(tag,protectedKey,seal(s,key,tag))
  })
  return {s,key}
}
function reopen(conn,tag,n){
  const row=conn.prepare('SELECT pin,protectedKey,body FROM checkpoint WHERE id=1').get()
  assert.equal(row.pin,tag)
  const key=unlock(row.protectedKey)
  const s=unseal(Buffer.from(row.body),key,tag)
  schema(s,n)
  return {s,key}
}
export function outage(report){
  return modes.every(k=>['renderer','bad-envelope','timeout','no-response'].some(label=>report.totals[k].stages[label]===1))
}
export async function conduct({work,binding,ids,sources,check},operation,demo=null){
  const practice=owned(work)!==state
  assert.equal(practice,demo!==null)
  assert.ok(['assess','resume','report'].includes(operation))
  assert.equal(binding.format,practice?'Y-synthetic-only':'J-custody-1')
  const n=binding.n
  assert.ok(practice?ids.length===9&&Number.isInteger(n)&&n>0&&n<=12:ids.length===3341&&n===1000)
  assert.equal(sha(JSON.stringify(ids)),binding.pool.ids)
  const tag=sha(canon(binding)),marker=join(work,'once')
  const release=acquire(work)
  let conn,key
  try{
    if(operation==='assess'){
      assert.ok(!existsSync(marker)&&!existsSync(join(work,'progress.db')))
      writeFileSync(marker,tag,{flag:'wx',flush:true})
    }else{
      assert.equal(regular(marker).toString(),tag)
      assert.ok(existsSync(join(work,'progress.db')))
    }
    conn=db(work,'progress.db')
    const opened=operation==='assess'?initialize(conn,tag,ids,n,practice):reopen(conn,tag,n)
    const s=opened.s;key=opened.key
    assert.equal(s.phase,operation==='report'?'closed':'active')
    const publicCommit={binding,tag,sequence:s.commit.sequence,source:s.commit.source}
    const sealDigest=keep(work,'commitment.json',publicCommit)
    if(operation!=='report'){
      clearAbandoned(work)
      if(!practice)console.log(JSON.stringify({phase:'bound',sealDigest,done:s.done}))
      const settle=report=>{
        validate(report,1)
        s.summary=add(s.summary,report)
        s.done++
        save(conn,s,key,tag,n)
      }
      // A reserved but uncommitted group is burned, including all three modes.
      if(s.sent>s.done)settle(interrupted())
      while(s.sent<n){
        check(false)
        const step=advance(s.tail,ids,s.chain)
        s.sent++;s.chain=step.chain
        s.tail=s.sent===n?null:step.tail
        save(conn,s,key,tag,n)
        const result=await (demo?.dispatch??dispatch)(work,sources,step.trio)
        settle(result)
        // Stop after one total transport outage. It is already counted; resume can only move forward.
        if(s.done<n&&outage(result))throw Error('transport-stop')
        if(!practice&&s.done%100===0)console.log(JSON.stringify({phase:'settled',done:s.done}))
      }
      assert.equal(s.done,n)
      clearAbandoned(work)
      check(true)
      s.phase='closed'
      save(conn,s,key,tag,n)
    }
    check(true)
    assert.equal(s.phase,'closed')
    const result={format:practice?'Y-public-rehearsal-1':'J-aggregate-1',binding,sealDigest,groups:n,
      firstSlots:n*3,roleSlotsPerMode:n*3,modes,primary:'jointProgress',simulatedConsent:true,
      human:'unknown',...s.summary}
    const reportDigest=keep(work,'aggregate.json',result)
    return {sealDigest,reportDigest,result}
  }finally{
    if(key)key.fill(0)
    try{conn?.close()}finally{release()}
  }
}
