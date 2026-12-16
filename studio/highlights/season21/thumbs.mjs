// 小图只取正式首帧海报。原有 720p JPG 与接手原图仍走 reels 与 stills。
import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {read,hash,base} from './choreography.mjs'
import {clips} from './manifest.mjs'
const record=process.argv.includes('--record')
const meta=read('reels/metadata.json')
if(record)mkdirSync(base('thumbs'),{recursive:true})
const thumb={credit:'造场出品',source:'first-sampled-frame',width:480,height:270,clips:[]}
for(const [i,c] of clips.entries()){
  const path='./thumbs/'+c.id+'.jpg',source=readFileSync(base(c.poster))
  const sha=meta.clips[i].media[c.id+'.jpg'].sha256
  assert.equal(hash(source),sha)
  const data=execFileSync('ffmpeg',['-nostdin','-v','error','-threads','1','-filter_threads','1','-i','pipe:0','-vf','scale=480:270:flags=area','-frames:v','1','-q:v','2','-c:v','mjpeg','-threads','1','-f','image2pipe','pipe:1'],{input:source,windowsHide:true})
  thumb.clips.push({id:c.id,path,frame:0,tick:c.firstTick,poster:c.poster,posterSha256:sha,sha256:hash(data),bytes:data.length})
  if(record)writeFileSync(base(path),data)
  else assert.ok(data.equals(readFileSync(base(path))))
}
if(record)writeFileSync(base('thumbs/metadata.json'),JSON.stringify(thumb,null,2)+'\n')
else assert.deepEqual(thumb,read('thumbs/metadata.json'))
console.log('核对首帧缩略图',thumb.clips.length)
