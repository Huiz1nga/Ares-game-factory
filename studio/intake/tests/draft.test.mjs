import test from 'node:test'
import assert from 'node:assert/strict'
import {DRAFT_KEY, snapshot, readDraft, saveDraft, eraseDraft} from '../draft.mjs'
import {KEY,empty,payload,MAX_TEXT} from '../guide.mjs'

const pick={gameId:'E2',momentId:'E2-mint',priority:'must'}
const content={idea:'  走方格，收集三颗晶石。\n',notes:'允许重试。',picks:[pick]}
const draft=snapshot(content,2,'最初的想法')
const studio='zaochang.studio.v1.draft'
function fake(){
  const store=new Map([[KEY,'pending'],[studio,'older']])
  const get=()=>({
    getItem:k=>store.get(k)??null,
    setItem:(k,v)=>store.set(k,v),
    removeItem:k=>store.delete(k)
  })
  return {store,get}
}
test('只写入引导专用键，重读后原话、补充、初稿、步骤和参考不变',()=>{
  const {store,get}=fake()
  assert.equal(readDraft(get).kind,'empty')
  for(const step of [0,1,2]){
    const data={...draft,step}
    assert.equal(saveDraft({...data,query:'未选游戏',picks:[{...pick,extra:'未选'}]},get),'saved')
    assert.deepEqual(readDraft(get),{kind:'saved',data})
    assert.deepEqual(payload(readDraft(get).data),payload(content))
    assert.equal(store.size,3)
    assert.equal(store.get(KEY),'pending')
    assert.equal(store.get(studio),'older')
  }
  assert.equal(eraseDraft(get),true)
  assert.deepEqual([...store],[[KEY,'pending'],[studio,'older']])
  assert.equal(readDraft(get).kind,'empty')
})
test('仅参考、仅补充、可还原的初稿和超长未完成原话均可保存，真正空白不留稿',()=>{
  const {store,get}=fake()
  for(const data of [
    snapshot({...empty(),picks:[pick]},1,null),
    snapshot({...empty(),notes:'先试走方格。'},1,null),
    snapshot(empty(),0,'原话'),
    snapshot({...empty(),idea:'长'.repeat(MAX_TEXT+12)},0,null)
  ]){
    assert.equal(saveDraft(data,get),'saved')
    assert.deepEqual(readDraft(get).data,data)
  }
  assert.equal(saveDraft(snapshot(empty(),0,null),get),'empty')
  assert.equal(store.has(DRAFT_KEY),false)
})
test('损坏字段、失效或重复参考不静默载入，旧值留给作者确认',()=>{
  const {store,get}=fake()
  const wrong=[
    '{','null',JSON.stringify({...draft,step:4}),JSON.stringify({...draft,initial:[]}),
    ...[[pick,pick],[null],[{...pick,priority:'x'}],[{...pick,gameId:'missing'}]].map(picks=>JSON.stringify({...draft,picks}))
  ]
  for(const raw of wrong){
    store.set(DRAFT_KEY,raw)
    assert.equal(readDraft(get).kind,'invalid')
    assert.equal(store.get(DRAFT_KEY),raw)
  }
})
test('禁用存储、额度已满、禁止删除时返回实际状态，不移除其他键',()=>{
  const denied=()=>{throw Error('blocked')}
  assert.equal(readDraft(denied).kind,'unavailable')
  assert.equal(saveDraft(draft,denied),'unavailable')
  assert.equal(eraseDraft(denied),false)
  const {get,store}=fake()
  saveDraft(draft,get)
  assert.equal(saveDraft({...draft,idea:'新内容'},()=>({...get(),setItem:denied})),'unavailable')
  assert.deepEqual(readDraft(get).data,draft)
  assert.equal(eraseDraft(()=>({...get(),removeItem:denied})),true)
  assert.equal(readDraft(get).kind,'empty')
  assert.equal(store.get(KEY),'pending')
})
