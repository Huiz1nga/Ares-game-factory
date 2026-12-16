// 从注册表定位本机资源。一次只解码一份，所有中间帧经管道读取。
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {feed,signature} from '../../model.mjs'
import {seasons,clipFile,knownClip} from '../../series.mjs'

const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)))
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const timelines=new Map(seasons.map(s=>[s.base,read('../../'+s.base+'timeline.json')]))
const ids=seasons.flatMap(s=>s.posts.map(p=>p.id))
assert.equal(ids.length,88)
assert.deepEqual([...ids].sort(),feed.map(p=>p.id).sort())
assert.equal(new Set(ids).size,ids.length)
assert.ok(!knownClip('clip-000'))
assert.throws(()=>clipFile('clip-000'),/没有这个片段/)
const assets=[]
for(const p of [...feed].sort((a,b)=>a.id.localeCompare(b.id))){
  const {id,recipe}=p
  const t=timelines.get(p.base)[id]
  assert.deepEqual(t.ids,p.ids)
  assert.equal(t.sig,signature(recipe))
  assert.equal(t.lastTick,t.firstTick+(t.frames-1)*t.stride)
  const stem=clipFile(id)
  assert.equal(stem,p.base+'reels/'+id)
  const row={id,stem,frames:t.frames}
  for(const ext of ['mp4','jpg']){
    const file=fileURLToPath(new URL('../../'+stem+'.'+ext,import.meta.url))
    const media=readFileSync(file)
    const raw=execFileSync('ffmpeg',['-v','error','-xerror','-nostdin','-threads','1','-filter_threads','1','-i',file,'-map','0:v:0','-an',
      '-vf','scale=32:18:flags=area,format=gray','-fps_mode','passthrough','-c:v','rawvideo','-threads','1','-f','rawvideo','-'],
      {maxBuffer:4*1024*1024,windowsHide:true})
    const stride=32*18
    assert.equal(raw.length,(ext==='mp4'?t.frames:1)*stride,id+'.'+ext+' 帧数不符')
    const distinct=new Set()
    for(let i=0;i<raw.length;i+=stride)distinct.add(sha(raw.subarray(i,i+stride)))
    if(ext==='mp4')assert.ok(distinct.size>1,id+' 没有画面变化')
    row[ext]={bytes:media.length,sha256:sha(media),frames:raw.length/stride,distinct32x18:distinct.size}
  }
  assets.push(row)
  if(assets.length%20===0)console.log(assets.length,'组 MP4 和 JPG 解码完成')
}
const totalFrames=assets.reduce((n,a)=>n+a.frames,0)
const report={kind:'single-thread FFmpeg full decode',count:assets.length,totalFrames,assets}
const path=new URL('./media.json',import.meta.url)
if(process.argv.includes('--record'))writeFileSync(path,JSON.stringify(report,null,2)+'\n',{flag:'wx'})
else {
  const old=read('./media.json')
  // FFmpeg 版本之间缩图的边界取整可能不同，以文件、解码帧数和存在画面变化为准。
  const canonical=rows=>rows.map(({id,stem,mp4,jpg})=>[id,stem,mp4.sha256,mp4.frames,jpg.sha256,jpg.frames])
  assert.deepEqual(canonical(assets),canonical(old.assets))
}
console.log('OK',assets.length,'MP4 / JPG，',totalFrames,'帧')
