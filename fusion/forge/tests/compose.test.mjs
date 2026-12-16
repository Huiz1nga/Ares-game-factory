import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compose} from '../index.mjs'

const fixture = JSON.parse(readFileSync(new URL('./cases.json',import.meta.url),'utf8'))
const rows = Object.freeze(fixture.rows.map(row=>Object.freeze(row)))
const [a,b,c] = rows
const run = (index,patch,options)=>compose(rows.map((row,i)=>i===index?{...row,...patch}:row),options)
const keys = ['engine','world','feel','pattern','difficulty','seed','target']
const defaults = {engine:'drive',world:'neon',feel:'flow',pattern:'switch',difficulty:'normal',seed:1,target:5}

function checkShape(plan) {
  assert.deepEqual(JSON.parse(JSON.stringify(plan)),plan,'普通 JSON 往返保持一致')
  assert.ok(plan.title.length && plan.summary.length)
  assert.equal(plan.contributions.length,3)
  for(const key of ['contributions','gaps','alternatives']) {
    assert.ok(Array.isArray(plan[key]) && plan[key].every(s=>typeof s==='string' && s.trim().length>0))
  }
}
function blocked(plan,reason) {
  checkShape(plan)
  assert.equal(plan.status,'blocked')
  assert.equal(plan.config,null)
  assert.ok(plan.gaps.length && plan.alternatives.length)
  if(reason) assert.match(plan.gaps.join(''),reason)
}

test('按行取值，保留三款来源与各自边界，平顺手感标明默认一致',()=>{
  const result=compose(rows)
  checkShape(result)
  assert.equal(result.status,'ready')
  assert.deepEqual(result.config,defaults)
  assert.match(result.summary,/左右转向.*交替折返.*目标 5 分.*简化版/)
  assert.match(result.contributions[0],/弯道驾驶.*交替折返/)
  assert.match(result.contributions[1],/夜色都市.*楼群/)
  assert.match(result.contributions[2],/平顺宽容.*与默认一致/)
  for(const [i,row] of rows.entries()) {
    assert.ok(result.contributions[i].includes(row.title))
    assert.ok(result.contributions[i].includes(row[['play','art','touch'][i]]))
    assert.ok(result.gaps.some(s=>s.includes(row.title) && s.includes(row.limit)))
    assert.ok(!result.title.includes(row.title))
  }
  assert.ok(!result.summary.includes(b.play))
  assert.deepEqual(result.alternatives,[])
})

test('手动换一行时，只有该行负责的字段变化；其他行 engine 允许为空',()=>{
  const result=run(0,{engine:'jump',pattern:'pulse',world:'dusk',feel:'snap'})
  assert.deepEqual(result.config,{...defaults,engine:'jump',pattern:'pulse'})
  assert.match(result.summary,/左右移动.*向上起跳.*平台间距/)
  assert.deepEqual(run(1,{world:'ink',engine:'fly',feel:'weight',pattern:'sweep'}).config,{...defaults,world:'ink'})
  assert.deepEqual(run(2,{feel:'weight',engine:null,world:'dusk',pattern:null}).config,{...defaults,feel:'weight'})
  assert.match(run(2,{feel:'weight'}).contributions[2],/惯性厚重/)
  assert.match(run(2,{feel:'snap'}).contributions[2],/灵敏快响应/)
  assert.deepEqual(compose([a,{...b,pattern:null,feel:null},{...c,engine:null,world:null}]).config,defaults)
})

test('标题、编号、说明、原作链接、选项里的越权字段均不驱动场景',()=>{
  const different=rows.map((r,i)=>({...r,id:i+10,title:'相同标题',source:'未打开',play:'飞行',art:'雪岭',touch:'惯性',limit:''}))
  const spoof={world:'ink',feel:'snap',engine:'jump',pattern:'pulse',title:'未确认',config:{target:3},random:99}
  const result=compose(different,spoof)
  assert.deepEqual(result.config,defaults)
  assert.equal(result.title,compose(rows).title)
  assert.equal(result.summary,compose(rows).summary)
  assert.deepEqual(Object.keys(result.config).sort(),[...keys].sort())
  assert.deepEqual(compose(rows,Object.create({target:7,seed:9999})).config,defaults)
})

test('首行无玩法时阻断，只有作者自己提交新次序才会生效',()=>{
  const input=Object.freeze([b,a,c])
  const result=compose(input)
  blocked(result,/第 1 行.*雨夜长街.*尚无可执行玩法/)
  assert.ok(result.alternatives.some(s=>s.includes('2、1、3') && s.includes('盘山邮差')))
  assert.deepEqual(input,[b,a,c])
  assert.deepEqual(compose([input[1],input[0],input[2]]).config,defaults)
  const none=compose([b,{...a,engine:null},{...c,engine:null}])
  blocked(none,/玩法/)
  assert.ok(!none.alternatives.some(s=>s.includes('重排')))
  const fly=compose([c,b,a])
  assert.deepEqual(fly.config,{...defaults,engine:'fly',feel:'weight',pattern:'sweep'})
  assert.match(fly.summary,/上下左右.*穿过.*滑翔加速/)
})

