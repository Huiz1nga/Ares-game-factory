// 只读 GitHub 公开提交页与固定版本的文件页。仅解析公开字段，不执行页面内容，不保存正文。
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const projects=[
  {
    code:'t',repo:'IamSebastianDev/tackle-tactics',commit:'7fe7790683808da7f181cecc6ba04705d886ab7d',author:'Sebastian Heinz',
    files:[
      ['LICENSE','license','1-12 25-30'],
      ['src/config.ts','source','808-824 825-831'],
      ['src/engine/match.ts','source','504-506 586-596 738-747 749-767 769-797'],
      ['src/engine/rules.ts','source','11-18 40-41'],
      ['src/meta/story.ts','source','50-51 57 91-94 490 493-505 843-864']
    ]
  },
  {
    code:'f',repo:'FabianZettl/calciom',commit:'50eb66bae5bc535a60db76f71fda207a5f0b0a14',author:'Fabian Zettl',
    files:[
      ['LICENSE','license','1-12'],
      ['src/world.rs','source','64-67 1829-1835 1907-1911 1943-1948'],
      ['assets/regeln/belastung.toml','rules','13-18'],
      ['CREDITS.md','credits','5-12 13-17'],
      ['README.md','guide','97']
    ]
  }
]
const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8').replace(/^\uFEFF/,''))
const seen=new Set(read('../verified-search/complete/catalog.json').entries.map(x=>x.repo.toLowerCase()))
for(const dir of ['transfer-controls','decision-inputs15','causal-replay16']){
  for(const r of read('../'+dir+'/records.json').records)seen.add(r.repo.toLowerCase())
}
assert.equal(seen.size,475)
for(const p of projects){
  assert.ok(!seen.has(p.repo.toLowerCase()))
  seen.add(p.repo.toLowerCase())
}
const hex=(alg,bytes)=>createHash(alg).update(bytes).digest('hex')
async function publicInfo(url){
  // 单次最多请求两轮，不自动切换身份、站点或代理。
  for(let i=0;i<2;i++){
    try{
      const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(15000),headers:{'User-Agent':'PublicRosterStudy'}})
      if(!r.ok)throw Error('HTTP '+r.status)
      const html=await r.text()
      const json=html.match(/<script[^>]*data-target="react-app\.embeddedData"[^>]*>(.*?)<\/script>/s)
      if(!json)throw Error('公开页面缺少可比对的正文')
      return JSON.parse(json[1]).payload
    }catch(err){
      if(i===1||/HTTP 4/.test(err.message))throw Error(url+' '+err.message)
    }
  }
}
async function collect(p){
  const {repo,commit,author}=p
  const commitUrl='https://github.com/'+repo+'/commit/'+commit
  const page=await publicInfo(commitUrl)
  const info=page.commitRoute?.commit??page.commit
  assert.equal(info.oid,commit)
  const by=info.authors.map(a=>a.login||a.displayName)
  assert.ok(by.includes(repo.split('/')[0]))
  const files=[]
  for(const [path,kind,ranges] of p.files){
    const url='https://github.com/'+repo+'/blob/'+commit+'/'+path
    const data=await publicInfo(url)
    const layout=data.codeViewBlobLayoutRoute??data
    const lines=data['codeViewBlobLayoutRoute.StyledBlob']?.rawLines??layout.blob.rawLines
    assert.equal(layout.refInfo.currentOid,commit)
    assert.equal(layout.path,path)
    assert.ok(Array.isArray(lines)&&lines.length>0)
    assert.equal(lines.length,Number(layout.blob.headerInfo.lineInfo.truncatedLoc))
    if(kind==='license')assert.ok(lines[0].includes('MIT License')&&lines[2].includes(author))
    const links=ranges.split(' ').map(range=>{
      const [a,b=a]=range.split('-').map(Number)
      assert.ok(1<=a&&a<=b&&b<=lines.length)
      return url+'#L'+range.replace('-','-L')
    })
    const text=lines.join('\n')
    const short=layout.blob.headerInfo.shortPath
    assert.match(short,/^[\da-f]{7,40}$/)
    // 页面以行数组展示。只在与公开的短 Git 前缀相符时保留推算的完整 blob 值。
    const candidates=[]
    for(const sep of ['\n','\r\n'])for(const tail of [false,true]){
      const body=lines.join(sep)+(tail?sep:'')
      const bytes=Buffer.byteLength(body)
      const hash=hex('sha1','blob '+bytes+'\0'+body)
      if(hash.startsWith(short))candidates.push({blob:hash,bytes,separator:sep==='\n'?'LF':'CRLF',finalNewline:tail})
    }
    assert.equal(candidates.length,1,path+' 无法确认公开行与 blob 短前缀一致')
    files.push({path,kind,url,links,lines:lines.length,displaySha256:hex('sha256',text),short,...candidates[0]})
  }
  return {repo,commit,author,by,commitUrl,committed:info.committedDate,files}
}
const [mode,...keys]=process.argv.slice(2)
if(!['--capture','--check'].includes(mode)||keys.some(k=>!projects.some(p=>p.code===k)))throw Error('用 --check [t f] 复核已存凭据')
for(const p of projects.filter(p=>!keys.length||keys.includes(p.code))){
  const file='proof-'+p.code+'.json'
  try{
    const result=await collect(p)
    if(mode==='--check')assert.ok(JSON.stringify(read(file))===JSON.stringify(result),'摘要变更，原文件未修改')
    else writeFileSync(new URL(file,import.meta.url),JSON.stringify(result,null,2)+'\n',{flag:'wx'})
    console.log('OK',p.repo,result.files.length)
  }catch(e){process.exitCode=1;console.error('未完成',p.repo,e.message.slice(0,280))}
}
