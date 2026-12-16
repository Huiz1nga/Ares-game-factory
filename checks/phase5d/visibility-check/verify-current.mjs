// Read only the public source allow-list. No repository crawl or live import.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const read=name=>readFileSync(new URL(name,import.meta.url))
const {sources,results}=JSON.parse(read('./evidence/readings.json'))
const publicFiles=[
  'studio/forge/visibility.mjs','studio/forge/finish.mjs','studio/forge/runtime.mjs',
  'studio/forge/lens/index.mjs','studio/forge/extra-controls/lens.mjs',
  ...results.map(({cfg})=>{
    assert.match(cfg.engine,/^[a-z]+$/)
    return 'production/forge/'+cfg.engine+'/index.mjs'
  })
]
const checks=publicFiles.map(p=>['../../../'+p,'../../../'+p])
checks.push(['playerCss','../../../studio/forge/player.css'])
assert.equal(checks.length,Object.keys(sources).length)
const changed=[]
for(const [key,file] of checks){
  if(createHash('sha256').update(read(file)).digest('hex')!==sources[key])changed.push(file)
}
console.log('生产模块与样式共',checks.length,'份，摘要发生变化',changed.length,'份')
if(changed.length){
  console.log(changed.join('\n'))
  process.exitCode=1
}
