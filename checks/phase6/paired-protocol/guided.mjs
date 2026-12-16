// Public developer diagnostic for the four additions, not part of the J scores.
// Closed-loop policies read the scene's public snapshot only, then send DOM key events.
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {snapshot,digests,read,hash,bind,browser,js,here} from './offline.mjs'
import {registry,fixtures,limits,patterns,worlds} from './register.mjs'
function steer(c,s){
  // Only new decisions once an old press is released.
  const select=n=>n<0?0:s.selected===n?16:s.selected<n?2:1
  if(c.engine==='deduce'){
    if(s.settling||s.held)return 0
    const k=s.phase,q=s.clue
    if(c.pattern==='pulse'){
      const from=k?s.proof[k-1]:q.origin,route=q.route[q.reverse?2-k:k]
      return select(q.reverse?s.options.findIndex(t=>t.to[route]===from):s.options[from].to[route])
    }
    function wrong(t,i){
      if(c.pattern==='sweep'){
        const dt=t.depart-q.dial-q.correction
        if(i===0)return dt<0||dt>q.wait
        const arrival=t.depart+t.minutes
        return q.arrivalRule==='latest'?arrival>q.arrival:arrival<q.arrival
      }
      if(i===0)return q.shapeRule==='except'?q.marks.includes(t.mark):!q.marks.includes(t.mark)
      if(q.stripeRule==='either')return !q.pair.includes(t.stripes)
      return q.stripeRule==='min'?t.stripes<q.stripes:q.stripeRule==='max'?t.stripes>q.stripes:t.stripes===q.stripes
    }
    return select(s.options.findIndex(t=>k===2?!wrong(t,0)&&!wrong(t,1):wrong(t,k)))
  }
  if(c.engine==='dispatch'){
    if(s.move||s.pending||s.held||s.crew.some(t=>t.eta>0))return 0
    const list=s.lanes
    let to=-1
    if(c.pattern==='sweep'){
      const next=list.filter(l=>l.ready).sort((a,b)=>a.due-b.due)[0]
      if(next&&next.assigned<next.need)to=next.id
    }else if(c.pattern==='switch'){
      const need=s.order.map((n,i)=>n-s.stock[i])
      const desired=need.every(x=>x<=0)?[2]:need.flatMap((n,i)=>n>0?[i]:[])
      to=desired.find(i=>list[i].assigned<1)??-1
    }else{
      const now=list.find(l=>l.stage==='now')
      if(now&&now.assigned<now.need)to=now.id
    }
    if(to<0)return 0
    return to===s.selected?(s.available?16:8):select(to)
  }
  if(c.engine==='expedition'){
    const dist=t=>Math.hypot(s.x-t.x,s.y-t.y)
    const cargo=s.cargo.length>0
    if(cargo&&dist(s.home)<s.home.r*.76)return 0
    const available=s.sites.filter(t=>t.state==='ready'&&t.mass<=s.capacity)
    const rank=t=>dist(t)+(t.shut?65:0)+(s.stock[t.kind]?300:0)
    const aim=cargo||s.air<2?s.home:available.sort((a,b)=>rank(a)-rank(b))[0]||s.home
    if(aim!==s.home&&s.near===aim.id)return s.held&16?0:16
    const dx=aim.x-s.x,dy=aim.y-s.y
    return (dx>9?2:dx< -9?1:0)|(dy>9?8:dy< -9?4:0)
  }
  if(s.held||s.remaining)return 0
  const W=s.cols,H=s.rows
  const col=i=>i%W,row=i=>Math.floor(i/W)
  const near=i=>[i-1,i+1,i-W,i+W].filter(j=>j>=0&&j<W*H&&Math.abs(col(i)-col(j))<=1)
  const sail=t=>t==null?0:t===s.selected?16:col(t)>s.cursorX?2:col(t)<s.cursorX?1:row(t)>s.cursorY?8:4
  if(s.pickup>=0)return sail(s.origins[0])
  if(s.ready.length)return sail(s.ready[0])
  let target=[]
  if(c.pattern==='sweep'){
    const search=[s.home,...s.docks].map(x=>[x]),seen=new Set(search.flat())
    path:for(const list of search)for(const i of near(list.at(-1))){
      if(seen.has(i)||s.rocks.includes(i))continue
      if(s.grid[i]==='goal'){target=list.slice(1);break path}
      seen.add(i);search.push([...list,i])
    }
  }else if(c.pattern==='switch'){
    let shape=s.shape
    for(let n=0;n<4;n++){
      const points=shape.map(([x,y])=>[col(s.pin)+x,row(s.pin)+y])
      if(points.every(([x,y])=>x>=0&&y>=0&&x<W&&y<H&&!s.rocks.includes(y*W+x))){
        target=points.map(([x,y])=>y*W+x).filter(i=>i!==s.pin)
        break
      }
      shape=shape.map(([x,y])=>[-y,x])
    }
  }else{
    const search=[[s.pin]]
    for(const zone of search){
      const around=[...new Set(zone.flatMap(near))].filter(i=>!s.rocks.includes(i)&&!zone.includes(i))
      if(zone.length===s.quota){if(around.length<=s.capacity){target=around;break}}
      else for(const i of around)if(col(i)>0&&row(i)>0&&col(i)<W-1&&row(i)<H-1)search.push([...zone,i])
    }
  }
  return sail(s.built.find(t=>!target.includes(t))??target.find(t=>!s.built.includes(t)))
}
function guide(app,config){
  const root=document.createElement('section');document.body.append(root)
  const keys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space']
  let scene,prev=0
  const mount=app.mountPlayer(root,c=>{scene=app.factory(c);return {...scene,draw(){}}},config)
  const input=[]
  try{
    root.querySelector('[data-start]').click()
    for(let n=0;n<2700;n++){
      const s=scene.snapshot()
      if(s.status!=='playing')break
      const mask=steer(config,s)
      for(let j=0;j<keys.length;j++)if((prev^mask)&1<<j){
        window.dispatchEvent(new KeyboardEvent(mask&1<<j?'keydown':'keyup',{code:keys[j],cancelable:true}))
      }
      input.push(mask);prev=mask;app.next()
    }
    const {status,score}=scene.snapshot()
    return {config,input,status,score}
  }finally{mount.destroy();root.remove()}
}
if(process.argv.length!==2)throw Error('no external input')
const source=snapshot(),out=[]
const src=read('probe.mjs')
const probe=src.slice(src.indexOf('function probe('),src.indexOf('export async function observe('))
  .replace("visual:run(()=>picture(config),'visual')","visual:null")
