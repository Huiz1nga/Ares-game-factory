// Standalone, portable index of the per-page evidence. Individual PNGs stay local.
import {readFile,writeFile,copyFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const tag=process.argv[2]||''
assert.match(tag,/^[a-z0-9_-]*$/i)
const dir=k=>new URL('../../../.local/visual-release/'+k+tag+'/',import.meta.url)
const lines=['batch\tengine\tpattern\tviewport\topenedUTC\tcanvasW\tarrivalStartPct\tstartHits9\tfirstPress\toldCenter\tkey\tdirectDeltaCSS\tpausePctOnLaunch\tpausedScore\tresume\treadySHA256\trunSHA256']
for(const k of ['live','extra','small']){
  const report=JSON.parse(await readFile(new URL('review.json',dir(k))))
  for(const c of report.cases){
    const item=(s,key)=>s.items.find(i=>i.key===key)
    lines.push([k+tag,c.engine,c.config.pattern,c.width+'x'+c.height,c.open,c.ready.canvas.w,
      item(c.firstView,'start').onScreen,item(c.ready,'start').good,c.firstTap,c.initial.oldCenter,c.key,
      c.direct?c.direct.delta??'no-marker':'-',item(c.initial,'pause').onScreen,item(c.paused,'score')?.str,
      c.resume?.status,c.ready.hash,c.run.hash].join('\t'))
  }
}
assert.equal(lines.length,162)
await writeFile(new URL('matrix.tsv',dir('evidence')),lines.join('\n')+'\n',{flag:'wx'})
for(const [k,name] of [['live','360-run.jpg'],['extra','780-run.jpg']])
  await copyFile(new URL(name,dir(k)),new URL(k+'-'+name,dir('evidence')))

