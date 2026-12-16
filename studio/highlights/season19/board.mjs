// 逐帧解码抽取，不叠字。左起为切入、接手、精彩帧、结束。
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dir} from './browser.mjs'
import {base as root} from './choreography.mjs'
const pairs=(await import('./manifest.mjs')).clips
const rootLocal=root('./review.jpg')
const run=(args,input)=>execFileSync('ffmpeg',['-v','error','-xerror','-y','-threads','1','-filter_threads','1',...args],
  {input,maxBuffer:15<<20,windowsHide:true})
mkdirSync(dir,{recursive:true})

const frames=[]
for(const p of pairs){
  for(const f of [0,p.handoff.frame,p.hero.frame,p.frames-1]){
    const raw=run(['-i',fileURLToPath(root(p.video)),
      '-vf','select=eq(n\\,'+f+'),scale=352:198:flags=area','-frames:v','1',
      '-pix_fmt','rgb24','-threads','1','-f','rawvideo','pipe:1'])
    assert.equal(raw.length,352*198*3)
    frames.push(raw)
  }
}
const sheet=run(['-f','rawvideo','-pixel_format','rgb24','-video_size','352x198','-i','pipe:0','-vf',
  'tile=4x'+pairs.length+':padding=4:color=0x0a101a','-frames:v','1','-q:v','2',
  '-f','image2pipe','-c:v','mjpeg','pipe:1'],Buffer.concat(frames))
if(process.argv.includes('--record'))writeFileSync(rootLocal,sheet)
else assert.ok(sheet.equals(readFileSync(rootLocal)))
console.log('抽帧核对通过',frames.length)
