import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {buildPassAlong} from '../index.mjs'
import {createHarvest} from '../../../../production/forge/harvest/index.mjs'
import {mountOrchard} from '../../app.mjs'
import {createArt} from '../../art.mjs'

test('nine combinations only, same three runtime functions, no external resources',async()=>{
  const names=new Set()
  for(const target of [3,5,7])for(const difficulty of ['easy','normal','hard']){
    const {html,filename}=await buildPassAlong({target,difficulty,score:99,text:'DO_NOT_EXPORT',history:['DO_NOT_EXPORT']})
    names.add(filename)
    assert.match(html,new RegExp('data-target="'+target+'" data-difficulty="'+difficulty+'"'))
    assert.equal(html,(await buildPassAlong({target,difficulty})).html)
    assert.equal((html.match(/<script\b/g)||[]).length,1)
    for(const fn of [createHarvest,createArt,mountOrchard])assert.ok(html.includes(fn.toString().replace(/\r\n?/g,'\n')))
    assert.doesNotMatch(html,/DO_NOT_EXPORT|outerHTML|localStorage|sessionStorage|indexedDB|XMLHttpRequest|WebSocket|\bfetch\s*\(|\bimport\s|\/studio\/|<script[^>]+src=/)
    assert.match(html,/connect-src 'none'/)
    assert.doesNotMatch(html.replaceAll('http://www.w3.org/2000/svg',''),/https?:\/\//)
  }
  assert.equal(names.size,9)
})
test('reject malformed rules and bad offline shells',async()=>{
  for(const config of [{target:4},{target:'3'},{target:null},{difficulty:'constructor'},{difficulty:['easy']},{difficulty:'</script>'}]){
    await assert.rejects(buildPassAlong(config),RangeError)
  }
  await assert.rejects(buildPassAlong({},async()=>''),/必要控件/)
  await assert.rejects(buildPassAlong({},async file=>(await readFile(file,'utf8')).replace('</body>','<script src="./bad"></script></body>')),/额外依赖/)
})
test('checked-in local gift matches fresh build byte for byte',async()=>{
  const {html,filename}=await buildPassAlong()
  assert.ok((await readFile(new URL('../'+filename,import.meta.url))).equals(Buffer.from(html)))
})
