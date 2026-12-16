// 只比对已公开片库的文件与按键时间线，不读取私有历史。相似题材仍须人工查看。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {feed} from '../model.mjs'
import {posts,clipFile} from '../series.mjs'
import {base,hash,digest,read} from './choreography.mjs'
import {clips} from './manifest.mjs'
const current=new Set(clips.map(c=>c.id)),pictures=new Set(),tapes=new Set(),lists=new Map()
for(const p of posts){
  if(current.has(p.id))continue
  const path=clipFile(p.id)
  assert.match(path,/^\.\/(?:season\d+\/)?reels\/clip-\d+$/)
  pictures.add(hash(readFileSync(base('../'+path+'.mp4'))))
  if(!lists.has(p.base))lists.set(p.base,read('../'+p.base+'timeline.json'))
  const recorded=lists.get(p.base)[p.id]
  assert.ok(recorded?.runs)
  tapes.add(digest(recorded.runs))
}
const own=read('./timeline.json')
for(const c of clips){
  const earlier=feed.filter(p=>!current.has(p.id)&&p.config.engine===c.engine&&p.config.pattern===c.pattern)
  console.log(c.id,c.engine+'.'+c.pattern,'公开片库中其他同机制原片',earlier.map(p=>p.id))
  const pic=hash(readFileSync(base(c.video))),trace=digest(own[c.id].runs)
  assert.ok(!pictures.has(pic)&&!tapes.has(trace),c.id+' 与旧片或同批素材相同')
  pictures.add(pic);tapes.add(trace)
}
console.log('已与公开片库其余',posts.filter(p=>!current.has(p.id)).length,'段逐一比对，本季无相同视频或完全相同的按键记录')
