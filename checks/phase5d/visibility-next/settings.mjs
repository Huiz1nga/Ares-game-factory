import {readFileSync} from 'node:fs'
// Synthetic inputs previously captured in this group's public Q report.
const q=JSON.parse(readFileSync(new URL('../visibility-check/evidence/readings.json',import.meta.url)))
export const old=q.sources
export const engines=['story','idle','workshop','survive']
export const focus=Object.fromEntries(q.results.filter(x=>engines.includes(x.cfg.engine)).map(x=>[x.cfg.engine,x]))
export const modes=q.modes
export const base=q.results.map(x=>x.cfg)
export const worlds=['alpine','dusk','ink','neon']
export const patterns=['sweep','switch','pulse']
export const extra=engines.flatMap((engine,j)=>worlds.flatMap((world,w)=>patterns.map((pattern,i)=>({
  ...focus[engine].cfg,engine,world,pattern,seed:4163+w*101+i*59+j*37,
  feel:['flow','snap','weight'][(i+w)%3],difficulty:['normal','hard','easy'][(i+w)%3],
  target:[5,7,3][(i+w)%3]
}))))
// Rectangles just in exposed scenery. No overlap with the nameplates, order
// or counters. Individual coordinates are for sampling, never for gameplay.
export const samples={
  story:[[95,227,165,25],[698,227,165,25],[298,259,22,48],[641,259,21,48]],
  idle:[[15,79,930,11],[15,156,930,11],[240,93,16,61],[471,93,16,61],[703,93,16,61]],
  workshop:[[18,82,442,78],[715,82,230,78]]
}
