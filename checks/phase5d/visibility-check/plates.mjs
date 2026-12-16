// Build the static, file://-compatible contents from the local frozen evidence.
// Use "node plates.mjs" to inspect. The viewer needs neither node nor a server.
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const read = name=>JSON.parse(readFileSync(new URL('./evidence/'+name+'.json',import.meta.url)))
const {results}=read('readings'),{groups}=read('colors')
export const plates=['dispatch','deduce','deck','merge','circuit','logic','tactics','quest','story','idle','workshop','survive'].map(key=>{
  const row=results.find(r=>r.cfg.engine===key)
  const frame=row.trace.find(f=>f.id===row.focus)
  return {
    key,mode:row.focus,file:key+'-'+row.focus,t:row.t,reading:row.reading,world:row.cfg.world,
    text:[1,frame.before.text,frame.production.text],pair:groups[key]??null
  }
})
export const script='window.plates='+JSON.stringify(plates)+';\n'
if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) process.stdout.write(script)
