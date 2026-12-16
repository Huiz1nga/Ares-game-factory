// Independent readings are append-closed in small batches. No grading function or prediction inputs.
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
export const url=f=>new URL(f,import.meta.url)
export const readText=f=>readFileSync(url(f),'utf8').replace(/^\uFEFF/,'').replaceAll('\r\n','\n')
export const data=f=>JSON.parse(readText(f))
export const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
export const seal=(f,obj)=>writeFileSync(url(f),JSON.stringify(obj,null,2)+'\n',{flag:'wx'})
export function originals(){
  const list=readdirSync(url('.')).filter(f=>/^[PVT]\d{3}\.txt$/.test(f)).sort()
  const opinions={}
  for(const name of list) {
    const lines=readText(name).trim().split('\n')
    assert.equal(lines[0].slice(0,4),name.slice(0,4))
    for(const line of lines){
      const [ticket,grade,theme,...rest]=line.split(' ')
      const reason=rest.join(' ')
      assert.match(ticket,/^[PVT]\d{3}$/)
      assert.match(grade,/^[ABCD]$/)
      assert.match(theme,/^[a-z]+$/)
      assert.ok(reason.length>=9 && /[\u4e00-\u9fff]/u.test(reason) && !/https?:|[a-zA-Z]{6}|\d{5}/.test(reason))
      assert.ok(!opinions[ticket])
      opinions[ticket]={grade,theme,reason}
    }
  }
  assert.equal(Object.keys(opinions).length,data('precheck.json').count)
  return opinions
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const opinions=originals(),stamp={draw:sha(data('lock.json')),check:sha(data('precheck.json')),opinions:sha(opinions),count:Object.keys(opinions).length}
  if(process.argv.includes('--seal'))seal('opinions.json',{at:new Date().toISOString(),...stamp})
  else {
    const {at,...original}=data('opinions.json')
    assert.deepEqual(stamp,original)
  }
  console.log(stamp)
}
