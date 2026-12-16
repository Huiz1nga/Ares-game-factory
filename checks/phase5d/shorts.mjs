// Compile only authored text, chapter boundaries and digests. The player works over file: with scripts, no modules or network.
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {readPairs} from '../../studio/highlights/story-bank.mjs'
import {feed} from '../../studio/highlights/model.mjs'
import * as notes from '../../studio/highlights/fieldnotes/timeline.mjs'
import * as behind from '../../studio/highlights/behind/timeline.mjs'
import {samples} from '../../studio/highlights/tasting/launch.mjs'
import {readRecipe} from '../../studio/forge/all.mjs'
import * as direction from '../../studio/highlights/directors/timeline.mjs'
import * as first from '../../studio/highlights/directors2/timeline.mjs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const folder='studio/highlights/shorts/'
const clips=[
  [first,'first','别被第一眼骗了','鸟进圈就拍，建房就能多住人。三道题一起猜，你能猜对几道？','5b0509bde7d75e7d2e14641a29a8db0345382e689d05305ef7cb3bd522e497e7',['等快门','盖小镇','追包裹']],
  [direction,'direction','只换一个方向','前两局往右都对。第三局这球，还往右打吗？','a457a6890f9b7440135f6f60fa0c08b37da604d90523f701f16bab1cea81a1a8',['踩节奏','躲红藤','打个空当']]
]
const sha=b=>createHash('sha256').update(b).digest('hex')
export async function shorts(write=false){
  const data=[],files=['shorts/index.html','shorts/player.js','shorts/shorts.css','shorts/reels.js']
  const ids=new Set(),stories=await readPairs(async f=>JSON.parse(await readFile('studio/highlights/'+f,'utf8')))
  for(const [{chapters,total,fps},name,label,copy,digest,names] of clips){
    const body=await readFile(folder+name+'.mp4'),cover=await readFile(folder+name+'.jpg')
    assert.equal(sha(body),digest)
    assert.equal(cover.subarray(0,2).toString('hex'),'ffd8')
    assert.equal(chapters.length,3)
    files.push('shorts/'+name+'.mp4','shorts/'+name+'.jpg')
    const rows=chapters.map(({id,frame,tick,start,next,question,routes,quiz=frame},i)=>{
      const post=feed.find(p=>p.id===id)
      assert.ok(post&&!ids.has(id)&&start===(i?chapters[i-1].next:0))
      assert.ok(stories.some(s=>s.id===id&&s.frame===frame&&s.tick===tick),id+' fork moved')
      ids.add(id)
      const pair=stories.find(p=>p.id===id)
      assert.ok(quiz>=frame&&(quiz-frame)*2<pair.firstDifferentInput)
      assert.deepEqual([...routes].sort(),['a','b'])
      return {id,start,next,frame,quiz,order:routes.join(''),name:names[i],question:question.join(/[。！？，…]$/.test(question[0])?'':'，'),title:post.title}
    })
    data.push({label,tab:name==='first'?'猜第一眼':'换个方向',copy,name,total,fps,rows})
  }
  const anchors=Object.fromEntries(data.flatMap(r=>r.rows.map(({id,frame,quiz,order})=>[id,{frame,quiz,order}])))
  // A split screen demonstration opens two source recipes in independent
  // editing sessions. It must not be registered as a live, mid-game fork.
  {
    const name='behind',media=await readFile(folder+name+'.mp4')
    assert.equal(sha(media),'eb7e033a431cd2229899337d593149dfdeb845bad67e27d27feed1377f3e50ab')
    assert.equal((await readFile(folder+name+'.jpg')).subarray(0,2).toString('hex'),'ffd8')
    const returns=JSON.parse(await readFile('studio/highlights/behind/return.json','utf8'))
    assert.equal(returns.length,behind.chapters.length)
    const rows=behind.chapters.map((c,i)=>{
      const route=returns[i]
      assert.equal(c.id,route.id)
      assert.equal(c.start,i?behind.chapters[i-1].end:0)
      assert.equal(c.start,route.from*behind.fps)
      assert.equal(c.end,route.until*behind.fps)
      assert.equal(c.theatre,route.href)
      assert.deepEqual(c.links,route.options.map(r=>r.href))
      const versions=route.options.map((option,k)=>{
        const key=option.href.split('?sample=')[1]
        assert.match(key,/^t[0-9]{2}[ab]$/)
        assert.equal(key,'t'+c.id.slice(-2)+'ab'[k])
        const p=readRecipe(samples.get(key))
        assert.deepEqual(option.ids,p.ids)
        assert.deepEqual(option.picks,p.selections.map(s=>s.key))
        assert.deepEqual(option.applied,p.config)
        return {key,label:option.label}
      })
      assert.equal(versions.length,2)
      assert.ok(!ids.has(c.id));ids.add(c.id)
      return {id:c.id,start:c.start,next:c.end,question:['下雪了，谁先点亮金灯？','第二次闪避，谁能冲出去？','飞四秒，能差几个圈？'][i],name:route.name.slice(3),versions}
    })
    assert.equal(behind.outro.href.endsWith(rows.at(-1).versions[1].key),true)
    files.push('shorts/'+name+'.mp4','shorts/'+name+'.jpg')
    data.unshift({label:behind.title,tab:'换款试试',copy:'雪没耽误点灯，第二次闪避倒是按了个寂寞。换你飞 B，能穿过第一个圈吗？',name,total:behind.frames,fps:behind.fps,rows})
  }
  // The last scene is one uninterrupted change of mind, not a fictional A/B cut.
  // It returns to its actual fork point. Normal branch order on the destination
  // is intentionally independent from the editing decisions in this film.
  {
    const {chapters,fps,total,title}=notes
    const name='fieldnotes'
    const returns=JSON.parse(await readFile('studio/highlights/fieldnotes/return.json','utf8'))
    assert.equal(returns.length,chapters.length)
    assert.equal(sha(await readFile(folder+name+'.mp4')),'ee360fe5f95f061ea39c9fbbd7a5e5a93c89dafcbd5410882fee54cab4a82804')
    assert.equal(sha(await readFile(folder+name+'.jpg')),'0f1bd35f89e3760aada6444a8e96c3a40f11342080cf1a5e16d3d889a155e34d')
    const rows=chapters.map(({id,start,returnUntil,question,frame,tick,name,href,takes},i)=>{
      const post=feed.find(x=>x.id===id),entry=returns[i],pair=stories.find(s=>s.id===id)
      assert.ok(post&&pair&&!ids.has(id));ids.add(id)
      assert.deepEqual([id,start,returnUntil,frame,tick,href],[entry.id,Math.round(entry.from*fps),entry.until,entry.frame,entry.tick,entry.href])
      assert.deepEqual([pair.frame,pair.tick],[frame,tick])
      assert.deepEqual(post.config,entry.editor.config)
      assert.deepEqual(entry.takes.map(t=>[t.route,t.count]),takes)
      return {id,start,next:Math.round(returnUntil*fps),question,name,frame,title:post.title}
    })
    assert.equal(rows.at(-1).next,total)
    files.push('shorts/'+name+'.mp4','shorts/'+name+'.jpg')
    data.unshift({label:title,tab:'重来一次',copy:'只卖两块糕，值得花 6 枚币添炉吗？新炉赢了 0.6 秒，旧炉赢在钱袋子。',name,total,fps,sound:true,rows})
  }
  const js='window.ZC_REELS='+JSON.stringify(data)+'\n'
  const module='export const anchors='+JSON.stringify(anchors)+'\n'
  if(write){await writeFile(folder+'reels.js',js);await writeFile(folder+'anchors.mjs',module)}
  assert.equal((await readFile(folder+'anchors.mjs','utf8')).replaceAll('\r\n','\n'),module)
  assert.equal((await readFile(folder+'reels.js','utf8')).replaceAll('\r\n','\n'),js)
  return {files,episodes:data.length,rounds:ids.size}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)console.log(await shorts(process.argv.includes('--write')))
