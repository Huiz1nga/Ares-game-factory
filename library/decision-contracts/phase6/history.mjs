// 已有三个物证的内容按 LF 计摘要。既不写回，也不根据本轮运行结果推算历史值。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
export const sha=data=>createHash('sha256').update(data).digest('hex')
const hashes={
  'evidence.json':'13b51616ffd541b28f6d3daaf7a03b62ff0d20c6bc03c8892293cbf4f2637de2',
  'summary.json':'5ff21f79bc6b22496f6f2c584d537d03ea21e7e62145c34e9a98b50c2af2057f',
  'pairs.tsv':'5521588caf4b8a1ca7da39f43361723bdfcc084658522994845bdd3d0e089239'
}
function archive(name){
  const s=readFileSync(new URL('../'+name,import.meta.url),'utf8').replace(/\r\n/g,'\n')
  assert.equal(sha(s),hashes[name],name+' 历史证据发生变化')
  return s
}
const revisions=[
  ['survive.sweep','choice','先拿金光护盾还是青光提速？','先拿盾牌防护还是双箭头提速？'],
  ['survive.sweep','visible','金光加盾，青光让移动更快','看护盾层数或移动速度的变化'],
  ['survive.switch','cost','先拿青光就少了一层护盾','先拿双箭头就少了一层护盾']
]
export const keyOf=x=>x.engine+'.'+x.pattern
export const frames=cases=>cases.reduce((n,x)=>n+x.A.frames+x.B.frames,0)
export const sheet=cases=>['分支\t相同开局对照 A / B\tA 结果\tB 结果',...cases.map(x=>
  [keyOf(x),x.contrast,JSON.stringify(x.A.observed),JSON.stringify(x.B.observed)].join('\t'))].join('\n')
export const additional=['construct.sweep','construct.switch','construct.pulse','expedition.sweep','expedition.switch','expedition.pulse']
export function historyCheck(info,common){
  const before=JSON.parse(archive('evidence.json')),summary=JSON.parse(archive('summary.json'))
  const oldKeys=before.cases.map(keyOf)
  assert.equal(new Set(oldKeys).size,69)
  assert.equal(before.cases.length,69)
  assert.equal(summary.pairs,69)
  assert.equal(summary.frames,23598)
  assert.equal(summary.common.results.length,8)
  assert.deepEqual(common,summary.common,'历史八组重叠或纵向反例变化')
  assert.deepEqual(info.cases.map(keyOf),[...oldKeys,...additional])
  const first=info.cases.slice(0,oldKeys.length)
  assert.equal(frames(first),summary.frames)
  assert.equal(sheet(first)+'\n',archive('pairs.tsv'),'原逐行对照内容变化')
  const expected=structuredClone(before)
  for(const [key,field,from,to] of revisions){
    const contract=expected.cases[oldKeys.indexOf(key)].contract
    assert.equal(contract[field],from)
    contract[field]=to
  }
  // 没有删除文字字段。逐项比较新旧双方，连说明文字的再次变动也必须报错。
  assert.deepEqual({...info,cases:first},expected,'历史分支超出已核对的三处文字更新')
  return {hashes,revisions,pairs:summary.pairs,frames:summary.frames,totals:summary.totals,gaps:summary.gaps}
}
