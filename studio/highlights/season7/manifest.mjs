// 造场出品 · 本地素材。主站入口由上层片库管理。
import {creators,posts} from './catalog.mjs'
export {creators,posts}
export const season={base:'./season7/',creators,posts}
export const cuts={
  "clip-59": [
    "construct",
    "sweep",
    24,
    406,
    344,
    290
  ],
  "clip-60": [
    "construct",
    "switch",
    16,
    338,
    294,
    186
  ],
  "clip-61": [
    "construct",
    "pulse",
    144,
    540,
    492,
    354
  ],
  "clip-62": [
    "expedition",
    "sweep",
    76,
    510,
    372,
    164
  ],
  "clip-63": [
    "expedition",
    "switch",
    236,
    700,
    496,
    334
  ],
  "clip-64": [
    "expedition",
    "pulse",
    42,
    514,
    242,
    180
  ]
}
export const clips=[
  {
    "id": "clip-59",
    "author": "mail",
    "caption": "刚签收的那家，转头就当上了发货站",
    "tag": "作者改编",
    "challenge": "从刚收过礼的码头发第二件，别退回邮局。",
    "prompt": "光标下就是新码头，按确认发货。",
    "main": "从新码头出发",
    "other": "退回邮局试送",
    "result": "礼物沿桥送到顶上那间屋，变成 2 分。",
    "alternative": "邮局够不到这段新桥，没发出去。",
    "engine": "construct",
    "pattern": "sweep",
    "config": {
      "engine": "construct",
      "pattern": "sweep",
      "world": "dusk",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 42,
      "target": 5
    },
    "sourceKeys": [
      "construct.sweep",
      "dusk.base",
      "flow.standard"
    ],
    "video": "./reels/clip-59.mp4",
    "poster": "./reels/clip-59.jpg",
    "firstTick": 24,
    "lastTick": 406,
    "frames": 192,
    "duration": 6.4,
    "hero": {
      "tick": 344,
      "frame": 160,
      "seconds": 5.333333333333333,
      "seek": 5.35,
      "image": "./stills/clip-59.png"
    },
    "handoff": {
      "tick": 290,
      "frame": 133,
      "seconds": 4.433333333333334,
      "seek": 4.45,
      "image": "./stills/clip-59-play.png",
      "prompt": "光标下就是新码头，按确认发货。"
    },
    "topic": "顺路捎件",
    "recipe": {
      "version": 1,
      "ids": [
        "console-zelda-echoes-of-wisdom",
        "F2",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 42,
        "target": 5,
        "picks": [
          "construct.sweep",
          "dusk.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 作者改编。玩法特征由编辑部手动确认。不代表参考作品的原有规则。"
  },
  {
    "id": "clip-60",
    "author": "release",
    "caption": "手欠多铺一格，拆了反倒能交差",
    "tag": "作者改编",
    "challenge": "先避开扣心提示，拆掉方块右边多出的草地。",
    "prompt": "向右拆一格，向左回花心确认。",
    "main": "拆掉多的一格",
    "other": "原地再按一次",
    "result": "方形草地合上，三颗心都在。",
    "alternative": "多连了一格，试送扣一颗心。",
    "engine": "construct",
    "pattern": "switch",
    "config": {
      "engine": "construct",
      "pattern": "switch",
      "world": "ink",
      "feel": "snap",
      "difficulty": "normal",
      "seed": 42,
      "target": 5
    },
    "sourceKeys": [
      "construct.switch",
      "ink.base",
      "snap.standard"
    ],
    "video": "./reels/clip-60.mp4",
    "poster": "./reels/clip-60.jpg",
    "firstTick": 16,
    "lastTick": 338,
    "frames": 162,
    "duration": 5.4,
    "hero": {
      "tick": 294,
      "frame": 139,
      "seconds": 4.633333333333334,
      "seek": 4.65,
      "image": "./stills/clip-60.png"
    },
    "handoff": {
      "tick": 186,
      "frame": 85,
      "seconds": 2.8333333333333335,
      "seek": 2.85,
      "image": "./stills/clip-60-play.png",
      "prompt": "向右拆一格，向左回花心确认。"
    },
    "topic": "少即是好",
    "recipe": {
      "version": 1,
      "ids": [
        "lore-astroneer",
        "E5",
        "A1"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 42,
        "target": 5,
        "picks": [
          "construct.switch",
          "ink.base",
          "snap.standard"
        ]
      }
    },
    "note": "造场出品 · 作者改编。玩法特征由编辑部手动确认。不代表参考作品的原有规则。"
  },
  {
    "id": "clip-61",
    "author": "scenery",
    "caption": "池子挖大了，挪一块堤石就能缩水",
    "tag": "作者改编",
    "challenge": "把最右边的堤石往左挪一格，围出含花的三格水。",
    "prompt": "拆下脚边的堤石，左移一格放好，再回花心确认。",
    "main": "拆一块往里挪",
    "other": "直接再加一块",
    "result": "花也算一格，三格池正好送礼。",
    "alternative": "堤石已用完，池里还是四格水。",
    "engine": "construct",
    "pattern": "pulse",
    "config": {
      "engine": "construct",
      "pattern": "pulse",
      "world": "alpine",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 42,
      "target": 5
    },
    "sourceKeys": [
      "~construct.pulse",
      "alpine.base",
      "flow.standard"
    ],
    "video": "./reels/clip-61.mp4",
    "poster": "./reels/clip-61.jpg",
    "firstTick": 144,
    "lastTick": 540,
    "frames": 199,
    "duration": 6.633333333333334,
    "hero": {
      "tick": 492,
      "frame": 174,
      "seconds": 5.8,
      "seek": 5.816666666666666,
      "image": "./stills/clip-61.png"
    },
    "handoff": {
      "tick": 354,
      "frame": 105,
      "seconds": 3.5,
      "seek": 3.5166666666666666,
      "image": "./stills/clip-61-play.png",
      "prompt": "拆下脚边的堤石，左移一格放好，再回花心确认。"
    },
    "topic": "寸土寸金",
    "recipe": {
      "version": 1,
      "ids": [
        "lore-astroneer",
        "steam-892970",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 42,
        "target": 5,
        "picks": [
          "~construct.pulse",
          "alpine.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 作者改编。玩法由编辑部自行设计。不代表参考作品的原有规则。"
  },
  {
    "id": "clip-62",
    "author": "tower",
    "caption": "空着一格，为啥这颗就是塞不进包？",
    "tag": "作者改编",
    "challenge": "先回灯船卸完浅贝，扩包后再潜回原处取深贝。",
    "prompt": "往右上游回船，等金环合拢，再往左下潜。",
    "main": "在船边等卸完",
    "other": "刚碰到船就折返",
    "result": "先存一珠再送两珠，合计三珠。",
    "alternative": "补满了氧，货还在身上，依然装不下。",
    "engine": "expedition",
    "pattern": "sweep",
    "config": {
      "engine": "expedition",
      "pattern": "sweep",
      "world": "dusk",
      "feel": "snap",
      "difficulty": "normal",
      "seed": 42,
      "target": 5
    },
    "sourceKeys": [
      "expedition.sweep",
      "dusk.base",
      "snap.standard"
    ],
    "video": "./reels/clip-62.mp4",
    "poster": "./reels/clip-62.jpg",
    "firstTick": 76,
    "lastTick": 510,
    "frames": 218,
    "duration": 7.266666666666667,
    "hero": {
      "tick": 372,
      "frame": 148,
      "seconds": 4.933333333333334,
      "seek": 4.95,
      "image": "./stills/clip-62.png"
    },
    "handoff": {
      "tick": 164,
      "frame": 44,
      "seconds": 1.4666666666666666,
      "seek": 1.4833333333333334,
      "image": "./stills/clip-62-play.png",
      "prompt": "往右上游回船，等金环合拢，再往左下潜。"
    },
    "topic": "满载误会",
    "recipe": {
      "version": 1,
      "ids": [
        "B7",
        "F2",
        "A1"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 42,
        "target": 5,
        "picks": [
          "expedition.sweep",
          "dusk.base",
          "snap.standard"
        ]
      }
    },
    "note": "造场出品 · 作者改编。玩法特征由编辑部手动确认。不代表参考作品的原有规则。"
  },
  {
    "id": "clip-63",
    "author": "ledger",
    "caption": "两枚日贝交上去，账上怎么还是个零",
    "tag": "作者改编",
    "challenge": "右边浅水有两枚月贝，带回去配掉船上的两枚日贝。",
    "prompt": "沿浅水向右，见到两枚月贝各采一次，再回船。",
    "main": "带回两枚月贝",
    "other": "只带一枚就回船",
    "result": "日月凑成两对，入账两分。",
    "alternative": "入账一分，船上还存着一枚日贝。",
    "engine": "expedition",
    "pattern": "switch",
    "config": {
      "engine": "expedition",
      "pattern": "switch",
      "world": "ink",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 42,
      "target": 5
    },
    "sourceKeys": [
      "~expedition.switch",
      "ink.base",
      "flow.standard"
    ],
    "video": "./reels/clip-63.mp4",
    "poster": "./reels/clip-63.jpg",
    "firstTick": 236,
    "lastTick": 700,
    "frames": 233,
    "duration": 7.766666666666667,
    "hero": {
      "tick": 496,
      "frame": 130,
      "seconds": 4.333333333333333,
      "seek": 4.35,
      "image": "./stills/clip-63.png"
    },
    "handoff": {
      "tick": 334,
      "frame": 49,
      "seconds": 1.6333333333333333,
      "seek": 1.65,
      "image": "./stills/clip-63-play.png",
      "prompt": "沿浅水向右，见到两枚月贝各采一次，再回船。"
    },
    "topic": "日月配对",
    "recipe": {
      "version": 1,
      "ids": [
        "B7",
        "E5",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 42,
        "target": 5,
        "picks": [
          "~expedition.switch",
          "ink.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 作者改编。玩法由编辑部自行设计。不代表参考作品的原有规则。"
  },
  {
    "id": "clip-64",
    "author": "copilot",
    "caption": "手都伸到贝壳边了，忍一下，能多拿一珠",
    "tag": "作者改编",
    "challenge": "等左边贝壳亮起再采，路过左侧气泉，绕礁回船。",
    "prompt": "先停一下，贝壳一亮就采，从左边的气泉往上走。",
    "main": "等潮换边再采",
    "other": "趁没亮直接撬",
    "result": "亮贝值两珠，回船拿两分。",
    "alternative": "多花两秒氧气撬开，只带回一珠。",
    "engine": "expedition",
    "pattern": "pulse",
    "config": {
      "engine": "expedition",
      "pattern": "pulse",
      "world": "neon",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 42,
      "target": 5
    },
    "sourceKeys": [
      "~expedition.pulse",
      "neon.base",
      "flow.standard"
    ],
    "video": "./reels/clip-64.mp4",
    "poster": "./reels/clip-64.jpg",
    "firstTick": 42,
    "lastTick": 514,
    "frames": 237,
    "duration": 7.9,
    "hero": {
      "tick": 242,
      "frame": 100,
      "seconds": 3.3333333333333335,
      "seek": 3.35,
      "image": "./stills/clip-64.png"
    },
    "handoff": {
      "tick": 180,
      "frame": 69,
      "seconds": 2.3,
      "seek": 2.316666666666667,
      "image": "./stills/clip-64-play.png",
      "prompt": "先停一下，贝壳一亮就采，从左边的气泉往上走。"
    },
    "topic": "等等潮水",
    "recipe": {
      "version": 1,
      "ids": [
        "B7",
        "steam-1139900",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 42,
        "target": 5,
        "picks": [
          "~expedition.pulse",
          "neon.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 作者改编。玩法由编辑部自行设计。不代表参考作品的原有规则。"
  }
]
export const manifest={credit:'造场出品',synthetic:true,humanEvidence:false,width:1280,height:720,fps:30,hz:60,
  timeline:'./timeline.json',recipes:'./recipes.json',origins:'./origins.json',choices:'./choices.json',clips}
