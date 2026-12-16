// Regenerate a self-contained handoff folder from the same approved takes and recipes as discovery.
import {mkdir,copyFile,writeFile,readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {feed,labels} from '../../studio/highlights/model.mjs'
import {makePortable} from '../../studio/highlights/portable/index.mjs'
const out=resolve('.local/releases/造场-'+feed.length+'局实机接力')
const source=new Map()
for(const base of new Set(feed.map(r=>r.base))){
  const clips=resolve('studio/highlights',base,'reels')
  source.set(base,{clips,metadata:JSON.parse(await readFile(clips+'/metadata.json','utf8'))})
}
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
await mkdir(out+'/play',{recursive:true});await mkdir(out+'/clips',{recursive:true})
const cards=[],lines=['造场出品   /   实机接力 01','解压整个文件夹后，用浏览器打开 index.html。每个 play 文件都能独立试玩、修改和再导出。',feed.length+' 段无声实机视频由测试按键驱动，只使用造场自制场景。','']
for(const row of feed){
  const {id,config,caption,channel,challenge,recipe}=row
  const {clips,metadata}=source.get(row.base)
  const clip=metadata.clips.find(c=>c.id===id)
  assert.deepEqual(clip.ids,recipe.ids)
  for(const ext of ['mp4','jpg']){
    const file=id+'.'+ext,bytes=await readFile(clips+'/'+file)
    assert.equal(createHash('sha256').update(bytes).digest('hex'),clip.media[file].sha256)
    await copyFile(clips+'/'+file,out+'/clips/'+file)
  }
  const {html}=await makePortable(recipe)
  await writeFile(out+'/play/'+id+'.html',html)
  const meta=[labels[config.engine],labels[config.world],labels[config.feel]].join(' · ')
  lines.push(id+'   /   '+channel.name+'   /   '+meta,caption,challenge,'')
  cards.push('<article><video playsinline muted loop controls preload="none" src="clips/'+id+'.mp4" poster="clips/'+id+'.jpg"></video><div><small style="color:'+channel.color+'">'+id.slice(-2)+'　'+escape(channel.name)+'</small><h2>'+escape(caption)+'</h2><p>'+escape(challenge)+'</p><footer><span>'+meta+'</span><a href="play/'+id+'.html">试玩并改版 ↗</a></footer></div></article>')
}
await writeFile(out+'/实机文案.txt','\uFEFF'+lines.join('\r\n'))
await copyFile('studio/highlights/editorial/contact.jpg',out+'/选帧总览.jpg')
await writeFile(out+'/index.html','<!doctype html><html lang="zh-CN"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>造场 · '+feed.length+' 局实机接力</title><style>*{box-sizing:border-box}body{margin:0;padding:4vw;background:#0b1119;color:#f3f7fa;font:16px/1.5 system-ui,sans-serif}main{max-width:1230px;margin:auto}header{padding:15px 0 28px}b{color:#c3f59c}h1{font-size:clamp(31px,4vw,54px);margin:10px 0;letter-spacing:-.03em}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(435px,100%),1fr));gap:24px}article{border-radius:20px;overflow:hidden;background:#141e2a;display:flex;flex-direction:column}video{width:100%;aspect-ratio:16/9;display:block;background:#061019}article div{padding:clamp(16px,2vw,26px);flex:1;display:flex;flex-direction:column}h2{font-size:clamp(21px,1.85vw,27px);margin:8px 0}p,span{color:#becadc;margin:0}small{font-size:14px;font-weight:700}footer{margin-top:auto;padding-top:24px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:14px}a{background:#bff49b;color:#101a27;padding:11px 18px;border-radius:12px;text-decoration:none;font-weight:700}a:hover{background:#e0ffc8}</style><main><header><b>造场出品　 /　实机接力　 01</b><h1>这局，换你来。</h1><p>点播放看自动操作回放，点试玩从头玩。改好后，下载你的版本发给朋友，对方也能继续改。</p></header><section>'+cards.join('')+'</section></main><script>document.addEventListener("play",event=>{for(const v of document.querySelectorAll("video"))if(v!==event.target)v.pause()},true)</script></html>')
console.log('Built',cards.length,'recordings and editable games at',out)
