import {test} from 'node:test'
import assert from 'node:assert/strict'
import {capabilities,variants,getCoverage,resolveTags} from '../index.mjs'
import {choices,withChoice,fromURL,selected,referenceIndex} from '../browse.mjs'

test('每个组合均可通过链接还原，切换维度时保留其他选择',()=>{
  const url=new URL('http://127.0.0.1:47361/library/capabilities/')
  for(const row of variants){
    url.searchParams.set('variant',row.id)
    for(const tag of row.tags){
      url.searchParams.set('tag',tag)
      assert.deepEqual(fromURL(url),{row,tag})
    }
    const active=choices.map(([,tags])=>tags.filter(t=>selected(row,t)))
    assert.ok(active.every(a=>a.length===1))
    for(const c of capabilities){
      const next=withChoice(row,c.tag)
      assert.ok(selected(next,c.tag))
      for(const [i,[name]] of choices.entries()){
        if(name!==c.category)assert.ok(selected(next,active[i][0]))
      }
      assert.deepEqual(resolveTags(next.tags).plan,next.plan)
    }
  }
  for(const q of ['tag=unsupported','engine=not-found','variant=unknown','engine=grid&tag=route',
    'tag=chain&tag=strict','tag=grid&variant='+variants[0].id]){
    assert.equal(fromURL(url.origin+'/?'+q).invalid,true)
  }
  assert.throws(()=>withChoice(variants[0],'开放世界'),TypeError)
  assert.deepEqual(fromURL(url.origin+'/?tag=chain&engine=garden').row.plan,
    resolveTags(['chain','garden']).plan)
})

test('参考标签只提取文字和来源计数，同名不启用生产功能，分类保持独立',()=>{
  const item={tag:'unsupported',sourceTag:true,kind:'play',label:'开放世界'}
  const entries=referenceIndex(Array.from({length:7},(_,i)=>({
    title:'资料'+i,
    cover:'不可复制的封面',
    moments:[item,item,{...item,kind:'art'},{...item,label:'连胜保护',tag:'chain'},
      {tag:'chain',kind:'rule',label:'连胜保护'}]
  })))
  assert.equal(entries.length,3)
  for(const row of entries){
    assert.equal(row.count,7)
    assert.equal(row.titles.length,6)
    assert.equal(getCoverage(row),null)
    assert.equal(resolveTags(['garden',row]).plan,null)
    assert.equal(JSON.stringify(row).includes('不可复制的封面'),false)
  }
})
