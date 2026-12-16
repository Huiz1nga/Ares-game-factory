// Extract executable modules only from our two reviewed local practice builds.
// Data URLs inside the snow exercise's downloadable files stay byte-for-byte intact.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const dir=fileURLToPath(new URL('../../../studio/forge/practice18/',import.meta.url))
function put(name,s){
  if(process.argv.includes('--write'))fs.writeFileSync(dir+name,s)
  else assert.equal(fs.readFileSync(dir+name,'utf8')===s,true,'stale '+name)
}
for(const type of ['travel','survival']){
  const input=fs.readFileSync(dir+type+'.html','utf8')
  const original=fs.readFileSync(new URL('../'+type+'18/index.html',import.meta.url),'utf8')
  assert.ok(original===input,'practice source differs from reviewed build')
  const matches=[...input.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)]
  assert.equal(matches.length,1)
  let source=matches[0][1]
  if(type==='travel'){
    const m=source.match(/^\s*import \{lesson\} from "(data:text\/javascript;base64,([a-zA-Z0-9+/=]+))"/)
    assert.ok(m)
    put('lesson.mjs',Buffer.from(m[2],'base64').toString('utf8'))
    source=source.replace(m[1],'./lesson.mjs')
    const fixture=JSON.parse(source.split('\n').find(l=>l.startsWith('const {packs,prefix}=')).split('prefix}=')[1])
    for(const pack of Object.values(fixture.packs)){
      const data=pack.html.match(/import \{createScene\} from "data:text\/javascript;base64,([^"]+)"/)[1]
      const scene=Buffer.from(data,'base64').toString()
      const modules=[...scene.matchAll(/data:text\/javascript;base64,([^"]+)/g)]
      assert.equal(modules.length,2)
      for(const [i,file]of ['production/forge/traverse/index.mjs','studio/forge/finish.mjs'].entries()){
        const live=fs.readFileSync(new URL('../../../'+file,import.meta.url),'utf8')
        assert.ok(Buffer.from(modules[i][1],'base64').toString().replaceAll('\r\n','\n')===live.replaceAll('\r\n','\n'),file+' has changed')
      }
    }
    source='import {createScene} from "../../../production/forge/traverse/index.mjs"\nimport {decorate} from "../finish.mjs"\n'+
      source.replace(/  const src=pack\.html\.match[^\n]+\n  create\[key\]=\(await import\(src\)\)\.createScene/,'  create[key]=decorate(createScene)')
    assert.ok(!source.includes('await import(src)'))
  }
  put(type+'-web.mjs',source)
  const web=input.replace(matches[0][0],'<script type="module" src="./'+type+'-web.mjs"></script>')
    .replace(/script-src 'unsafe-inline'(?: data:)?;/,"script-src 'self';")
  assert.ok(web.includes("script-src 'self'"))
  put(type+'-web.html',web)
  console.log(type,web.length,source.length)
}
