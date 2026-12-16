// 造场出品 · 本地素材。主站入口由上层片库管理。
import {creators,posts} from './catalog.mjs'
export {creators,posts}
export const season={base:'./season18/',creators,posts}
export const cuts={
  "clip-104": [
    "deduce",
    "pulse",
    8,
    330,
    288,
    180
  ],
  "clip-105": [
    "quest",
    "switch",
    698,
    1172,
    1108,
    932
  ],
  "clip-106": [
    "deck",
    "sweep",
    126,
    470,
    422,
    300
  ]
}
export const clips=[
  {
    "id": "clip-104",
    "author": "mail",
    "caption": "倒着查了两站，差点顺着坐回去",
    "challenge": "顺着海线箭头找金谷，别把出发站当成终点。",
    "prompt": "看哪张票的海线指向金谷。往左选陶街，点确认。",
    "tag": "作者改编",
    "button": "确认",
    "main": "陶街",
    "other": "沙塔",
    "result": "陶街的海线通金谷，查明寄件站，两颗心都在。",
    "alternative": "沙塔的海线通陶街，方向看反了，扣一颗心。",
    "name": "海线倒着查",
    "engine": "deduce",
    "pattern": "pulse",
    "config": {
      "engine": "deduce",
      "pattern": "pulse",
      "world": "dusk",
      "feel": "flow",
      "difficulty": "hard",
      "seed": 10,
      "target": 5
    },
    "sourceKeys": [
      "~deduce.pulse",
      "dusk.base",
      "flow.standard"
    ],
    "video": "./reels/clip-104.mp4",
    "poster": "./reels/clip-104.jpg",
    "firstTick": 8,
    "lastTick": 330,
    "frames": 162,
    "duration": 5.4,
    "hero": {
      "tick": 288,
      "frame": 140,
      "seconds": 4.666666666666667,
      "seek": 4.683333333333334,
      "image": "./stills/clip-104.png"
    },
    "handoff": {
      "tick": 180,
      "frame": 86,
      "seconds": 2.8666666666666667,
      "seek": 2.8833333333333333,
      "image": "./stills/clip-104-play.png",
      "prompt": "看哪张票的海线指向金谷。往左选陶街，点确认。"
    },
    "topic": "倒查车票",
    "recipe": {
      "version": 1,
      "ids": [
        "steam-3845070",
        "F2",
        "G7"
      ],
      "options": {
        "difficulty": "hard",
        "seed": 10,
        "target": 5,
        "picks": [
          "~deduce.pulse",
          "dusk.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 作者改编。编辑部自行选择玩法，不代表参考作品的原有规则。"
  },
  {
    "id": "clip-105",
    "author": "stars",
    "caption": "青豆缺个搭子，拼弹跳还是拼体力？",
    "challenge": "让泡芙和青豆一起出发，前两处早起跳，摘满两颗星。",
    "prompt": "右选青豆和泡芙，确认。往右跑，前两处提前点行动跳。",
    "tag": "挑个搭子",
    "button": "行动",
    "main": "泡芙",
    "other": "绒绒",
    "result": "两跳摘两星，剩三格体力，后面可以去吃果子。",
    "alternative": "同样两跳吃到两个果子，体力七格全满，星星还得追。",
    "name": "青豆和谁走",
    "engine": "quest",
    "pattern": "switch",
    "config": {
      "engine": "quest",
      "pattern": "switch",
      "world": "alpine",
      "feel": "snap",
      "difficulty": "normal",
      "seed": 2,
      "target": 5
    },
    "sourceKeys": [
      "quest.switch",
      "alpine.base",
      "snap.standard"
    ],
    "video": "./reels/clip-105.mp4",
    "poster": "./reels/clip-105.jpg",
    "firstTick": 698,
    "lastTick": 1172,
    "frames": 238,
    "duration": 7.933333333333334,
    "hero": {
      "tick": 1108,
      "frame": 205,
      "seconds": 6.833333333333333,
      "seek": 6.85,
      "image": "./stills/clip-105.png"
    },
    "handoff": {
      "tick": 932,
      "frame": 117,
      "seconds": 3.9,
      "seek": 3.9166666666666665,
      "image": "./stills/clip-105-play.png",
      "prompt": "右选青豆和泡芙，确认。往右跑，前两处提前点行动跳。"
    },
    "topic": "挑个搭子",
    "recipe": {
      "version": 1,
      "ids": [
        "B4",
        "SKY",
        "F1"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 2,
        "target": 5,
        "picks": [
          "quest.switch",
          "alpine.base",
          "snap.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-106",
    "author": "hand",
    "caption": "全花了，怎么还比省着花剩得多？",
    "challenge": "这回试试把两格能量一次花完，看看还能剩几格。",
    "prompt": "往左选日隼，点确认。看左上角的两格能量。",
    "tag": "作者改编",
    "button": "确认",
    "main": "日隼花两格",
    "other": "潮鲸花一格",
    "result": "刚好花光，返两格能量，第二盏灯也亮了。",
    "alternative": "还剩一格能量，灯光停在五点，差一点点。",
    "name": "两格怎么花",
    "engine": "deck",
    "pattern": "sweep",
    "config": {
      "engine": "deck",
      "pattern": "sweep",
      "world": "ink",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 2,
      "target": 5
    },
    "sourceKeys": [
      "~deck.sweep",
      "ink.base",
      "flow.standard"
    ],
    "video": "./reels/clip-106.mp4",
    "poster": "./reels/clip-106.jpg",
    "firstTick": 126,
    "lastTick": 470,
    "frames": 173,
    "duration": 5.766666666666667,
    "hero": {
      "tick": 422,
      "frame": 148,
      "seconds": 4.933333333333334,
      "seek": 4.95,
      "image": "./stills/clip-106.png"
    },
    "handoff": {
      "tick": 300,
      "frame": 87,
      "seconds": 2.9,
      "seek": 2.9166666666666665,
      "image": "./stills/clip-106-play.png",
      "prompt": "往左选日隼，点确认。看左上角的两格能量。"
    },
    "topic": "花光返能",
    "recipe": {
      "version": 1,
      "ids": [
        "D5",
        "E5",
        "F2"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 2,
        "target": 5,
        "picks": [
          "~deck.sweep",
          "ink.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 作者改编。编辑部自行选择玩法，不代表参考作品的原有规则。"
  }
]
export const manifest={credit:'造场出品',synthetic:true,humanEvidence:false,width:1280,height:720,fps:30,hz:60,
  timeline:'./timeline.json',recipes:'./recipes.json',origins:'./origins.json',choices:'./choices.json',clips}
