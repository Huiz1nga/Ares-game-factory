import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {plan,defaults} from '../../forge/recipe.mjs'
import {posts} from '../editorial/catalog.mjs'
import {prove} from '../../../checks/phase5/proof-200.mjs'

export const output=fileURLToPath(new URL('./',import.meta.url))
export const work=fileURLToPath(new URL('../../../.local/reels-work/',import.meta.url))
export const sha=data=>createHash('sha256').update(data).digest('hex')
export const hz=60, fps=30, stride=hz/fps
// 首个采样步和最后一个采样步均包含在短片中。按门线、起跳和落地逐条选择。
const cuts=[
  [70,470],   // 霓虹首弯加速，连续两门
  [30,288],   // 水墨首跳到第五颗星
  [150,548],  // 沙海前两环，切向第三环
  [94,480],   // 雪岭换向
  [26,278],   // 楼顶掠过缺口
  [160,686],  // 山水三环
  [118,528],  // 沙海长左弯
  [33,333],   // 雪山平台四次着陆加末次摘星
  [144,542],  // 霓虹右上转左下
  [152,680],  // 水墨公路三门
  [27,231],   // 沙海折返摘齐五颗星
  [384,786],  // 雪岭第二环对准后松手
]

export async function sources(){
  assert.equal(posts.length,12)
  const items=[]
  for(const [i,post] of posts.entries()){
    const {id,ids,options}=post
    assert.equal(id,'clip-'+String(i+1).padStart(2,'0'))
    assert.deepEqual(options,defaults)
    assert.deepEqual(options,{seed:42,difficulty:'normal',target:5})
    const p=plan(ids,options)
    assert.equal(p.status,'ready',id+' '+p.summary)
    const config=p.config
    assert.ok(['drive','jump','fly'].includes(config.engine))
    const proof=prove(config)
    assert.ok(proof.ok,id+' '+proof.issue)
    const [firstTick,lastTick]=cuts[i]
    const frames=1+(lastTick-firstTick)/stride
    assert.ok(Number.isInteger(frames)&&frames/fps>=3&&frames/fps<=9)
    assert.ok(firstTick>0&&lastTick<=proof.live.frame,id+' 切点越过终局')
    assert.ok(frames/fps>=5||proof.live.frame<hz*5)
    const scores=proof.live.scores.filter(([n])=>n>=firstTick&&n<=lastTick)
    assert.ok(scores.length>=1)
    const modulePath='production/forge/'+config.engine+'/index.mjs'
    const bytes=await readFile(new URL('../../../'+modulePath,import.meta.url))
    const moduleURL='data:text/javascript;base64,'+bytes.toString('base64')
    const recipe={id,ids,options,config,modulePath,moduleSha256:sha(bytes),
      proof:{inputHash:proof.inputHash,totalTicks:proof.live.frame,scores:proof.live.scores,finalHash:proof.live.finalHash},
      cut:{firstTick,lastTick,stride,frames,seconds:frames/fps,scores}}
    items.push({recipe,moduleURL,runs:proof.runs})
  }
  return items
}
