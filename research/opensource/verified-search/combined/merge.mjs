// 只认本批的两份公开数据。没有匹配到的扩展仍按父查询接口的 external 处理。
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createSearch} from '../index.mjs'
import {createIndex} from '../api.mjs'
import base from '../catalog.json' with {type:'json'}

const notes=[
  ['age','经营保鲜',['经营','保鲜','资源管理'],['采收与生产'],'跨越 1 回合后回到起点，检查日龄不会为负，也不会重复扣一次保鲜期。'],
  ['queue','调度运输',['排队','派单','资源管理'],['库存与交付'],'一位顾客与零张空桌，再开放一张。第一次保留队首，第二次只离队一人。'],
  ['pickup','俯视生存',['拾取','俯视生存'],['成长与波次'],'一次掠过，两次触碰，分别检查未接触不计分、同一物只结算一次。'],
  ['stick','通用操控',['触控','多指','移动','摇杆','俯视生存'],['输入与触控'],'只让第一指移动，第二指按动作再松开。先测轻晃，再测正常移动，检查串键。'],
  ['follow','第三人称移动',['第三人称','相机','跟随','方向切换'],['镜头与遮挡'],'向左走后反向，并在冷却期手动转镜头，核对跟随不会立刻抢回视角。'],
  ['sight','第三人称移动',['第三人称','相机','遮挡'],['镜头与遮挡'],'把遮挡分别放在正前与两侧，检查探查次数上限和无可用视角时的回退。'],
  ['walk','通用操控',['移动','步行','跑步','转向','手感'],['移动与惯性'],'同样起步、反向、松手，只变一次加速条件，比较三段的位移。'],
  ['arm','第三人称移动',['相机','碰撞','遮挡','跟随'],['镜头与遮挡'],'同一低梁分别测试靠近、离开与碰撞层关闭，核对缩回和恢复。'],
  ['vendor','采收经营',['经营','库存','订单','商店','撤销'],['库存与交付'],'库存为零、货架有货但背包已满、最后一件可入库，各试一次并核对三本账。'],
  ['unlock','采收经营',['采收','经营','订单','新手引导','种植'],['采收与生产'],'依次完成四个有效动作，再试提前接单，确认下一步工具没有被锁死。'],
  ['crop','采收经营',['农场','经营','作物','成长时间','定价'],['采收与生产','定价与回本'],'固定一段营业时间，比较周转次数与总收入。别忽略解锁成本。']
]
const key=(r,f,k)=>[r.repo,r.commit,f.path,k].join('\n')
export const sha=s=>createHash('sha256').update(s.replaceAll('\r\n','\n')).digest('hex')
export function combine(recordsText,verifiedText){
  const patch=JSON.parse(recordsText),ledger=JSON.parse(verifiedText)
  const original=createSearch().summary,staged=createSearch(patch)
  const extra=staged.search({status:'external',limit:500}).items.flatMap(r=>r.entries)
  assert.equal(ledger.length,19)
  assert.equal(patch.records.length,8)
  assert.equal(extra.length,notes.length)
  const book=new Map(ledger.map(x=>[key(x,x,x.kind),x]))
  assert.equal(book.size,ledger.length,'核验表键重复')
  const names=new Set(base.entries.map(e=>e.repo.toLowerCase()))
  const used=[]
  function consume(r,f,kind){
    const k=key(r,f,kind),proof=book.get(k)
    assert.ok(proof,'缺核验记录 '+f.path)
    assert.match(proof.sha256,/^[a-f0-9]{64}$/)
    assert.ok(Number.isSafeInteger(proof.length)&&proof.length>0)
    assert.match(f.blob,/^[a-f0-9]{40}$/)
    book.delete(k);used.push(kind)
    return proof
  }
  const entries=[]
  for(const row of patch.records){
    const lower=row.repo.toLowerCase()
    assert.ok(!names.has(lower),'与基本库或已有扩展同仓');names.add(lower)
    assert.equal(row.license,'MIT')
    const rights=consume(row,row.licenseProof,'license')
    for(const item of row.lessons){
      const e=extra.find(x=>x.source===item.url)
      assert.ok(e&&e.repo===row.repo&&e.licenseUrl===row.licenseProof.url&&e.commit===row.commit)
      const ref=consume(row,item,'source')
      const [id,topic,localTags,tags,trial]=notes[entries.length]
      assert.ok(localTags.every(t=>row.tags.includes(t)))
      // 每个文件单独标记输入类型，避免拾取逻辑从同仓摇杆继承触摸能力。
      const tracks=id==='stick'?['move']:['vendor','unlock'].includes(id)?['order']:[]
      const devices=id==='stick'?['touch','pointer']:['walk','follow','sight','arm'].includes(id)?['unknown']:['logic']
      entries.push({...e,id:'play-controls/'+id,status:'fixed',licenseStatus:'proof',
        role:'用途未标明',topic,tags:[...new Set(['本批核验',...tags,...localTags])],tracks,devices,
        parameter:trial,check:trial,scope:'已有固定提交的 MIT 许可核验。只据此研究所列片段，未核实依赖、引擎和素材授权。',
        digest:ref.sha256,licenseDigest:rights.sha256,blob:item.blob,licenseBlob:row.licenseProof.blob,
        bytes:ref.length,licenseBytes:rights.length})
    }
  }
  assert.equal(book.size,0)
  // 清单不含原文或 Git blob。把同一受核验快照的两个输入一起锁定，防止变更后沿用结论。
  const hashes={records:sha(recordsText),verified:sha(verifiedText)}
  assert.equal(hashes.records,'c89b1288719dd5804db018ce2b987fb5af76275ebe440601cad5218435bf829e')
  assert.equal(hashes.verified,'9675cb01d6bd380186f51783a0979b8e21771908b9926671e8f68a27c31129c7')
  const catalog={version:1,entries:[...base.entries,...entries]}
  const result=createIndex(catalog)
  function count(db){
    const n=k=>db.search({...k,limit:0}).summary
    return {...db.summary,fixedEntries:n({status:'fixed'}).entries,leadEntries:n({status:'lead'}).entries,
      externalEntries:n({status:'external'}).entries,licenseProofRepos:n({licenseStatus:'proof'}).repos,
      devices:Object.fromEntries(['touch','pointer','keyboard','gamepad','logic','unknown'].map(d=>[d,n({device:d}).repos]))}
  }
  assert.equal(original.repos,449)
  const report={before:count(createSearch()),declaration:count(staged),after:count(result),
    newRepos:entries.length?new Set(entries.map(e=>e.repo)).size:0,
    matched:{files:used.length,source:used.filter(k=>k==='source').length,license:used.filter(k=>k==='license').length},hashes}
  return {catalog,report}
}
