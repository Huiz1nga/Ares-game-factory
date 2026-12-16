import { hits,codeNames } from './corpus.mjs'

// Draw on unfiltered hits only, in deterministic order. Fewer examples in a
// category means earlier choice, so rare tags cannot lose their eligible games.
export const seed=1576122103
let state=seed
const random=()=> (state=state*48271%2147483647)/2147483647
const pools=()=>codeNames.map(code=>hits.filter(row=>row.code===code)).sort((x,y)=>x.length-y.length)
const seen=new Set()
const seenNames=new Set()
function select(n) {
  const draws=[]
  for (const pool of pools()) {
    let left=n
    while (left && pool.length) {
      const [hit]=pool.splice(Math.floor(random()*pool.length),1)
      const name=hit.item.name.normalize('NFKC').toLowerCase().trim()
      if (seen.has(hit.item) || seenNames.has(name)) continue
      seen.add(hit.item)
      seenNames.add(name)
      draws.push(hit)
      left--
    }
    if (left) throw Error('Insufficient distinct products')
  }
  return draws
}
export const draws=select(5)
export const confirmationSeed=15937419
state=confirmationSeed
export const confirmation=select(4)

// Show only a local short window. No identity, original title field, URL,
// proposed verdict or downstream play classification is printed.
if (process.argv.includes('--blind')) {
  const group=process.argv.includes('--confirm')?confirmation:draws
  const lo=Number(process.argv[process.argv.indexOf('--blind')+1])||1
  const hi=Number(process.argv[process.argv.indexOf('--blind')+2])||lo
  for (const [i,{item,code,span:[at,len]}] of group.entries()) {
    if (i+1<lo || i+1>hi) continue
    const source=item.summary+'\n'+item.description
    const hide=s=>s.replaceAll(item.name,'…').replace(/\s+/g,' ')
    const heading=hide(source.slice(0,at)).trim().split(' ').slice(-9).join(' ')
    const tail=hide(source.slice(at+len)).trim().split(' ').slice(0,9).join(' ')
    console.log(i+1,code,heading,'['+source.slice(at,at+len).trim()+']',tail)
  }
}
