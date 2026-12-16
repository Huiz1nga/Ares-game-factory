// 离线资料核验。只读取现有库与定位清单，绝不写回评级、配方或题目。
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {records} from '../live-catalog.mjs'
import {byId} from '../../fusion/weave/catalog.mjs'
import {games,response,tempos,worldName} from '../../fusion/weave/components.mjs'
import {finishes} from '../../fusion/weave/appearance.mjs'
import {read,census,scan,sha} from './scan.mjs'
import {plan} from './images.mjs'
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'))
const packet=load('candidates.json')
export const rows=packet.rows
const catalog=new Map(records.map(r=>[r.id,r]))
const digest=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s)
const valid=x=>Number.isFinite(x)&&x>=0&&x<=1
const unique=list=>new Set(list).size===list.length
const count=(list,key)=>list.reduce((out,x)=>{const k=key(x);out[k]=(out[k]||0)+1;return out},{})
const original=load('frames.json')

// 这里只核对本批三张内框的实际范围。正式 asLighting 仍只接受合格的 Steam 画面。
export function measuredInset(frames){
  if(!Array.isArray(frames)||frames.length<3||!unique(frames.map(v=>v.digest))||
     !unique(frames.map(v=>v.ordinal))||!unique(frames.map(v=>v.url)))return null
  for(const f of frames){
    if(!digest(f.digest)||f.skipped||f.size?.join()!=='306,141'||f.box?.join()!=='49,22,116,60'||
      ![f.chroma,f.light,f.contrast].every(valid)||!Number.isFinite(f.temperature)||
      f.light<=.61||f.light>.942||Math.abs(f.temperature)>.10||f.contrast<.045||
      !Array.isArray(f.colors)||f.colors.length!==3||new Set(f.colors).size<2||
      f.colors.some(c=>!/^#[0-9a-f]{6}$/.test(c)))return null
  }
  const med=[...frames].sort((a,b)=>a.light-b.light)[Math.floor(frames.length/2)]
  return {code:'alpine.spectrum',representative:med.ordinal,
    grade:[...med.colors,...['light','chroma','contrast','temperature'].map(k=>Math.round(med[k]*100))]}
}
export function verifyText(row){
  const e=row.evidence,r=catalog.get(row.id)
  const data=read(r,e.lang)
  assert.ok(data&&e.source===data.source&&e.digest===data.digest,'作品、来源或快照失配 '+row.id)
  const {at,size,field,spanSha256}=e.locator
  assert.equal(field,'summary+LF+description')
  assert.ok(Number.isInteger(at)&&Number.isInteger(size)&&at>=0&&size>0&&at+size<=data.value.length)
  assert.equal(sha(data.value.slice(at,at+size)),spanSha256,'片段指纹失配 '+row.id)
  if(e.rule||row.trial)assert.ok(e.rule&&scan(data.value).some(m=>
    m.rule===e.rule&&m.at>=at&&m.at+m.size<=at+size),'未复现送审线索 '+row.id)
}
export function verify(){
  assert.equal(packet.reviewOnly,true)
  assert.ok(unique(rows.map(row=>row.id+'#'+row.role)))
  const planned=plan(),changes=[]
  for(const row of rows){
    const {id,title,url,role,trial:t,evidence:e}=row,r=catalog.get(id)
    assert.ok(r&&title===r.title&&url===r.url&&['B','C'].includes(role),id)
    assert.ok(row.limit&&row.observation&&new URL(e.source).protocol==='https:')
    for(const more of row.supplement||[]){
      const u=new URL(more.source)
      assert.ok(u.origin==='https://store.steampowered.com'&&u.pathname==='/news/posts/'&&
        u.searchParams.get('appids')===String(r.steamId)&&more.section&&t===null)
    }
    const candidates=byId.get(id).available[role==='B'?1:2]
    const current=!candidates.length?'empty':candidates.some(v=>v.proof?.decision==='pass')?'accepted':'unconfirmed'
    if(row.before!==current)changes.push({id,was:row.before,current})
    if(t){
      assert.ok(t.ask&&['preview','question'].includes(t.mode))
      const [a,b,...extra]=t.code.split('.')
      assert.equal(extra.length,0)
      if(role==='C'){
        const [engine,pattern]=t.example.split('.')
        assert.ok(Object.hasOwn(response,a)&&Object.hasOwn(tempos,b)&&games[engine]?.variants[pattern])
      }else assert.ok(Object.hasOwn(worldName,a)&&Object.hasOwn(finishes,b))
    }
    if(e.kind==='store-text'){
      assert.equal(role,'C')
      verifyText(row)
    }else if(e.kind==='store-inset'){
      assert.equal(role,'B')
      const gallery=original.find(f=>f.id===id&&f.kind===e.kind&&f.source===e.source)
      const listing=planned.find(f=>f.id===id&&f.kind===e.kind&&f.source===e.source)
      assert.ok(gallery&&listing)
      assert.deepEqual(gallery.frames.map(({ordinal,url})=>({ordinal,url})),listing.frames)
      assert.deepEqual(gallery.frames.map(f=>f.ordinal),e.locator.ordinals)
      assert.ok(gallery.frames.every(f=>f.box.join()===e.locator.box.join()))
      assert.equal(sha(gallery.frames.map(f=>f.digest).join('\n')),e.digest)
      assert.deepEqual(measuredInset(gallery.frames),{code:t.code,representative:e.locator.representative,grade:t.grade})
    }else if(e.kind==='guide'){
      assert.equal(role,'C')
      assert.ok(e.locator.section&&t.mode==='question')
      assert.ok(['download.microsoft.com','www.warframe.com'].includes(new URL(e.source).hostname))
    }else{
      assert.equal(e.kind,'unmeasured')
      assert.equal(t,null)
    }
  }
  return {rows:rows.length,roles:count(rows,r=>r.role+' / '+(r.trial?.mode||'withhold')),
    sources:count(rows,r=>r.evidence.kind),hostChanges:changes,
    photos:count(original.flatMap(v=>v.frames),f=>f.skipped||'measured')}
}
// 可选地只统计上轮公开的原选缺口。无题号分支，不导出题目，也不按反馈重新评分。
function priority(){
  const path=new URL('../../docs/pm/evidence/round16/as-chosen.jsonl',import.meta.url)
  const input=readFileSync(path,'utf8').trim().split(/\r?\n/).map(x=>JSON.parse(x))
  const groups=[]
  for(const l of input)for(const i of [1,2]){
    const role=i===1?'B':'C'
    const state=l.missing.includes(i)?'missing':!l.missing.length&&l.tentative.length===1&&l.tentative[0]===i?'weak':null
    if(!state)continue
    const item=rows.find(r=>r.role===role&&r.id===l.ids[i])
    const mode=item?(item.trial?.mode||'withhold'):'not-reviewed'
    groups.push(role+' / '+state+' / '+mode)
  }
  return count(groups,g=>g)
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  console.log(verify())
  if(process.argv.includes('--all')){
    const {review,...stats}=census()
    const open=review.filter(v=>!rows.some(r=>r.role==='C'&&v.id===r.id))
    console.log(JSON.stringify({current:stats,unreviewedSignals:open.length,plannedSecondaryScreens:plan().filter(v=>v.kind==='screens').length},null,2))
  }
  if(process.argv.includes('--priority'))console.log(priority())
}
