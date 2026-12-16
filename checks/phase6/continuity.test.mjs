import test from 'node:test'
import assert from 'node:assert/strict'
import {identify} from '../../studio/forge/language.mjs'
import {filterChoices,unassigned} from '../../studio/forge/picker.mjs'
import {lookup,remixChoices} from '../../studio/highlights/model.mjs'
import {returningClip} from '../../studio/forge/resume.mjs'
import {search} from '../../library/explore.mjs'
test('名称从百科到三选和口述始终对应同一条目，原分工筛选仍有效',()=>{
 for(const [id,...terms] of [
   ['steam-588650','死亡细胞','重生細胞','Dead Cells'],['console-god-of-war-2','戰神二','战神 II'],
   ['steam-1627720','匹諾曹的謊言'],['steam-2187220','逆转裁判456'],
   ['steam-1145350','Hades II','哈迪斯二'],['steam-1384160','罪惡裝備：奮戰'],
   ['steam-1942280','土豆兄弟'],['steam-2627260','忍者龙剑传4']
 ])for(const s of terms){
    assert.equal(search(s)[0].id,id,s)
    assert.equal(unassigned(s)[0].id,id,s)
    for(let slot=0;slot<3;slot++)assert.equal(filterChoices(slot,'',s).matches[0].row.id,id,s)
    for(const term of [s,'《'+s+'》']){
     const r=identify('我想用'+term+'的手感')
     assert.deepEqual(r.mentions,[{id,slot:2}],s)
     assert.deepEqual(r.unknown,[],s)
    }
 }
 assert.ok(!unassigned('重生细胞',{exclude:['steam-588650']}).length)
 assert.equal(filterChoices(0,'drive','死亡细胞').matches.length,0)
})
test('没有对应版本的口述保留缺项，不能退回系列原作或将时长当版本',()=>{
 for(const s of ['死亡细胞3','重生細胞Ⅱ','Hades IV','哈迪斯三','死亡细胞重制版']){
   const r=identify(s+'的玩法，画面参考《英雄联盟》')
   assert.deepEqual(r.mentions,[{id:'H5',slot:1}],s)
   assert.equal(r.unknown.length,1,s)
 }
 assert.deepEqual(identify('死亡细胞3秒一局').mentions.map(v=>v.id),['steam-588650'])
})
test('同片同一当前草稿才可接回，明确打开不同配方、缺失和越界历史不误恢复',()=>{
 const p=lookup.get('clip-76')
 const edit=remixChoices(p.recipe,'world')[0].recipe
 const original={...p.recipe,clip:p.id},draft={...edit,clip:p.id}
 const entries=[original,draft],open=(cursor,incoming=p.recipe,items=entries)=>returningClip({entries:items,cursor},p,incoming)
 assert.equal(open(1),true)
 assert.equal(open(0),true,'retain redo without appending a fresh original')
 assert.equal(open(1,edit),false)
 assert.equal(open(0,p.recipe,[original]),false)
 assert.equal(open(2),false)
 assert.equal(open(0,p.recipe,[{...draft,clip:'clip-77'}]),false)
 assert.equal(open(0,p.recipe,[{...draft,ids:['a','b','c']}]),false)
 assert.equal(open(0,p.recipe,Array(26).fill(draft)),false)
})
