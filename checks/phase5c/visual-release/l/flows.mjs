import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {openSession,place} from './session.mjs'
import {readFile} from 'node:fs/promises'

export function match(a,b){
  return ['roles','labels','configure','title','badge'].every(key=>JSON.stringify(a[key])===JSON.stringify(b[key]))
}
export function design(recipe){
  const {ids,options,applied}=recipe
  return {ids,options,applied}
}
export async function report(name){
  return JSON.parse(await readFile(new URL('report.json',place(name))))
}
function measure(){
  const q=s=>document.querySelector(s)
  const size=el=>{
    if(!el||!el.getClientRects().length)return null
    const r=el.getBoundingClientRect(),css=getComputedStyle(el),rng=document.createRange()
    rng.selectNodeContents(el)
    const marks=Array.from(rng.getClientRects()).filter(b=>b.width>0&&b.height>0)
    const right=Math.max(0,...marks.map(b=>b.right-r.right)),lineH=Number.parseFloat(css.lineHeight)
    return {text:(el.innerText||'').slice(0,90),box:[r.x,r.y,r.width,r.height].map(Math.round),
      overflow:el.scrollWidth-el.clientWidth,inkRight:Math.round(right),ellipsis:css.textOverflow==='ellipsis',
      lines:lineH?Math.round(r.height/lineH):new Set(marks.map(b=>Math.round(b.top))).size,
      font:parseFloat(css.fontSize),line:css.lineHeight}
  }
  const row=sel=>Array.from(document.querySelectorAll(sel),size)
  const compare=q('#compare-dialog[open]')
  return {pageOverflow:document.documentElement.scrollWidth-innerWidth,
    title:size(q('#name')),badge:size(q('#badge')),parent:size(q('.preview-title')),
    art:size(q('#roles .reference:nth-child(2) .ref-top>span')),
    changes:row('#looks button,#looks a,.finish button').filter(Boolean),
    ...(compare?{compareOverflow:compare.scrollWidth-compare.clientWidth,captions:row('[data-duet] figcaption'),
      names:row('[data-duet] figcaption span'),features:row('[data-duet] figcaption small'),heading:size(q('#compare-title'))}:{})}
}
export async function open(label,opts){
  const io=await openSession(label,opts)
  const {p,record,show,action,extract,snap,wait}=io
  const ready=()=>show('#player .zcplay[data-state=ready]')
  const step=async key=>{
    await ready()
    const layout=await p.evaluate(measure)
    return extract(key,{layout})
  }
  const change=async(sel,key)=>{
    await action(sel)
    return step(key)
  }
  const choose=async title=>{
    await show('#choose[open]')
    await p.locator('#query').fill(title)
    await wait(220)
    const button=async()=>p.locator('#list [data-choice]').evaluateAll((els,t)=>els.find(b=>b.querySelector('b').firstChild.textContent===t)?.dataset.choice,title)
    let id=await button()
    if(!id){
      await action('#filters [data-filter=""]')
      id=await button()
    }
    assert.ok(id,'exact title absent '+title)
    const sel='#list [data-choice="'+id+'"]'
    const item=await p.locator(sel).innerText()
    await action(sel)
    return item
  }
  const compare=async(key,picture=false)=>{
    await action('#compare')
    await show('#compare-dialog[open] figure')
    const read=async()=>p.evaluate(()=>{
      const d=document.querySelector('#compare-dialog')
      return {choice:d.querySelector('select').selectedOptions[0].innerText,
        offered:Array.from(d.querySelectorAll('option'),o=>o.innerText),slot:d.querySelector('[data-compare-slot][aria-pressed=true]')?.innerText,
        heads:Array.from(d.querySelectorAll('figcaption'),e=>e.innerText),
        progress:d.querySelector('progress').value,metrics:Array.from(d.querySelectorAll('output'),o=>o.innerText)}
    })
    const preview={before:await read()}
    await wait(460)
    preview.after=await read()
    preview.layout=await p.evaluate(measure)
    if(picture)await snap(key)
    await action('#compare-dialog [data-close]')
    const state=await extract(key,{preview})
    return state
  }
  const bring=async(path,key)=>{
    const [h]=await Promise.all([p.waitForEvent('filechooser'),action('#read')])
    await h.setFiles(fileURLToPath(path))
    await p.waitForFunction(()=>/配方还原|更新|导入失败/.test(document.querySelector('#notice').innerText))
    await wait(300)
    return extract(key)
  }
  const jump=async()=>{
    await action('header nav a[href="/studio/highlights/"]','/studio/highlights/')
    await show('#take')
  }
  const shelf=async()=>{
    await jump()
    await action('#mine')
    await show('.edit-card')
    return p.locator('.edit-card').allInnerTexts()
  }
  const playFilm=async key=>{
    await jump()
    if(await p.locator('#restart').isVisible())await action('#restart')
    await p.waitForFunction(()=>{const m=document.querySelector('#media');return m.readyState>1&&m.currentTime>.46*m.duration&&m.currentTime<.79*m.duration},null,{timeout:17000})
    await action('#take')
    await show('#stage .zcplay')
    const s=await extract('takeover',{goal:await p.locator('#goal').innerText()})
    await io.play('inFilm',{root:'#stage .zcplay',start:s.game==='ready'})
    await action('#after','/studio/forge/')
    return step(key)
  }
  return {...io,ready,step,change,choose,compare,bring,jump,shelf,playFilm}
}
