import {mkdirSync,mkdtempSync,readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {build} from '../production/shipping/build.mjs'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const base=resolve('.local','juice')
mkdirSync(base,{recursive:true})
const dir=build(mkdtempSync(join(base,'delivery-')))
for(const version of ['v1','v2']){
 const path=join('versions','snow-juice',version)
 const actual=readFileSync(join(dir,path,'play.json.gz'))
 const expected=readFileSync(join('integration','juice',path,'play.json.gz'))
 assert.equal(createHash('sha256').update(gunzipSync(actual)).digest('hex'),createHash('sha256').update(gunzipSync(expected)).digest('hex'),version+' player mismatch')
 console.log(version,createHash('sha256').update(actual).digest('hex'),actual.equals(expected)?'压缩包一致':'解压后一致')
}
console.log(dir)
