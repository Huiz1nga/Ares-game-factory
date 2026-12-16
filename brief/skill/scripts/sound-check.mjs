// Exercise the shipped Web Audio library and the probe itself, with a real isolated browser.
// Uses a synthetic controls fixture. No game output is read or changed.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import path from 'node:path'
import {skill} from './craft.mjs'
import {capture} from './probe.mjs'
import {write} from './content.mjs'
import {withBrowser} from './play.mjs'
import {inspect} from './gate.mjs'
const dir=path.resolve(process.argv[2])
assert(!fs.existsSync(dir),'unused folder required')
const root=path.join(dir,'fixture')
fs.mkdirSync(root,{recursive:true})
const html='<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>'+
 '<canvas></canvas><button data-testid="strike">Test</button><button data-testid="mute">Sound</button><p>Ready</p><script>'+
 ['runtime','audio'].map(f=>fs.readFileSync(path.join(skill,'kits',f+'.js'),'utf8')).join('\n')+
 '\nconst fx=ZC.sound({color:"sky"}),btn=document.querySelector("button"),mute=document.querySelectorAll("button")[1];fx.bind(mute);let hits=0;btn.onclick=()=>{fx.play("pick");document.querySelector("p").textContent=(fx.muted?"Silent ":"Note ")+ ++hits};</script></body></html>'
fs.writeFileSync(path.join(root,'index.html'),html)
const mode={inputs:'! test=strike 130 ! test=mute test=strike 120 ! test=mute 230 test=strike 230 !',expect:'Note 3',stages:['Ready','Note 1','Silent 2','Note 3']}
const file=path.join(dir,'plan.json')
write(file,{slug:'zc-audio',author:'qa-fixture',brief:'Mixer and mute cycle',reference:{title:'Internal mixer',url:'https://example.org',observe:'Not a game. Probe fixture only.'},desktop:mode,phone:mode,sound:true})
await withBrowser(async()=>{
 for(const id of ['desktop','phone']){
  const r=await capture(file,root,dir,id)
  console.log(id,JSON.stringify(r.audio))
  assert.equal(r.audio.contexts,1,'expected one context')
  assert.equal(r.audio.voices,6,'only two pick cues and one unmute flag')
 }
})
inspect(file,root,dir)
console.log('Sound fixture passed. This does not assess listening quality.')
