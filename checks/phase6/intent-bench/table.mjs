import {read,loc,cards,sha} from './common.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const data=JSON.parse(read('observations.json'))
const notes=JSON.parse(read('diagnosis.json'))
assert.equal(sha(JSON.stringify(data)),notes.capture)
const output=['# 原句、判据和实测证据','[回到结论](RESULT.md) · [离线评测页](offline.html)','以下是按锁定判据所作的产品判断，无参与者打分。点击每条的首轮或应用后查看原页面。']
for(const [i,c] of cards.entries()){
  const r=data.items[i],d=notes.items[i]
  assert.equal(r.id,c.id);assert.equal(d.id,c.id)
  output.push('## '+c.id+'　'+c.category+' · '+c.type,'> '+c.idea,'**必要动作**　'+c.need,'**边界**　'+c.limit,
    '[首轮]('+r.promptShot+')　'+r.suggestion.split('\n')[0]+(r.offered?'　[应用后]('+r.appliedShot+')　'+r.action+'（`'+r.actual.keys[0]+'`）':''),
    '**'+d.issue+'**　'+d.note)
}
writeFileSync(loc('cases.md'),output.join('\n\n')+'\n')
