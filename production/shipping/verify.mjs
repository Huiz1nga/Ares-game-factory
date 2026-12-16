import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync, realpathSync } from 'node:fs'
import { join, dirname, basename, relative } from 'node:path'
import { build,source,output } from './build.mjs'
import { checkPacks,sha } from './verify-pack.mjs'
import { checkBrowser } from './verify-browser.mjs'
import assert from 'node:assert/strict'
const trial=process.argv.includes('--trial'), record=process.argv.includes('--record')
assert(!(trial&&record))
const tmp=mkdtempSync(join(source,'.check-'))
try {
  process.env.TEMP=process.env.TMP=tmp
  const root=trial?build(join(tmp,'trial')):output
  for (const name of ['host.mjs','host.html'])assert.deepEqual(readFileSync(join(source,name)),readFileSync(join(root,name)))
  const checks=checkPacks(root,tmp)
  const {screens,result}=await checkBrowser(root)
  const report={scope:'内部自动化联调，单款自研游戏，非用户验收、未接生产',node:process.version,checks,browser:result}
  if(record) {
    const proof=join(root,'proof')
    mkdirSync(proof)
    for(const [name,bytes] of Object.entries(screens))writeFileSync(join(proof,name),bytes,{flag:'wx'})
    writeFileSync(join(proof,'results.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
    const paths=readdirSync(root,{recursive:true,withFileTypes:true}).filter(e=>e.isFile()).map(e=>relative(root,join(e.parentPath,e.name)).replaceAll('\\','/')).sort()
    writeFileSync(join(root,'SHA256SUMS.txt'),paths.map(path=>sha(readFileSync(join(root,path)))+'  '+path).join('\n')+'\n',{flag:'wx'})
  } else if(!trial) {
    const lines=readFileSync(join(root,'SHA256SUMS.txt'),'utf8').trim().split('\n')
    for(const line of lines) {
      const [digest,path]=line.split('  ')
      assert(!path.includes('..') && !path.includes(':') && !path.startsWith('/'))
      assert.equal(sha(readFileSync(join(root,path))),digest,path)
    }
  }
  console.log(JSON.stringify({trial,record,packages:checks.packages.map(p=>p.version),originalTicks:checks.sourceVsOriginalTicks,gameCode:checks.gameCodeSha256,inputs:[result.first.end.trusted,result.second.end.trusted,result.restored.end.trusted,result.preview.end.trusted],touch:[result.touch.trusted,result.direct.trusted],cash:[result.first.end.coins,result.second.end.coins,result.restored.end.coins],canvas:result.matchingInitialCanvas,disposals:result.lifecycle.disposals,requests:result.requests,errors:result.errors},null,2))
} finally {
  const path=realpathSync(tmp)
  if(dirname(path)===realpathSync(source) && basename(path).startsWith('.check-'))rmSync(path,{recursive:true,force:true,maxRetries:6,retryDelay:150})
}
