// 只读复验不依赖旧目录。--record 时读取本轮备份摘要，确认交接、文案与所有输入原封未动。
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {base,hash,read} from './choreography.mjs'
import {clips} from './manifest.mjs'
import {renderer,stable} from './art.mjs'
const record=process.argv.includes('--record')
const files=['catalog.mjs','manifest.mjs','moments.mjs','takes.mjs','choices.json','timeline.json',
  'links.json','requirements.json','editorial.mjs','recipes.json','precision.json',...clips.map(c=>'recipes/'+c.id+'.json')]
const check=record?read('../../../.local/18-8/sha256-before.json'):read('alignment.json').unchanged
const unchanged=Object.fromEntries(files.map(f=>{
  const stamp=hash(readFileSync(base(f)))
  assert.equal(stamp,check[f],f+' 应与首次交付一致')
  return [f,stamp]
}))
stable()
const pixels=read('pixels.json'),editor=read('editor.json'),hands=read('hands.json').rows
assert.deepEqual(pixels.renderer,renderer)
const ff=(args,input)=>execFileSync('ffmpeg',['-nostdin','-v','error','-xerror','-threads','1','-filter_threads','1',...args],{input,maxBuffer:10<<20,windowsHide:true})
const frame=(file,n=0)=>ff(['-i',fileURLToPath(base(file)),'-vf','select=eq(n\\,'+n+'),scale=960:540:flags=area','-frames:v','1','-pix_fmt','rgb24','-threads','1','-f','rawvideo','pipe:1'])
const pairs=[],rows=[]
for(const [i,c] of clips.entries()){
  const {id,handoff:h}=c,source=pixels.clips[i]
  assert.deepEqual([source.id,source.exactFrames,source.handoff],[id,c.frames,h.tick])
  const rgba=source.rgbaSha256[h.tick]
  const ui=hands.filter(row=>row.id===id),e=editor[i]
  assert.deepEqual(ui.map(r=>r.input),['touch','keyboard'])
  for(const row of ui)assert.deepEqual([row.start.tick,row.start.frame],[h.tick,rgba])
  assert.deepEqual([e.id,e.handoff,e.native,e.pausedPixelsMatch,e.offlinePixelsMatch,e.threeStateHashesMatch],[id,h.tick,rgba,true,true,true])
  const movie=frame(c.video,h.frame),offline=frame('editor-'+id+'.jpg')
  assert.equal(movie.length,960*540*3)
  assert.equal(offline.length,movie.length)
  let sum=0
  for(let i=0;i<movie.length;i++)sum+=Math.abs(movie[i]-offline[i])
  const mean=+(sum/movie.length).toFixed(4)
  assert.ok(mean<9,id+' 接手画面压缩偏差 '+mean)
  rows.push({id,frame:h.frame,tick:h.tick,nativeRGBA:rgba,matched:['recording','touch','keyboard','portable'],decodedVsOfflineJpgMeanRgb:mean})
  pairs.push(movie,offline)
  console.log(id,'原生一致，解码与离线 JPG 平均通道差',mean)
}
const sheet=ff(['-f','rawvideo','-pixel_format','rgb24','-video_size','960x540','-i','pipe:0',
  '-vf','scale=512:288:flags=area,tile=2x3:padding=4:color=0x0c141d','-frames:v','1','-q:v','2','-f','image2pipe','-c:v','mjpeg','pipe:1'],Buffer.concat(pairs))
const report={unchanged,rows}
if(record){
  writeFileSync(base('alignment.json'),JSON.stringify(report,null,2)+'\n')
  writeFileSync(base('alignment.jpg'),sheet)
}else{
  assert.deepEqual(report,read('alignment.json'))
  assert.ok(sheet.equals(readFileSync(base('alignment.jpg'))))
}
