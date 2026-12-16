// 逐帧解码抽取，不叠字。左列为原片接手帧，右两列来自分岔视频相同帧号。
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {dir} from './browser.mjs'
import {root} from './source.mjs'
const {pairs}=JSON.parse(readFileSync(root('./replays.json')))
const run=(args,input)=>execFileSync('ffmpeg',['-v','error','-xerror','-y','-threads','1','-filter_threads','1',...args],
  {input,maxBuffer:15<<20,windowsHide:true})
mkdirSync(dir,{recursive:true})
const write=process.argv.includes('--record')
const frames=[]
for(const p of pairs){
  for(const side of ['','a','b']){
    const raw=run(['-i',fileURLToPath(root(side?'./reels/'+p.id+'-'+side+'.mp4':p.source.original)),
      '-vf','select=eq(n\\,'+(side?p.posterFrame:p.frame)+'),scale=384:216:flags=area','-frames:v','1',
      '-pix_fmt','rgb24','-threads','1','-f','rawvideo','pipe:1'])
    assert.equal(raw.length,384*216*3)
    frames.push(raw)
  }
}
run(['-f','rawvideo','-pixel_format','rgb24','-video_size','384x216','-i','pipe:0','-vf',
  'tile=3x'+pairs.length+':padding=4:color=0x0a101a','-frames:v','1','-q:v','2',
  write?fileURLToPath(root('./compare-1.jpg')):join(dir,'compare-1.jpg')],Buffer.concat(frames))
