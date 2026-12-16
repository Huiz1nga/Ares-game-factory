import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createProposal,validateGate} from './pin.mjs'

const git=(cwd,...args)=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:'pipe'}).trim()

function fixture() {
  const root=mkdtempSync(join(tmpdir(),'pin-test-'))
  const ares=join(root,'ares'),bareAres=join(root,'ares.git')
  const para=join(root,'para'),barePara=join(root,'para.git')
  const aresUrl='file:///'+bareAres.replaceAll('\\','/')
  git(root,'init','-q','-b','main',ares)
  git(ares,'config','user.name','test');git(ares,'config','user.email','test@example.invalid')
  writeFileSync(join(ares,'README.md'),'one\n');git(ares,'add','.');git(ares,'commit','-qm','one')
  git(root,'clone','--bare','-q',ares,bareAres);git(ares,'remote','add','origin',bareAres);git(ares,'push','-q','-u','origin','main')
  git(root,'init','-q','-b','main',para)
  git(para,'config','user.name','test');git(para,'config','user.email','test@example.invalid')
  writeFileSync(join(para,'.gitmodules'),`[submodule "ares-game-factory"]\n\tpath = ares-game-factory\n\turl = ${aresUrl}\n\tbranch = main\n`)
  git(para,'add','.gitmodules');git(para,'commit','-qm','modules')
  const old=git(ares,'rev-parse','HEAD')
  git(para,'update-index','--add','--cacheinfo',`160000,${old},ares-game-factory`);git(para,'commit','-qm','pin-old')
  git(root,'clone','--bare','-q',para,barePara);git(para,'remote','add','origin',barePara);git(para,'push','-q','-u','origin','main')
  writeFileSync(join(ares,'README.md'),'two\n');git(ares,'commit','-am','two','-q');git(ares,'push','-q')
  return {root,ares,aresUrl,barePara,old,target:git(ares,'rev-parse','HEAD')}
}

test('generates and dry-applies a single gitlink patch',()=>{
  const f=fixture()
  try {
    const r=createProposal({out:join(f.root,'out'),aresRoot:f.ares,aresUrl:f.aresUrl,paraboxUrl:f.barePara,target:f.target})
    assert.equal(r.status,'proposal-generated');assert.equal(r.old,f.old);assert.equal(r.target,f.target);assert.equal(r.verified,true)
    assert.match(readFileSync(r.patch,'utf8'),/Subproject commit/)
  } finally {rmSync(f.root,{recursive:true,force:true})}
})

test('refuses a target other than clean local Ares head',()=>{
  const f=fixture()
  try {
    assert.throws(()=>createProposal({out:join(f.root,'out'),aresRoot:f.ares,aresUrl:f.aresUrl,paraboxUrl:f.barePara,target:f.old}),/clean local Ares HEAD/)
  } finally {rmSync(f.root,{recursive:true,force:true})}
})

test('reports an already-current pin without a patch',()=>{
  const f=fixture()
  try {
    const clone=join(f.root,'next');git(f.root,'clone','-q',f.barePara,clone)
    git(clone,'update-index','--add','--cacheinfo',`160000,${f.target},ares-game-factory`);git(clone,'-c','user.name=Test','-c','user.email=test@example.invalid','commit','-qm','pin-new');git(clone,'push','-q')
    const r=createProposal({out:join(f.root,'out'),aresRoot:f.ares,aresUrl:f.aresUrl,paraboxUrl:f.barePara,target:f.target})
    assert.equal(r.status,'already-current');assert.equal(r.patch,undefined)
  } finally {rmSync(f.root,{recursive:true,force:true})}
})
test('a dry run cannot downgrade a newer Parabox pin',()=>{
  const f=fixture()
  try{
    const para=join(f.root,'para')
    git(para,'update-index','--cacheinfo','160000,'+f.target+',ares-game-factory')
    git(para,'commit','-qm','advance');git(para,'push','-q')
    git(f.ares,'switch','--detach',f.old)
    assert.throws(()=>createProposal({out:join(f.root,'down'),aresRoot:f.ares,aresUrl:f.aresUrl,paraboxUrl:f.barePara,target:f.old}),/merge-base/)
  }finally{rmSync(f.root,{recursive:true,force:true})}
})

test('wrong repository, missing and mismatched release reports cannot be submitted',()=>{
  assert.throws(()=>createProposal({out:'unused',submit:true,paraboxUrl:'file:///wrong'}),/approved/)
  assert.throws(()=>createProposal({out:'unused',submit:true,uat:'main'}),/approved/)
  assert.throws(()=>validateGate(null,'x','x'),/report/)
  const root=mkdtempSync(join(tmpdir(),'gate-test-'))
  try {
    const report=join(root,'test.json')
    writeFileSync(report,JSON.stringify({format:'ares-parabox-check-v1',sourceSha:'1'.repeat(40),
      clean:true,passed:true,schemaBlob:'2'.repeat(40),games:[]}))
    assert.throws(()=>validateGate(report,'0'.repeat(40),root),/does not satisfy/)
    assert.throws(()=>validateGate(report,'1'.repeat(40),root),/does not satisfy/)
  }finally{rmSync(root,{recursive:true,force:true})}
})