test('建议会复核调序后的所有角色，不能拿无画面的旧首行补第二行',()=>{
  const impossible=compose([{...b,world:null,feel:null},a,{...c,engine:null}])
  blocked(impossible)
  assert.ok(!impossible.alternatives.some(s=>s.includes('重排')))
  const cycle=compose([{...b,world:null},a,{...c,engine:null}])
  assert.ok(cycle.alternatives.some(s=>s.includes('2、3、1')))
  blocked(cycle)
})

test('同一编号在任意两行都阻断，缺行、多行、空档案、编号失效均无部分配置',()=>{
  for(const [i,j] of [[0,1],[0,2],[1,2]]) {
    const result=run(i,{id:' '+rows[j].id+' '})
    blocked(result,/重复/)
    assert.ok(!result.alternatives.some(s=>s.includes('重排')))
  }
  for(const input of [null,{},[],[a,b],new Array(3),[null,b,c],[a,b,c,a],[a,b,{...c,id:''}]]) blocked(compose(input))
})

test('不认可缺失、拼错、原型链或旧运行时的分类名',()=>{
  const invalid=[[0,'engine','route'],[0,'engine','constructor'],[0,'pattern','__proto__'],
    [1,'world','toString'],[1,'world',null],[2,'feel','calm'],[2,'feel',undefined]]
  for(const [index,key,value] of invalid) blocked(run(index,{[key]:value}))
  const prototypeRow=Object.create(a,{id:{value:'a',enumerable:true}})
  blocked(compose([prototypeRow,b,c]))
})

test('选项只接受三个明示字段和经验证的范围，不做字符串转换或截断',()=>{
  assert.deepEqual(compose(rows,{difficulty:'hard',seed:9999,target:7}).config,
    {...defaults,difficulty:'hard',seed:9999,target:7})
  for(const seed of [null,'1',0,10000,-6,1.5,NaN,Infinity,true]) blocked(compose(rows,{seed}),/种子/)
  for(const target of [null,'3',-5,4,6,2.9,NaN]) blocked(compose(rows,{target}),/目标/)
  for(const difficulty of [null,'normal ',1,'expert','constructor']) blocked(compose(rows,{difficulty}),/难度/)
  for(const invalid of [null,[],true,0,'normal']) blocked(compose(rows,invalid),/选项/)
})

test('不执行档案中的方法或访问器，不在配置里带外部文案',()=>{
  const trap=()=>{throw Error('不应执行')}
  const malicious={...a,title:'<img src=x>',get source(){return trap()},get play(){return trap()},
    limit:['仅用转向',null,'没有联机']}
  const result=compose([malicious,b,c],{get random(){return trap()}})
  assert.deepEqual(result.config,defaults)
  assert.doesNotMatch(JSON.stringify(result),/<img/)
  assert.match(result.gaps[0],/仅用转向.*没有联机/)
  const list=['有效特征']
  Object.defineProperty(list,'1',{get:trap,enumerable:true})
  list.map=trap
  assert.match(run(1,{art:list}).contributions[1],/有效特征/)
  blocked(run(0,{engine:{toString:trap}}))
})

test('重复调用可复现，调用方编辑返回值不会污染原档或下一版',()=>{
  const snapshot=compose(rows)
  const result=compose(rows)
  result.config.target=3
  result.contributions[0]='改动'
  result.gaps.push('改动')
  result.alternatives.push('改动')
  assert.deepEqual(compose(rows),snapshot)
  assert.equal(compose(rows,{target:3}).title,snapshot.title)
  assert.deepEqual(rows,fixture.rows)
})

test('四个档案字段全排列，覆盖三档难度、三种目标、首尾和中间种子',async()=>{
  const {matrix}=await import('./matrix.mjs')
  assert.deepEqual(matrix(compose),{seeds:[1,417,9999],configurations:2916,roleCombinations:108,distinctTitles:12})
})

test('逐一核对 512 种角色可用性，只建议可完整使用的排列，绝不隐式重排',()=>{
  const permutations=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]
  for(let mask=0;mask<512;mask++) {
    const can=(row,role)=>Boolean(mask & (1<<(row*3+role)))
    const matrixRows=rows.map((row,i)=>({
      ...row,engine:can(i,0)?'drive':null,world:can(i,1)?'ink':null,feel:can(i,2)?'snap':null
    }))
    const valid=permutations.filter(order=>order.every(can))
    const result=compose(matrixRows)
    const suggested=result.alternatives.filter(s=>s.includes('重排'))
    if(valid.includes(permutations[0])) {
      assert.equal(result.status,'ready')
      assert.equal(suggested.length,0)
    } else {
      assert.equal(result.status,'blocked')
      assert.equal(result.config,null)
      assert.equal(suggested.length,valid.length?1:0)
      if (suggested.length) {
        const recommended=valid.find(order=>suggested[0].includes(order.map(i=>i+1).join('、')))
        assert.ok(recommended)
        assert.equal(compose(recommended.map(i=>matrixRows[i])).status,'ready')
      }
    }
  }
})
