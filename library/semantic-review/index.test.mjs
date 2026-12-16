import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as lib from './index.mjs'
import {lexicon} from '../semantics/extract.mjs'
const {keepEvidence}=lib
function vote(code,line,description=false) {
  const hit=lexicon[code].exec(line)
  assert.ok(hit,code+' fixture must exercise a real extractor phrase')
  const summary=description?'🌿 A short preface.':line
  const span=Object.freeze([hit.index+(description?summary.length+1:0),hit[0].length])
  const input=Object.freeze({summary,description:description?line:'',lang:'english'})
  const answer=keepEvidence(code,input,span)
  assert.equal(typeof answer,'boolean')
  return answer
}

const support={
  "aim": "Hit moving targets in an arcade game.",
  "avoid": "Dodge enemy attacks.",
  "branching": "Your choices alter the story.",
  "builder": "Build a city and plan your roads.",
  "business": "Sell goods to local merchants.",
  "cars": "Drive a car across the city.",
  "collect": "Collect rare items in caves.",
  "combo": "Parry and time your counterattack.",
  "craft": "Gather resources to build shelters.",
  "decisions": "Turn-based battles reward planning.",
  "deck": "Build your deck before the next round.",
  "defense": "Defend your village until dawn.",
  "deploy": "Deploy units on a grid.",
  "duel": "Face boss battles in the arena.",
  "flight": "Fly across the sky and land on islands.",
  "fluid": "Smooth controls make movement easy.",
  "free": "Explore at your own pace.",
  "harvest": "Grow crops in your garden.",
  "horde": "Survive hordes of creatures.",
  "idle": "Play a small idle game between tasks.",
  "logic": "Solve puzzles in each room.",
  "mystery": "Collect clues to solve the case.",
  "outfit": "Decorate your room with new furniture.",
  "pair": "A match-3 puzzle with shrinking tiles.",
  "physical": "Use inertia to keep moving.",
  "plan": "Think ahead to win.",
  "platform": "Jump across platforms to reach a bell.",
  "reactive": "React quickly to changes.",
  "reward": "Upgrade your equipment with rewards.",
  "rhythm": "Move to the beat of the music.",
  "rotate": "Rotate the mirrors to guide light.",
  "shelter": "Gather resources to survive winter.",
  "shooter": "Play an arcade shooter with a friend.",
  "social": "Befriend villagers by helping them.",
  "sport": "Kick the ball into the net.",
  "story": "Play an interactive novel with branching dialogue.",
  "strategy": "Use tactical combat to win each encounter.",
  "swift": "Fast-paced racing rewards concentration.",
  "timing": "Precise timing helps you jump.",
  "travel": "Explore a ruined city.",
  "waypoints": "Navigate the maze and find the exit."
}
test('one export and all action families',()=>{
  assert.deepEqual(Object.keys(lib),['keepEvidence'])
  assert.deepEqual(Object.keys(support).sort(),Object.keys(lexicon).sort())
})
for (const [code,line] of Object.entries(support)) {
  test('accept direct '+code+' in either source field',()=>{
    assert.ok(vote(code,line))
    assert.ok(vote(code,line,true))
    assert.equal(vote(code,'This is not part of the game: '+line),false)
    assert.equal(vote(code,'Other games include: '+line),false)
    assert.equal(vote(code,'Deluxe Edition: '+line),false)
  })
}
test('store and version scope, denials before and after a hit',()=>{
  for (const text of [
    'Collector’s Edition — Explore the world.',
    'Wishlist today: Explore the world.',
    'Explore the world in a future update.',
    'The option to explore the world was removed.',
    'Players cannot explore the world.',
    'The ability to explore the world is not implemented.',
    'You won’t explore the world.',
    'We plan to let you explore the world.',
    'Check out our other games. Explore the world.',
    'Bundle includes two games: Explore the world.',
    'Watch as the characters explore the world.',
    'Explore the world in a trailer.',
    'An upcoming DLC: Explore the world.'
  ]) assert.equal(vote('travel',text),false,text)
  assert.ok(vote('free','Build a home with no time pressure.'))
  assert.ok(vote('free','Explore without a time limit.'))
  assert.equal(vote('free','We do not offer a mode with no time limit.'),false)
})
test('background, promotion and figurative uses',()=>{
  for (const [code,line] of [
    ['aim','Aim for financial success.'],
    ['cars','Race against time and solve the mystery.'],
    ['cars','Your choices drive the plot.'],
    ['reactive','Villagers react to your decisions.'],
    ['reactive','The environment will react to your actions.'],
    ['business','A terrible price must be paid for fame.'],
    ['craft','Craft your unique story.'],
    ['waypoints','Navigate political intrigue.'],
    ['social','A romance novel sits on a table.'],
    ['travel','Explore themes of loss and growing up.'],
    ['rotate','Enjoy a rotating selection of songs.'],
    ['combo','Wait behind the counter for your order.'],
    ['free','A relaxing soundtrack accompanies the adventure.'],
    ['sport','Swing your lantern through the fog.'],
    ['deploy','You are a new recruit.'],
    ['physical','Enjoy graphics and physics based on a graphics engine.'],
    ['branching','Choose between characters.'],
    ['harvest','Patience and kindness are key ingredients for success.'],
    ['outfit','Arrange your units carefully.'],
    ['reward','Pick up and play.'],
    ['fluid','Fluid animations make the story come alive.'],
    ['pair','Organize your workforce into shifts.']
  ]) assert.equal(vote(code,line),false,line)
})
test('invalid spans and unrelated fields do not become evidence',()=>{
  const row={summary:'Explore the world.',description:''}
  for (const k of ['name','id','title','appid','store','steamId','aliases','digest']) Object.defineProperty(row,k,{get(){throw Error(k)}})
  assert.ok(keepEvidence('travel',row,[0,7]))
  for (const span of [[],null,[1,5],[0,0],[0,90],[0,-3],[0,3.5],[-1,7],[0,7,0],['0',7]]) assert.equal(keepEvidence('travel',row,span),false)
  assert.equal(keepEvidence('unknown',row,[0,7]),false)
  assert.equal(keepEvidence('travel',null,[0,7]),false)
  assert.equal(keepEvidence('travel',{...row,lang:'schinese'},[0,7]),false)
  assert.equal(keepEvidence('travel',{summary:'Explore',description:'world'},[0,9]),false)
})