for(const e of ['dispatch','deduce','construct','expedition']){
  const configs=fixtures().filter(x=>x.engine===e)
  const code=bind(source,e)+'\n'+probe+'\n'+steer.toString()+'\n'+guide.toString()+
    '\nconst played='+js(configs)+'.map(c=>guide(app,c));\nreturn probe(app,played,'+
    [limits,registry[e],patterns,worlds].map(js).join(',')+').map(({config,action},i)=>({config,action,same:played[i].status===action.status&&played[i].score===action.score}))'
  try{out.push(...await browser(code))}
  catch{out.push(...configs.map(config=>({config,error:'process'})))}
}
const run={kind:'guided-synthetic-not-scored',atStart:digests(source),out,
  code:Object.fromEntries(['register','probe','guided','offline'].map(k=>[k,hash(read(k+'.mjs'))]))}
const dest='guided-'+hash(JSON.stringify(run)).slice(0,16)+'.json'
writeFileSync(join(here,dest),JSON.stringify(run,null,2)+'\n',{flag:'wx'})
console.table(out.map(({config,action,same})=>[config.engine,config.pattern,action?.score,action?.status,action?.frames,same,action?.reset]))
console.log(dest)
if(out.some(q=>q.error||q.action?.error||!q.same))process.exitCode=1

