// Keep the actual captured movies, portable HTML and validated input tapes
// together. The landing page only navigates. All play is the exported game.
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {moments} from '../../../studio/highlights/season16/moments.mjs'
import {lookup} from '../../../studio/highlights/model.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import {factory} from '../../phase5c/playback.mjs'
const dist='.local/p17/choice-cinema'
const release='output/交付/第17轮/实机高光/'
await mkdir(dist,{recursive:true})
const hash=b=>createHash('sha256').update(b).digest('hex')
const assets=[],proof=[]
const names=['098-选搭档','099-回船卸货','100-这一手牌']
const action=['换个搭档','松手时机','回收还是出牌']
const setup=['第二单要摘两颗星。换个搭档，跳力和落点都会变。','两颗浅贝已经装满背包。进圈能补氧，停稳才能交货。','只剩两格能量。手里的牌能点灯，也能拿去换能量。']
const colors=['#c4fc9b','#8ce6ff','#ffc68d']
for(const [i,name] of names.entries()){
  const n=i+98,id='clip-'+n,src=lookup.get(id),m=moments.get(id)
  const movie=await readFile(release+name+'.mp4'),file=await readFile(release+name+'-我来接手.html')
  const data=k=>JSON.parse(file.toString('utf8').split('id="zc-'+k+'">')[1].split('</script>')[0])
  const point=data('baton'),config=data('config')
  const kit=batonKit()
  assert.equal(kit.valid(point.runs),m.tick)
  assert.deepEqual(config,src.config)
  const {s}=kit.open(await factory(config),config,point)
  assert.equal(s.status,'playing')
  const time=(m.frame+.5)/30
  proof.push({n,title:src.title,frame:m.frame,tick:m.tick,time,end:point.end,score:s.score,movie:hash(movie),game:hash(file)})
  assets.push({n,time,title:src.title,topic:action[i],color:colors[i],caption:src.caption,lead:m.lead,
    channel:src.channel.name,tease:setup[i],video:movie.toString('base64'),game:file.toString('base64')})
}
const source=await readFile(new URL('./reels.template',import.meta.url),'utf8')
assert.equal(source.split('__REEL_DATA__').length,2)
const page=source.replace('__REEL_DATA__',()=>JSON.stringify(assets).replaceAll('<','\\u003c'))
await writeFile(dist+'/index.html',page)
const summary={humanEvidence:false,internal:true,sources:proof,bytes:Buffer.byteLength(page),sha256:hash(page)}
await writeFile(dist+'/proof.json',JSON.stringify(summary,null,2)+'\n')
console.log(summary.bytes,summary.sha256)
