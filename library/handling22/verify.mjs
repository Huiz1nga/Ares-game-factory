import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {build,verify} from './build.mjs'
import {trial} from './trial.mjs'
import {replay} from './replay.mjs'
const compiled=build()
verify(compiled)
const summary={bundle:compiled.stats,trial:await trial(),replay:replay()}
const data=JSON.stringify(summary,null,2)+'\n'
const url=new URL('evidence.json',import.meta.url)
if(process.argv.includes('--write'))writeFileSync(url,data,{flag:'wx'})
console.log({host:summary.trial.stats,simulated:summary.replay.stats})
assert.ok(data===readFileSync(url,'utf8').replaceAll('\r\n','\n'),'来源、宿主或实测与交付时不同。先单独运行 trial.mjs / replay.mjs 复核，不覆盖交付。')
