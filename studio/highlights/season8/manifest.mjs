// 造场出品 · 本地素材。主站入口由上层片库管理。
import {creators,posts} from './catalog.mjs'
export {creators,posts}
export const season={base:'./season8/',creators,posts}
export const cuts={
  "clip-65": [
    "survive",
    "pulse",
    38,
    364,
    224,
    250
  ],
  "clip-66": [
    "sport",
    "sweep",
    138,
    480,
    428,
    266
  ],
  "clip-67": [
    "logic",
    "pulse",
    190,
    512,
    416,
    344
  ],
  "clip-68": [
    "jump",
    "sweep",
    8,
    230,
    188,
    144
  ],
  "clip-69": [
    "pulse",
    "sweep",
    298,
    760,
    744,
    660
  ],
  "clip-70": [
    "duel",
    "switch",
    750,
    1158,
    1118,
    1040
  ]
}
export const clips=[
  {
    "id": "clip-65",
    "author": "chase",
    "caption": "盾牌刚碎，左边又送来一面续命的",
    "challenge": "只剩一颗心，向左闪避一次，继续往左拿第二面盾。",
    "prompt": "朝左闪一次，然后一直往左。",
    "main": "往左闪一下",
    "other": "只往左跑",
    "result": "第二面盾挡下追兵，一颗心保住了。",
    "alternative": "差一点够到盾，追兵先到了。",
    "tag": "盾牌接力",
    "name": "逐光",
    "button": "闪避",
    "engine": "survive",
    "pattern": "pulse",
    "config": {
      "engine": "survive",
      "pattern": "pulse",
      "world": "neon",
      "feel": "flow",
      "difficulty": "hard",
      "seed": 42,
      "target": 5
    },
    "sourceKeys": [
      "survive.pulse",
      "neon.base",
      "flow.standard"
    ],
    "video": "./reels/clip-65.mp4",
    "poster": "./reels/clip-65.jpg",
    "firstTick": 38,
    "lastTick": 364,
    "frames": 164,
    "duration": 5.466666666666667,
    "hero": {
      "tick": 224,
      "frame": 93,
      "seconds": 3.1,
      "seek": 3.1166666666666667,
      "image": "./stills/clip-65.png"
    },
    "handoff": {
      "tick": 250,
      "frame": 106,
      "seconds": 3.533333333333333,
      "seek": 3.55,
      "image": "./stills/clip-65-play.png",
      "prompt": "朝左闪一次，然后一直往左。"
    },
    "topic": "盾牌接力",
    "recipe": {
      "version": 1,
      "ids": [
        "steam-1942280",
        "steam-1139900",
        "G7"
      ],
      "options": {
        "difficulty": "hard",
        "seed": 42,
        "target": 5,
        "picks": [
          "survive.pulse",
          "neon.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-66",
    "author": "court",
    "caption": "蓄力条冲过头了，嘿，它还往回走",
    "challenge": "瞄准右侧后按住蓄力，等指针折返绿区再松手。",
    "prompt": "已经瞄好。按住，让指针折回来再放。",
    "main": "回到绿区再松",
    "other": "蓄满就松",
    "result": "这次绕过人墙，球从右侧进了。",
    "alternative": "力气太大，球越过横梁。",
    "tag": "回头球",
    "name": "弧线球",
    "button": "蓄力",
    "engine": "sport",
    "pattern": "sweep",
    "config": {
      "engine": "sport",
      "pattern": "sweep",
      "world": "ink",
      "feel": "snap",
      "difficulty": "normal",
      "seed": 42,
      "target": 5
    },
    "sourceKeys": [
      "sport.sweep",
      "ink.base",
      "snap.standard"
    ],
    "video": "./reels/clip-66.mp4",
    "poster": "./reels/clip-66.jpg",
    "firstTick": 138,
    "lastTick": 480,
    "frames": 172,
    "duration": 5.733333333333333,
    "hero": {
      "tick": 428,
      "frame": 145,
      "seconds": 4.833333333333333,
      "seek": 4.85,
      "image": "./stills/clip-66.png"
    },
    "handoff": {
      "tick": 266,
      "frame": 64,
      "seconds": 2.1333333333333333,
      "seek": 2.15,
      "image": "./stills/clip-66-play.png",
      "prompt": "已经瞄好。按住，让指针折回来再放。"
    },
    "topic": "回头球",
    "recipe": {
      "version": 1,
      "ids": [
        "east-efootball",
        "E5",
        "A1"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 42,
        "target": 5,
        "picks": [
          "sport.sweep",
          "ink.base",
          "snap.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-67",
    "author": "move",
    "caption": "滑错了还想滑回去？这步能退货",
    "challenge": "轻按撤销，依次往上、左、上滑，留最后一步向右。",
    "prompt": "先轻按撤销，再滑上、左、上、右。",
    "main": "撤销再往上",
    "other": "往左滑回去",
    "result": "第四盏亮了，还能向右滑一步点亮最后一盏。",
    "alternative": "同样亮了四盏，步数先用光了。",
    "tag": "作者改编",
    "name": "冰面滑行",
    "button": "撤销",
    "engine": "logic",
    "pattern": "pulse",
    "config": {
      "engine": "logic",
      "pattern": "pulse",
      "world": "alpine",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 42,
      "target": 5
    },
    "sourceKeys": [
      "~logic.pulse",
      "alpine.base",
      "flow.standard"
    ],
    "video": "./reels/clip-67.mp4",
    "poster": "./reels/clip-67.jpg",
    "firstTick": 190,
    "lastTick": 512,
    "frames": 162,
    "duration": 5.4,
    "hero": {
      "tick": 416,
      "frame": 113,
      "seconds": 3.7666666666666666,
      "seek": 3.783333333333333,
      "image": "./stills/clip-67.png"
    },
    "handoff": {
      "tick": 344,
      "frame": 77,
      "seconds": 2.566666666666667,
      "seek": 2.5833333333333335,
      "image": "./stills/clip-67-play.png",
      "prompt": "先轻按撤销，再滑上、左、上、右。"
    },
    "topic": "退一步",
    "recipe": {
      "version": 1,
      "ids": [
        "C1",
        "steam-892970",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 42,
        "target": 5,
        "picks": [
          "~logic.pulse",
          "alpine.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 作者改编。编辑部自行选择玩法，不代表参考作品的原有规则。"
  },
  {
    "id": "clip-68",
    "author": "steps",
    "caption": "都跑出去了，脚底下居然还能借个力",
    "challenge": "踩空就立刻补跳，先别按方向，落稳再往右摘星。",
    "prompt": "马上按跳，落到边上再向右走。",
    "main": "踩空马上跳",
    "other": "再等一小下",
    "result": "脚尖搭上台边，往右走拿到第三颗星。",
    "alternative": "就晚了那么一下，跳不起来了。",
    "tag": "半空借力",
    "name": "云端信使",
    "button": "跳跃",
    "engine": "jump",
    "pattern": "sweep",
    "config": {
      "engine": "jump",
      "pattern": "sweep",
      "world": "dusk",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 42,
      "target": 5
    },
    "sourceKeys": [
      "jump.sweep",
      "dusk.base",
      "flow.standard"
    ],
    "video": "./reels/clip-68.mp4",
    "poster": "./reels/clip-68.jpg",
    "firstTick": 8,
    "lastTick": 230,
    "frames": 112,
    "duration": 3.7333333333333334,
    "hero": {
      "tick": 188,
      "frame": 90,
      "seconds": 3,
      "seek": 3.0166666666666666,
      "image": "./stills/clip-68.png"
    },
    "handoff": {
      "tick": 144,
      "frame": 68,
      "seconds": 2.2666666666666666,
      "seek": 2.283333333333333,
      "image": "./stills/clip-68-play.png",
      "prompt": "马上按跳，落到边上再向右走。"
    },
    "topic": "半空借力",
    "recipe": {
      "version": 1,
      "ids": [
        "steam-683320",
        "F2",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 42,
        "target": 5,
        "picks": [
          "jump.sweep",
          "dusk.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-69",
    "author": "rhythm",
    "caption": "这条长音松早了，最后一格就得跟着走",
    "challenge": "音符头到圈就按住，等尾环进圈再松，凑满四连。",
    "prompt": "等头进圈再按住，尾环到圈才松。",
    "main": "尾环到了再松",
    "other": "中途就松手",
    "result": "四连正好补回一格，还多拿一分。",
    "alternative": "尾环还没到，最后一格耗光。",
    "tag": "作者改编",
    "name": "星潮乐章",
    "button": "长按",
    "engine": "pulse",
    "pattern": "sweep",
    "config": {
      "engine": "pulse",
      "pattern": "sweep",
      "world": "neon",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 42,
      "target": 5
    },
    "sourceKeys": [
      "~pulse.sweep",
      "neon.base",
      "flow.standard"
    ],
    "video": "./reels/clip-69.mp4",
    "poster": "./reels/clip-69.jpg",
    "firstTick": 298,
    "lastTick": 760,
    "frames": 232,
    "duration": 7.733333333333333,
    "hero": {
      "tick": 744,
      "frame": 223,
      "seconds": 7.433333333333334,
      "seek": 7.45,
      "image": "./stills/clip-69.png"
    },
    "handoff": {
      "tick": 660,
      "frame": 181,
      "seconds": 6.033333333333333,
      "seek": 6.05,
      "image": "./stills/clip-69-play.png",
      "prompt": "等头进圈再按住，尾环到圈才松。"
    },
    "topic": "别松手",
    "recipe": {
      "version": 1,
      "ids": [
        "east-muse-dash",
        "steam-1139900",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 42,
        "target": 5,
        "picks": [
          "~pulse.sweep",
          "neon.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 作者改编。编辑部自行选择玩法，不代表参考作品的原有规则。"
  },
  {
    "id": "clip-70",
    "author": "beat",
    "caption": "往左连跳两格，手指差点忘了还有右键",
    "challenge": "最后一颗心，先按右转身，圈亮时按回弹。",
    "prompt": "已经站稳了。先按右，再等亮圈回弹。",
    "main": "转右再回弹",
    "other": "继续朝左弹",
    "result": "方向改对，星铃弹回去拿下第二分。",
    "alternative": "时机一样，方向错了，最后一颗心没了。",
    "tag": "紧急掉头",
    "name": "星铃回弹",
    "button": "回弹",
    "engine": "duel",
    "pattern": "switch",
    "config": {
      "engine": "duel",
      "pattern": "switch",
      "world": "dusk",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 42,
      "target": 5
    },
    "sourceKeys": [
      "duel.switch",
      "dusk.base",
      "flow.standard"
    ],
    "video": "./reels/clip-70.mp4",
    "poster": "./reels/clip-70.jpg",
    "firstTick": 750,
    "lastTick": 1158,
    "frames": 205,
    "duration": 6.833333333333333,
    "hero": {
      "tick": 1118,
      "frame": 184,
      "seconds": 6.133333333333334,
      "seek": 6.15,
      "image": "./stills/clip-70.png"
    },
    "handoff": {
      "tick": 1040,
      "frame": 145,
      "seconds": 4.833333333333333,
      "seek": 4.85,
      "image": "./stills/clip-70-play.png",
      "prompt": "已经站稳了。先按右，再等亮圈回弹。"
    },
    "topic": "紧急掉头",
    "recipe": {
      "version": 1,
      "ids": [
        "console-arms",
        "F2",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 42,
        "target": 5,
        "picks": [
          "duel.switch",
          "dusk.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  }
]
export const manifest={credit:'造场出品',synthetic:true,humanEvidence:false,width:1280,height:720,fps:30,hz:60,
  timeline:'./timeline.json',recipes:'./recipes.json',origins:'./origins.json',choices:'./choices.json',clips}
