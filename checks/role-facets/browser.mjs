// Only the library graph is served, on a fresh localhost port. No studio or existing profile.
import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import * as explore from '../../library/explore.mjs'
import * as api from '../../library/facets.mjs'

function snapshot({search},{facets,rolesForGame,roleForMoment}){
  const {list,counts}=facets(search(''),{momentsOnly:true})
  const examples={}
  for(const [query,role] of [['游戏王：大师决斗','play'],['塔兰之战','play'],['幽灵行者','art'],['使命召唤','feel']]){
    const g=search(query,{momentsOnly:true,role})[0]
    examples[query]={id:g.id,roles:rolesForGame(g),choices:g.moments.filter(m=>roleForMoment(g,m)===role).map(m=>m.label)}
  }
  return {ready:list.length,roles:Object.fromEntries(counts.role),examples}
}
const here=fileURLToPath(new URL('./',import.meta.url))
const root=fileURLToPath(new URL('../../',import.meta.url))
const page=`<!doctype html><meta charset="utf-8"><body><script type="module">
import * as explore from '/library/explore.mjs'
import * as api from '/library/facets.mjs'
document.body.textContent=JSON.stringify((${snapshot})(explore,api))
</script>`
const server=createServer(async(req,res)=>{
  if(req.url==='/')return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(page)
  if(/^\/(library|fusion|lab|production)\/(?:[\w-]+\/)*[\w-]+\.mjs$/.test(req.url)){
    try{
      const js=await readFile(path.join(root,req.url))
      return res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'}).end(js)
    }catch{console.error('缺少模块',req.url)}
  }
  res.writeHead(404).end()
})
const profile=await mkdtemp(path.join(here,'profile-'))
try{
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve))
  const browser=process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'
  const child=spawn(browser,['--headless','--dump-dom','--disable-background-networking','--disable-extensions',
    '--disable-default-apps','--disable-sync','--disable-component-update','--no-first-run','--no-default-browser-check',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--user-data-dir='+profile,
    'http://127.0.0.1:'+server.address().port+'/'],{cwd:here,windowsHide:true,timeout:20000,
    stdio:['ignore','pipe','ignore'],env:{...process.env,TEMP:profile,TMP:profile}})
  let dom=''
  child.stdout.setEncoding('utf8').on('data',part=>{dom+=part})
  assert.equal(await new Promise((resolve,reject)=>child.once('error',reject).once('close',resolve)),0)
  const result=dom.match(/<body>([^<]+)<\/body>/)?.[1]
  assert.ok(result,dom.slice(0,500))
  const observed=JSON.parse(result)
  assert.deepEqual(observed,snapshot(explore,api))
  assert.ok(observed.examples['游戏王：大师决斗'].choices.includes('组建卡组'))
  assert.ok(!observed.examples['塔兰之战'].choices.includes('阵营切换'))
  console.log(JSON.stringify(observed))
}finally{
  server.close()
  server.closeAllConnections()
  assert.equal(path.dirname(profile),path.resolve(here))
  assert.match(path.basename(profile),/^profile-[a-zA-Z0-9]+$/)
  await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:250})
}
