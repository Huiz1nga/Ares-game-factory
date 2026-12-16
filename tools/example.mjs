import {readFile,mkdir,mkdtemp} from 'node:fs/promises'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {inspectIdea} from '../production/authoring/plan.mjs'
import {deliver,writeDelivery} from '../production/authoring/deliver.mjs'

// This consent is restricted to the included, predefined training example.
const input=JSON.parse(await readFile(new URL('../production/authoring/examples/snow.json',import.meta.url),'utf8'))
const {report}=inspectIdea(input)
assert.equal(input.answers.code,'survive.sweep')
assert.ok(report.review)
const materials=await deliver(input,{review:report.review})
assert.equal(materials.receipt.partial,false)
const base=fileURLToPath(new URL('../.local/',import.meta.url))
await mkdir(base,{recursive:true})
const dir=join(await mkdtemp(join(base,'trial-')),'game')
await writeDelivery(dir,materials)
for(const filename of ['play.html','remix.html','recipe.json','receipt.json']){
 const payload=await readFile(join(dir,filename),'utf8')
 assert.ok(payload.length>20)
 if(filename.endsWith('.html'))assert.match(payload,/<!doctype html/i)
 else JSON.parse(payload)
 console.log(pathToFileURL(join(dir,filename)).href)
}
