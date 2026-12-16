import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {games} from '../../../library/explore.mjs'
import {facets} from '../../../library/facets.mjs'
import {chooseGame} from '../../choice.mjs'
import {compile} from '../compiler.mjs'
import {dispatch} from '../api.mjs'

export const digest=s=>createHash('sha256').update(s).digest('hex')
const playable=v=>v?.status==='ready' && v.engine==='deck' && v.playable===true
const note=(o,key)=>{o[key]=(o[key]??0)+1}
const typed=(plan,kind)=>kind==='deck'?(plan?.status??'missing'):kind
const base=compile({text:'组牌',picks:[]})
const filterIds=new Set(facets(games,{momentsOnly:true}).list.map(g=>g.id))

// 不复制词典，不以 tag 或 ready 推断可用性。按实际来源字段、参数和空原话能否成局分类。
export function probe(g,m) {
  const pick={gameId:g.id,momentId:m.id,priority:'must'}
  const single={text:'',picks:[pick]}
  const positive={text:'组牌',picks:[pick]}
  const alone=compile(single)
  const routed=chooseGame(single)
  const asMust=compile(positive)
  const asPrefer=compile({text:positive.text,picks:[{...pick,priority:'prefer'}]})
  const excluded=compile({text:positive.text,picks:[{...pick,priority:'exclude'}]})
  const core=playable(alone)&&routed.kind==='deck'&&playable(routed.plan)
  assert.equal(playable(asMust),playable(asPrefer),m.id)
  const info={gameId:g.id,title:g.title,momentId:m.id,label:m.label,kind:m.kind,tag:m.tag,
    sourceTag:!!m.sourceTag,visibleWhenFiltered:filterIds.has(g.id),
    alone:alone.status,selection:typed(routed.plan,routed.kind),
    withDeck:{must:asMust.status,prefer:asPrefer.status,exclude:excluded.status}}
  if(!playable(asMust)) {
    assert.equal(core,false,m.id)
    return {...info,class:'blocked',reason:asMust.gaps[0]??asMust.conflicts[0]??asMust.questions[0]}
  }
  const source=asMust.sources[0]
  assert.equal(source.momentId,m.id)
  assert.deepEqual(asMust.params,asPrefer.params)
  const {field,value}=source
  const parameter=Object.hasOwn(asMust.params,field)
  const role=core?'trigger':parameter?'parameter':'fixed'
  if(core) {
    assert.equal(field,'deck')
    assert.ok(playable(chooseGame({text:'',picks:[{...pick,priority:'prefer'}]}).plan))
  } else {
    assert.equal(alone.playable,false)
    if(!parameter)assert.equal(field,'route')
  }
  if(parameter) {
    assert.equal(asMust.params[field],value)
    assert.equal(asMust.locks[field],value)
    assert.equal(Object.hasOwn(asPrefer.locks,field),false)
    assert.ok(excluded.excluded[field].includes(value))
    assert.notEqual(excluded.params[field],value)
  } else {
    assert.equal(excluded.status,'needs_input')
    assert.deepEqual(asMust.params,base.params)
  }
  return {...info,class:role,field,value,changesDefault:parameter&&base.params[field]!==value}
}

export async function scan(onRow) {
  const rows=[],fingerprint=[],classes={},unique={},effect={},negativeTags={},blockedExamples={}
  const seenGames=new Set(),ids=new Set(),hiddenTriggers=new Set()
  let total=0,nonResearchBlocked=0,misroute=0
  for(const game of games) {
    assert.ok(!seenGames.has(game.id),'重复作品编号 '+game.id)
    seenGames.add(game.id)
    for(const m of game.moments) {
      const key=JSON.stringify([game.id,m.id])
      assert.ok(!ids.has(key),'重复时刻 '+key)
      ids.add(key)
      const row=probe(game,m)
      onRow?.(row)
      total++
      fingerprint.push([game.id,game.title,game.ready,m.id,m.label,m.kind,m.tag,!!m.sourceTag])
      const role=row.class
      note(classes,role)
      ;(unique[role]??=new Set()).add(game.id)
      if(role==='blocked') {
        note(negativeTags,row.tag)
        if(row.tag!=='unsupported')nonResearchBlocked++
        if(row.selection==='unsupported')misroute++
        const examples=blockedExamples[row.tag]??=[]
        if(examples.length<2&&!examples.some(e=>e.label===row.label))examples.push({gameId:row.gameId,momentId:row.momentId,label:row.label})
        continue
      }
      if(role==='trigger') {
        if(!row.visibleWhenFiltered)hiddenTriggers.add(game.id)
        const brief=await dispatch({op:'create',packet:{text:'',picks:[{gameId:game.id,momentId:m.id,priority:'must'}]}})
        assert.equal(brief.version.proof.win.state.status,'won')
        assert.equal(brief.version.proof.losses.length,2)
      }
      note(effect,row.field+'='+row.value)
      rows.push(row)
    }
  }
  const summary={games:games.length,moments:total,classes,
    distinctGames:Object.fromEntries(Object.entries(unique).map(([key,set])=>[key,set.size])),
    recognized:rows.length,recognizedGames:new Set(rows.map(r=>r.gameId)).size,
    hiddenTriggerGames: hiddenTriggers.size,
    triggerTags:Object.fromEntries([...new Set(rows.filter(r=>r.class==='trigger').map(r=>r.label))].map(k=>[k,rows.filter(r=>r.label===k&&r.class==='trigger').length])),
    parametersChangingDefault:rows.filter(r=>r.changesDefault).length,effect,
    blockedByTag:negativeTags,blockedDespiteNonUnsupportedTag:nonResearchBlocked,
    rejectedDespiteDeckRouting:misroute}
  return {synthetic:true,catalogueSHA256:digest(JSON.stringify(fingerprint)),defaults:base.params,summary,
    blockedExamples,recognized:rows}
}
