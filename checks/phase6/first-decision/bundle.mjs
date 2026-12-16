import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {groups} from './freeze.mjs'
import {games} from '../../../fusion/weave/components.mjs'
const file=f=>new URL(f,import.meta.url)
const sha=x=>createHash('sha256').update(x).digest('hex')
const hashes={}
function read(path){
 const code=readFileSync(file(path),'utf8')
 hashes[path]=sha(code)
 return code
}
const root='../../../',studio=root+'studio/forge/',engines=root+'production/forge/'
const observations=JSON.parse(read('observations.json'))
function script(path,exports=null){
 const body=read(path).replace(/^export /gm,'')
 assert.ok(!/^import |<\/script|\beval\s*\(|\bfetch\s*\(/im.test(body),path)
 return exports?'(()=>{\n'+body+'\nreturn '+exports+'\n})()':body
}
const meta={}
for(const {key,stage,config,end} of observations.entries){
 const g=groups.find(x=>x.engine===config.engine)
 meta[key]={titles:g.titles,control:stage.keyboard,verb:stage.contract.verb,opening:stage.opening,
   prompt:stage.decision?.prompt||stage.contract.choice,variant:games[g.engine].variants[config.pattern],
   sameScore:end[0].score===end[1].score}
}
const modules=[
 'const meta='+JSON.stringify(meta).replaceAll('<','\\u003c'),
 script('takes.mjs'),script('facts.mjs'),
 script(studio+'runtime.mjs'),script(studio+'finish.mjs'),script(root+'production/goals/index.mjs'),
 read('index.mjs').replace(/^import .*$/gm,'').replace(/^export /gm,''),
 'const factories={'+groups.map(g=>g.engine+':'+script(engines+g.engine+'/index.mjs','createScene')).join(',')+'}',
 'const baseTouch='+script(studio+'gestures/index.mjs','createGestures'),
 'const extraTouch='+script(studio+'extra-controls/index.mjs','createGestures'),
 'const islandTouch={'+['construct','expedition'].map(e=>e+':'+script(engines+e+'/adapter.mjs','createGestures')).join(',')+'}',
 'const gestures=c=>(islandTouch[c.engine]||([\'dispatch\',\'deduce\'].includes(c.engine)?extraTouch:baseTouch))(c)'
]
const html=read('view.html').replace('PLAYER_STYLES',()=>read(studio+'player.css')).replace('BUNDLE',()=>modules.join('\n;\n'))
const result={hashes,sha256:sha(html)}
if(process.argv.includes('--new')){
 writeFileSync(file('index.html'),html,{flag:'wx'})
 writeFileSync(file('bundle.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'})
}else{
 assert.equal(result.sha256,sha(readFileSync(file('index.html'))),'打包来源已变，保留离线副本')
 assert.deepEqual(result,JSON.parse(readFileSync(file('bundle.json'))))
}
console.log('离线页',result.sha256,Buffer.byteLength(html))

