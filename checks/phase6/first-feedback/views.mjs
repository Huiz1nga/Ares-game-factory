import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {path,make,bits} from './group.mjs'
import {expand} from './input.mjs'
import {facts} from './signals.mjs'
import assert from 'node:assert/strict'
const evidence=JSON.parse(readFileSync(new URL('evidence.json',import.meta.url),'utf8'))
// Each top row is a simultaneous comparison. No annotations over the actual draw output.
const cards=[
  ['workshop.pulse','采收经营',96,[[30,'action','采果之后'],[185,'action','交单之后'],[185,'other','只采不加工']]],
  ['traverse.sweep','山野探路',155,[[352,'action','松手减速'],[370,'action','绕泉停稳'],[370,'other','近路停稳']]],
  ['survive.sweep','俯视生存',88,[[145,'action','拾盾后停步'],[88,'other','拾双箭头'],[145,'other','提速后停步']]]
]
const code=[],jobs=[]
for(const [id,title,early,late] of cards){
  const row=evidence.rows.find(x=>x.id===id),c=row.c
  const js=readFileSync(path(c.engine),'utf8')
  assert.equal(createHash('sha256').update(js).digest('hex'),evidence.digest[c.engine])
  assert.doesNotMatch(js,/^import |<\/script|\bfetch\s*\(/im)
  code.push(c.engine+':(()=>{\n'+js.replace(/^export /gm,'')+'\nreturn createScene})()')
  const samples=[[early,'action','操作'],[early,'idle','静置'],[early,'wrong','错键'],...late]
  const takes=samples.map(([n,who,label])=>{
    const raw=expand(row.tracks[who].keys).slice(0,n)
    const g=make(c)
    for(const k of raw)g.step(1/60,bits(k))
    const s=g.snapshot()
    assert.deepEqual(facts(c,s),row.tracks[who].checkpoints[n])
    // Cross-platform floats are not used to attest the canvas.
    const names={workshop:['score','raw','goods','coins','produced','shipped'],traverse:['score','visited'],survive:['score','shield','wind','hp','blocks']}
    return {n,label,keys:raw,reference:Object.fromEntries(names[c.engine].map(k=>[k,s[k]]))}
  })
  jobs.push({title,c,id,takes})
}
process.stdout.write(`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'"><body><script>
'use strict'
try{
const make={${code.join(',\n')}}
const decode=${bits.toString()}
const jobs=${JSON.stringify(jobs)}
const images={}
function surface(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
for(const {c,id,title,takes} of jobs){
 const sheet=surface(1496,686),d=sheet.getContext('2d')
 d.fillStyle='#142431';d.fillRect(0,0,1496,686)
 d.fillStyle='#f8f0d8';d.font='bold 21px Microsoft YaHei';d.fillText(title+'   /   '+id+'   ·   60 步每秒',16,29)
 takes.forEach(({n,label,keys,reference},i)=>{
    const scene=make[c.engine](c),canvas=surface(960,540)
    for(const k of keys)scene.step(1/60,decode(k))
    const s=scene.snapshot()
    if(Object.keys(reference).some(k=>s[k]!==reference[k]))throw Error(id+' '+n+' mismatched')
    scene.draw(canvas.getContext('2d'))
    const x=16+i%3*492,y=75+Math.floor(i/3)*316
    d.fillStyle='#d1ebe6';d.font='18px Microsoft YaHei'
    d.fillText(label+'   ·   第 '+n+' 步',x,y-10)
    d.drawImage(canvas,x,y,480,270)
 })
 images[c.engine]=sheet.toDataURL('image/png').split(',')[1]
}
document.body.textContent='CAPTURE_'+JSON.stringify(images)+'_FINISH'
}catch(e){document.body.textContent='ERROR_'+e.message}
</script>`)

