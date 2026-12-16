#!/usr/bin/env node
// Create a reviewable Parabox gitlink proposal. The normal path only reads
// remotes and writes an output directory. --submit is the sole remote-write mode.
import {execFileSync} from 'node:child_process'
import {existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join, resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {dirname} from 'node:path'

export const DEFAULTS=Object.freeze({
  paraboxUrl:'https://github.com/megaCooker/parabox-monorepo.git',
  aresUrl:'https://github.com/alonessares-bit/Ares-game-factory.git',
  submodulePath:'ares-game-factory', base:'main', uat:'uat'
})

const SHA=/^[0-9a-f]{40}$/
const HASH=/^[0-9a-f]{64}$/
const SCHEMA_PATH='docs/drafts/game-manifest.schema.json'
const USAGE='Usage: node integration/parabox/pin.mjs --out DIR [--target SHA] [--report FILE] [--submit]'

function run(file,args,{cwd}={}) {
  try {
    return execFileSync(file,args,{cwd,encoding:'utf8',timeout:90000,windowsHide:true,env:{...process.env,GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'never',GH_PROMPT_DISABLED:'1'},stdio:['ignore','pipe','pipe']}).trim()
  } catch (error) {
    const detail=(error.stderr||error.stdout||error.message).toString().trim()
    throw Error(`${file} ${args.join(' ')} failed: ${detail}`)
  }
}
const git=(args,options)=>run('git',args,options)

function parse(argv) {
  const options={...DEFAULTS,submit:false}
  const fields={'--out':'out','--target':'target','--report':'report','--parabox-url':'paraboxUrl','--ares-url':'aresUrl','--base':'base'}
  for(let i=0;i<argv.length;i++) {
    const token=argv[i]
    if(token==='--help'||token==='-h') return {help:true}
    if(token==='--submit') { options.submit=true; continue }
    if(!fields[token]||!argv[i+1]) throw Error(USAGE)
    options[fields[token]]=argv[++i]
  }
  if(!options.out) throw Error(USAGE)
  return options
}

function remoteBranch(url,branch) {
  const line=git(['ls-remote','--heads',url,branch])
  const found=line.match(/^([0-9a-f]{40})\s+refs\/heads\//m)
  if(!found) throw Error(`Missing remote branch ${branch} at ${url}`)
  return found[1]
}

function assertClean(cwd,label) {
  if(git(['status','--porcelain'],{cwd})) throw Error(`${label} has uncommitted changes`)
}

function assertGitlink(repo,path,expectedUrl) {
  const actualUrl=git(['config','--file','.gitmodules','--get',`submodule.${path}.url`],{cwd:repo})
  const modulePath=git(['config','--file','.gitmodules','--get',`submodule.${path}.path`],{cwd:repo})
  const branch=git(['config','--file','.gitmodules','--get',`submodule.${path}.branch`],{cwd:repo})
  if(modulePath!==path||branch!=='main')throw Error('Unexpected submodule path or tracked branch')
  if(actualUrl!==expectedUrl) throw Error(`Unexpected ${path} URL: ${actualUrl}`)
  const parts=git(['ls-tree','HEAD','--',path],{cwd:repo}).trim().split(/\s+/)
  if(parts[0]!=='160000'||parts[1]!=='commit'||!SHA.test(parts[2]||'')) throw Error(`Expected gitlink at ${path}`)
  return parts[2]
}

function clone(url,destination,branch) {
  git(['clone','--quiet','--no-recurse-submodules','--branch',branch,url,destination])
}

export function validateGate(reportFile,target,parabox) {
  if(!reportFile) throw Error('--submit requires --report')
  const report=JSON.parse(readFileSync(reportFile,'utf8'))
  const validGames=Array.isArray(report.games)&&report.games.length===3&&
    new Set(report.games.map(game=>game.gameId)).size===3&&
    ['alpine-line','echo-crash','golden-field'].every(id=>report.games.some(game=>game.gameId===id))&&
    report.games.every(game=>game.passed===true&&HASH.test(game.sha256||''))
  if(report.format!=='ares-parabox-check-v1'||report.sourceSha!==target||report.passed!==true||report.clean!==true||!SHA.test(report.schemaBlob||'')||!validGames) {
    throw Error('Release report does not satisfy ares-parabox-check-v1')
  }
  for(const game of report.games){
    const dir=dirname(reportFile)
    const m=JSON.parse(readFileSync(join(dir,'manifests',game.gameId+'.json'),'utf8'))
    const path='artifacts/'+game.gameId+'/'+m.releaseId+'/play.json.gz'
    if(!/^[A-Za-z0-9_-]{1,96}$/.test(m.releaseId)||m.gameId!==game.gameId||
       m.artifact?.path!==path||m.artifact.sha256!==game.sha256||
       createHash('sha256').update(readFileSync(join(dir,path))).digest('hex')!==game.sha256)
      throw Error('Artifact changed after verification: '+game.gameId)
  }
  const currentSchema=git(['rev-parse',`HEAD:${SCHEMA_PATH}`],{cwd:parabox})
  if(currentSchema!==report.schemaBlob) throw Error('Parabox manifest schema changed since report')
}

function writeReport(path,value) {
  writeFileSync(path,JSON.stringify(value,null,2)+'\n')
}

export function createProposal(input={}) {
  const options={...DEFAULTS,...input}
  if(!options.out) throw Error('Missing out directory')
  if(options.submit&&(options.paraboxUrl!==DEFAULTS.paraboxUrl||options.aresUrl!==DEFAULTS.aresUrl||options.base!==DEFAULTS.base||
      options.uat!==DEFAULTS.uat||options.submodulePath!==DEFAULTS.submodulePath||options.target)) {
    throw Error('--submit only permits the approved Ares and Parabox endpoints on main')
  }

  const ares=resolve(options.aresRoot||process.cwd())
  if(!existsSync(join(ares,'.git'))) throw Error(`Ares root is not a Git checkout: ${ares}`)
  assertClean(ares,'Ares checkout')
  const localHead=git(['rev-parse','HEAD'],{cwd:ares})
  const remoteMain=remoteBranch(options.aresUrl,'main')
  const target=options.target||remoteMain
  if(!SHA.test(target)) throw Error('Target must be a full lowercase SHA')
  // An explicitly requested pre-publication candidate must be the caller's
  // clean checkout tip and be resolvable locally. It is dry-run only.
  if(options.target) {
    if(target!==localHead) throw Error('--target must equal the clean local Ares HEAD')
    git(['cat-file','-e',`${target}^{commit}`],{cwd:ares})
  } else if(localHead!==target) {
    throw Error('Local Ares HEAD must match published Ares main in default mode')
  }
  const published=target===remoteMain
  if(options.submit&&!published) throw Error('Refusing to submit an unpublished Ares target')

  const out=resolve(options.out)
  if(existsSync(out)) throw Error(`Output directory already exists: ${out}`)
  mkdirSync(out,{recursive:true})
  const scratch=mkdtempSync(join(tmpdir(),'parabox-pin-'))
  const work=join(scratch,'work')
  const verify=join(scratch,'verify')
  try {
    clone(options.paraboxUrl,work,options.base)
    assertClean(work,'Parabox checkout')
    const parent=git(['rev-parse','HEAD'],{cwd:work})
    const old=assertGitlink(work,options.submodulePath,options.aresUrl)
    if(old===target) {
      const result={status:'already-current',parent,old,target,published,submit:'not-requested'}
      writeReport(join(out,'report.json'),result)
      return result
    }
    // Refuse a downgrade or a pin from a different history.
    git(['merge-base','--is-ancestor',old,target],{cwd:ares})
    git(['update-index','--add','--cacheinfo',`160000,${target},${options.submodulePath}`],{cwd:work})
    if(git(['diff','--cached','--name-only'],{cwd:work})!==options.submodulePath) throw Error('Unexpected proposal diff')
    git(['diff','--cached','--check'],{cwd:work})
    const branch=`codex/ares-pin-${target.slice(0,12)}`
    git(['-c','user.name=Ares Integration Bot','-c','user.email=ares-integration@users.noreply.github.com','commit','-q','-m',`Pin Ares to ${target.slice(0,12)} for verified game releases`],{cwd:work})
    const patch=join(out,`0001-pin-ares-${target.slice(0,12)}.patch`)
    writeFileSync(patch,execFileSync('git',['format-patch','-1','--full-index','--no-signature','--stdout'],{cwd:work}))

    clone(options.paraboxUrl,verify,options.base)
    if(git(['rev-parse','HEAD'],{cwd:verify})!==parent)throw Error('Parabox main changed during verification')
    git(['apply','--check','--index',patch],{cwd:verify})
    git(['-c','user.name=Verification','-c','user.email=verify@example.invalid','am',patch],{cwd:verify})
    if(git(['rev-parse',`HEAD:${options.submodulePath}`],{cwd:verify})!==target||git(['diff','--name-only','HEAD~1','HEAD'],{cwd:verify})!==options.submodulePath) throw Error('Patch verification failed')

    let submit='not-requested',pullRequest=null
    if(options.submit) {
      validateGate(options.report,target,work)
      if(remoteBranch(options.aresUrl,'main')!==target || remoteBranch(options.paraboxUrl,'main')!==parent)
        throw Error('Main moved during verification. Regenerate the handoff.')
      const uat=remoteBranch(options.paraboxUrl,'uat')
      if(git(['rev-parse',uat+':'+options.submodulePath],{cwd:work})!==old ||
         git(['rev-parse',uat+':'+SCHEMA_PATH],{cwd:work})!==git(['rev-parse',parent+':'+SCHEMA_PATH],{cwd:work}))
        throw Error('Parabox UAT already has a different pin or schema. Review before proposing.')
      const repo='megaCooker/parabox-monorepo'
      const compare='https://github.com/'+repo+'/compare/uat...'+branch
      if(git(['ls-remote','--heads',options.paraboxUrl,branch]))throw Error('Existing branch: '+compare)
      // Check the PR account before creating a branch so missing gh authentication is recoverable.
      const permission=run('gh',['api','repos/'+repo,'--jq','.permissions.push'],{cwd:work})
      if(permission!=='true')throw Error('Parabox write permission is unavailable')
      git(['push',options.paraboxUrl,`HEAD:refs/heads/${branch}`],{cwd:work})
      try{
        pullRequest=run('gh',['pr','create','--repo',repo,'--base','uat','--head',branch,'--draft',
          '--title','更新三款游戏的 Ares 引用至 '+target.slice(0,12),
          '--body','只更新 ares-game-factory 引用。Ares 侧已验证三款玩家包与六个入口，待 Parabox 在 UAT 验收。\n\nhttps://github.com/alonessares-bit/Ares-game-factory/tree/'+target+'/games/flagships'],{cwd:work})
      }catch(error){
        throw Error('Branch pushed. Draft PR not confirmed. Check '+compare+'\n'+error.message)
      }
      submit='submitted-to-uat'
    }
    const result={status:'proposal-generated',parent,old,target,published,branch,patch:patch,verified:true,submit,pullRequest}
    writeReport(join(out,'report.json'),{...result,patch:patch.split(/[\\/]/).pop()})
    return result
  } finally {
    rmSync(scratch,{recursive:true,force:true})
  }
}

if(process.argv[1]===fileURLToPath(import.meta.url)) {
  try {
    const options=parse(process.argv.slice(2))
    console.log(options.help?USAGE:JSON.stringify(createProposal(options),null,2))
  } catch (error) {
    console.error(error.message)
    process.exitCode=1
  }
}
