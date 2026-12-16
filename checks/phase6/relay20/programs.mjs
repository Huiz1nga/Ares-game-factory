import {readFileSync as get,writeFileSync as write,mkdirSync,copyFileSync,constants,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join,resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {cases} from './examples.mjs'
import {inspect} from './goals.mjs'
const stem='studio/highlights/decide',dest=resolve(stem,'media'),shot=resolve(process.argv[2]&&!process.argv[2].startsWith('--')?process.argv[2]:'.local/p20/footage')
const hash=b=>createHash('sha256').update(b).digest('hex')
const manifest=JSON.parse(get(join(shot,'manifest.json')))
assert.equal(manifest.clips.length,12)
if(process.argv.includes('--write'))mkdirSync(dest,{recursive:true})
const meta=[
 ['clip-107','水墨赛车','右弯快到出口。先把车摆正，还是趁直道冲一脚？','#ffba83'],
 ['clip-108','穿环飞行','第一环已过。第二环比机头低，错过它就少一次机会。','#91d9ff'],
 ['clip-109','冰原跳跃','星星还在左边。拿回这一颗，再去下一块冰台。','#b6f19e'],
 ['clip-105','搭档冒险','同样跑两步、跳两次。一个跳得高，一个体力足。','#ffd28b'],
 ['clip-104','车票推理','目标是金谷。看海线的箭头，找到寄件的那一站。','#ffb691'],
 ['clip-106','回能出牌','再攒三点就能点灯。两张手牌的花费和回报都不一样。','#a9e4dc'],
 ['clip-101','分支送信','暖好一位伙伴，再让小砚引航。看船最后能不能开进港。','#ffcb96'],
 ['clip-102','守住家门','只剩一颗心，两格都能放灯。影兽离家门还有一步。','#acf4ac'],
 ['clip-103','星图摄影','三号漏了，刚才的快门白按了。挪一挪，补上那颗星。','#d3bcff'],
 ['traverse','雪峰滑行','进了灯圈，还得停稳。脚下是雪，松手以后会继续滑。','#a9ddff'],
 ['workshop','订单经营','一瓶卖五币，两瓶卖十二币。下一单马上就到。','#ffd28b'],
 ['survive','俯视追光','上方提速，下方有盾。拐过弯，影兽就追来了。','#91eddb']
]
const programs=[]
for(const [id,kind,setup,tint]of meta){
  const r=cases.find(x=>x.id===id),m=manifest.clips.find(v=>v.id===id)
  assert.equal(m.point,r.point.end)
  const copy=(name,digest)=>{
    const from=join(shot,name),to=join(dest,name)
    assert.equal(hash(get(from)),digest)
    if(process.argv.includes('--write')&&!existsSync(to))copyFileSync(from,to,constants.COPYFILE_EXCL)
    assert.equal(hash(get(to)),digest)
    return './media/'+name
  }
  const feature=!!r.season
  if(!feature)copy(id+'.mp4',m.movie)
  const tile=copy(id+'-tile.jpg',m.small),poster=copy(id+'-cut.jpg',m.poster)
  assert.equal(hash(get(resolve(stem,m.entry))),m.movie)
  const {list}=await inspect(r)
  const {title:task,ticket}=list[0]
  programs.push({id,ticket,task,title:r.copy.title,kind,editor:m.editor,setup,tint,labels:r.copy.choices.map(a=>a.label),question:r.copy.question,
    feature,tile,poster,movie:m.entry,time:m.time,frames:m.frames})
}
function save(name,data){
  const p=join(stem,name)
  if(process.argv.includes('--write'))write(p,data)
  else assert.equal(get(p,'utf8').replaceAll('\r\n','\n')===data,true,name)
}
save('programs.mjs','// Cut stills are rendered from the same real button prefix as the playable file.\nexport const programs='+JSON.stringify(programs,null,2)+'\n')
save('media/manifest.json',JSON.stringify(manifest,null,2)+'\n')
console.log('linked',programs.length,'decision scenes')
