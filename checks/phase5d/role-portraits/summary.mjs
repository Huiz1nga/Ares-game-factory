// Optional argument points to a new audit.json emitted by audit.mjs.
import {readFile} from 'node:fs/promises'
const path=process.argv[2]||new URL('evidence/audit.json',import.meta.url)
const {results,extra,cross,extended,labels}=JSON.parse(await readFile(path))
const median=values=>{
  const sorted=values.filter(n=>n!=null).sort((a,b)=>a-b)
  return sorted.length?Number(((sorted[(sorted.length-1)>>1]+sorted[sorted.length>>1])*.5).toFixed(3)):null
}
const focus=results.filter(r=>extended.includes(r.cfg.engine))
const table=(rows,names)=>names.map(name=>{
  const f=rows.map(r=>r.findings.find(x=>x.name===name))
  function pair(k){return ['before','after'].map(v=>median(f.map(x=>x[v][k]))).join(' → ')}
  return {mode:labels[name]||name,textCount:f.filter(x=>x.before.textPixels).length,text:pair('textSignal'),luma:pair('luma'),rgb:pair('rgbChange'),chroma:pair('colorSignal')}
})
console.log('组件总览 · 原处理 → 试验保护')
console.table(table(results,cross))
console.log('五类重点交叉')
console.table(table(focus,Object.keys(labels)))
console.log('最相似的五对 · 每通道绝对差的中位数')
console.table(focus[0].matrix.map(([a,b],i)=>({a:labels[a],b:labels[b],distance:median(focus.map(r=>r.matrix[i][2]))})).sort((x,y)=>x.distance-y.distance).slice(0,5))
console.log('附加变体')
console.table(extra.map(r=>({engine:r.cfg.engine,pattern:r.cfg.pattern,...table([r],['night'])[0]})))
