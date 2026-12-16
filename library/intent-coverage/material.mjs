// Console-only anonymized evidence. Do not print commercial passages.
// Codes, IDs, confidence, rule decisions and control strata are withheld.
import {source,json,digest} from './input.mjs'
import {cases} from './blind.mjs'
const matrix=new Map(json('matrix.json').map(r=>[r.id,r]))
const filter=process.argv[2]||''
const select=cases.filter(x=>x.ticket.startsWith(filter)&&+x.ticket.slice(1)>=+(process.argv[3]||0)&&+x.ticket.slice(1)<=+(process.argv[4]||999))
const chosen=new Set(select.map(x=>x.id)),active=new Map()
for await(const x of source()){
 if(!chosen.has(x.id))continue
 if(digest(x.inputs)!==matrix.get(x.id).info)throw Error('Input changed')
 active.set(x.id,x)
}
const group={
 growth:/runs?|permadeath|death|died|die|dying|swap|skills?|power|items?|artifacts?|abilities|powers?|relics?|bonuses|perks?|builds?|equipment|mods?|level|upgrades?|shop|hand|cards?|turns?|rooms?|permanent|unlocks?|traits?|choose|pick|select|combine|random\w*|stack\w*|decks?|synerg\w*|attack|customize|combo|modifiers?|temporary|waves?|every|each|between|death|talents?|loot|challenge|strategies|rogue\w*|survive|team|spells?|progression|match|character/i,
 field:/work\w*|farm\w*|harvest\w*|food|ingredients?|collect|gather\w*|scavenge|resources?|material\w*|wood|water|mine|bases?|tools?|craft\w*|gear|equip\w*|clothes|create|construct|shelters?|harsh|temperatures?|weather|hunger|thirst|heat|cold|starv\w*|camp|rain|winter|wild\w*|health|oxygen|keep|protect|surviv\w*|damage|stamina|trade|manage|explore|expeditions?|days?|nights?|forest|enemies|warm|supplies|defend|factory|home|animals?|building|dangers?|needs?|own|safe|produce|players?/i,
 deduce:/leads?|cases?|crimes?|murder\w*|clues?|details?|witness\w*|suspects?|testimon\w*|motive\w*|interviews?|collect\w*|point|investigate|interrogate|inspect|choice\w*|traces?|missing|find|hints?|evidence|detective|investigator|investigation|truth|puzzle\w*|mystery|mysteries|deduc\w*|question\w*|dialog\w*|statements?|lies|piece\w*|connection\w*|people|accuse|culprit|deduction|identify|killer|solve|reasoning|logic\w*|match|compare|connect|story|secrets?|together|places|explore|infer\w*|reconstruct|objects?|decisions?|guilty|documents?/i,
 crew:/teams?|part(?:y|ies)|allies|companions?|troops?|heroes|hero|characters?|units?|fighters?|squads?|command|control|party|powers?|tactics?|turn\w*|action|enemies|battle\w*|combo\w*|abilities|talents?|skills?|classes|roles?|different|unique|combination\w*|combine|synerg\w*|pick|recruit|choose|gather|train|upgrade|assemble|create|build|strategy|strategic|plans?|manage|group|battlefield|cards?|attacks?|position\w*|magic|moves?|strength\w*|formations?|army|your|every|lead|lineup|spells?|special\w*/i,
 network:/transport\w*|autom\w*|network\w*|passengers?|cargo|freight|traffic|trains?|tracks?|rail\w*|junctions?|distances?|machines?|factories|factory|production|assembly|lines?|distribution|supplies|supply|chains?|demand|services?|industr\w*|resources?|roads?|cities|population|goods|deliver\w*|warehous\w*|manag\w*|engineer\w*|efficien\w*|optimi\w*|logistics|material\w*|product\w*|conveyor|belts?|pipes?|routes?|schedules?|bottlenecks?|design|build\w*|connect\w*|layout|stations?|power|infrastructure|vehicles?|ships?|trucks?|throughput|construction|trade|simulation|flow|water|energy|city/i,
 current:/decks?|cards?|hand|battle|combo\w*|rogue\w*|shop|trade|jump\w*|platform\w*|quest\w*|magic|slid\w*|run|racing|drive|accelerat\w*|lap\w*|track\w*|drift\w*|circuit\w*|speed|turn\w*|corners?|races?|driv\w*|cars?|multiplayer|physics|coop\w*|choices?|decisions?|branches|love|relationships?|clues?|dance|music|rhythm|career|tower\w*|build|town|action|party|spells?|upgrade\w*|sell|purchase|puzzles?|recrui\w*|friends?|affect|ending\w*|stories|story|narrative|strategy|tactic\w*|arrange|manage\w*|produce|crops?|customers?|craft\w*|surviv\w*|explore|find|objects?|choose|combine|creat\w*|heroes|solve|automation|control|ability|abilities|skills?|draw|plan|special|customiz\w*|waves|enemies|movement|coins?|play|econom\w*|stealth|sneak|hidden|shadows?|avoid|push\w*|shoot\w*|collect/i
}
function bag(t,rx,cap){
 const all=t.toLowerCase().match(new RegExp('\\b(?:'+rx.source+')\\b','gi'))||[]
 return [...new Set(all)].slice(0,cap).sort().join('.')
}
for(const {id,ticket,direction:d} of select){
 const {inputs:q,first}=active.get(id),short=d==='current',rx=group[d]
 const words=bag(q.brief,rx,10)
 const other=bag(q.body,rx,short?12:24).split('.').filter(w=>w&&!words.split('.').includes(w)).join('.')
 const cn=q.summary.replace(/《[^》]+》/g,'◇')
 const hints=[...new Set([q.genre,...q.play.split('、')])].slice(0,short?5:6)
 console.log(ticket,short?first.engine+'.'+first.pattern:'',hints.join('/'),cn||words,cn&&short?'':other)
}
