// Reuse only known first-party exports matched to the download and capture receipts.
import {readFileSync as r,writeFileSync as w,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {decodeReturn} from '../portable/return.mjs'
const sha=x=>createHash('sha256').update(x).digest('hex')
const gameDir=process.argv[2]||'.local/p22/web-a',footage=process.argv[3]||'.local/p22/films-a'
const out=process.argv[4]||'.local/p22/room-a'
const shots=JSON.parse(r(join(footage,'report.json'))),downloads=JSON.parse(r(join(gameDir,'report.json')))
for(const a of [downloads,shots])assert.equal(a.errors.length+a.outbound.length+a.offlineRequests,0)
const labels=[
  {id:'traverse',name:'雪峰巡灯',kind:'山地穿行',prompt:'近路还是补给',question:'这趟补给，值得绕路吗？',
    story:'第一盏灯亮了。原片抄近路往左走，右边那眼蓝泉却能补一大截灯油。你会绕过去吗？',
    hint:'试试按住右上约 1.5 秒，再向前走。进灯圈后松手。',second:'试试三盏灯版',turn:'第一盏灯亮起'},
  {id:'survive',name:'雪地追光',kind:'俯视生存',prompt:'保住心，还是拿到盾',question:'这一下，该不该闪？',
    story:'迎面撞上影兽，背后就是一枚护盾。原片硬扛了一下，拿到了盾。现在换你过这一关。',
    hint:'朝左下移动，点一下「闪避」，再往左。键盘用方向键和空格。',second:'试试三枚星版',turn:'撞上影兽前'},
  {id:'workshop',name:'沙海果汁铺',kind:'采收经营',prompt:'先卖大单还是小单',question:'大单全卖了，下位喝什么？',
    story:'手上就两瓶，大单一口气收走。后面的客人也想来一瓶。你要多接一单，还是先赚这笔？',
    hint:'在交单台按 ↓ 选小单，点「确认」。接着再交一笔小单。',second:'试试三单版',turn:'第一单出手前'}
]
const records=[]
const cards=labels.map(label=>{
  const {id}=label,video=r(join(footage,id+'.mp4')),poster=r(join(footage,id+'.jpg'))
  const shot=shots.checks.find(s=>s.id===id)
  const get=kind=>{
    const file=id+'-'+kind+'.html',body=r(join(gameDir,file))
    const receipt=downloads.files.find(d=>d.file===file)
    assert.equal(sha(body),receipt.sha)
    const p=decodeReturn(body.toString('utf8'))
    assert(p.take&&!p.point&&!p.ticket&&!p.discarded)
    assert.equal(p.config.engine,id)
    return {body,config:p.config,span:p.take.runs.reduce((a,[,n])=>a+n,0)-p.take.at}
  }
  const first=get('shared'),reply=get('response')
  assert.equal(first.config.target,5);assert.equal(reply.config.target,3)
  assert.deepEqual({...first.config,target:3},reply.config)
  assert.equal(sha(video),shot.video);assert.equal(sha(poster),shot.poster);assert.equal(sha(first.body),shot.source)
  // The clip contains an initial frame at 0 and its endpoint.
  assert.equal(first.span+1,Number(shot.media.nb_read_frames))
  const entry=downloads.checks.find(x=>x.id===id)
  assert.equal(entry.fork,shot.posterTick)
  assert(entry.fork>0&&entry.fork<first.span)
  assert(entry.comparison.includes(entry.branch.detail))
  const fork=entry.fork
  records.push({id,fork,original:shot.source,reply:sha(reply.body),video:shot.video,frames:first.span})
  return {...label,fork,frames:first.span,span:first.span/60,poster:'data:image/jpeg;base64,'+poster.toString('base64'),
    video:'data:video/mp4;base64,'+video.toString('base64'),html:first.body.toString('base64'),reply:reply.body.toString('base64')}
})
const shell=r(new URL('./shell.html',import.meta.url),'utf8')
assert.equal(shell.split('__BUNDLE__').length,2)
const html=shell.replace('__BUNDLE__',()=>JSON.stringify(cards).replaceAll('<','\\u003c'))
mkdirSync(out,{recursive:true})
const file='造场-换一手.html'
w(join(out,file),html)
const receipt={file,sha:sha(html),bytes:Buffer.byteLength(html),records}
w(join(out,'club.json'),JSON.stringify(receipt,null,2)+'\n')
console.log(file,receipt.sha,receipt.bytes)
