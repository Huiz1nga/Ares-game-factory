// 每段输入为 [掩码,60 Hz 步数]，左、右、上、下、动作分别是 1、2、4、8、16。0 表示松手。
// cut 按原局步号给出切入、接手、精彩帧、剪出。lead 精确到接手，后两段以接手为零点。
const tap=(period,...keys)=>keys.flatMap(k=>[[k,4],[0,period-4]])
const route=(key,delay=42)=>[[0,delay],...tap(36,key),...tap(72,16)]
const trail=[[2,36],[16,4],[2,54],[16,4],[2,200]]
const team=(key,jump=24)=>[[0,42],...tap(24,key),...tap(16,16),[2,jump],[16,4],[2,60],[16,4],[2,90-jump]]
const card=(key,delay=46)=>[[0,delay],...tap(36,key),...tap(88,16)]
export const tapes=[
  {lead:[[0,24],...tap(32,1),...tap(48,16),...tap(36,2),...tap(40,16)],
    main:route(1),other:route(2),cut:[8,180,288,330]},
  {lead:[...tap(24,2,16),...trail,...tap(24,16,1,16,1,16),...trail,[0,36],...tap(24,16,2,16,2),...tap(36,2)],
    main:team(2),other:team(1),cut:[698,932,1108,1172]},
  {lead:tap(30,2,16,1,16,2,16,1,16,2,16),
    main:card(1),other:card(2),cut:[126,300,422,470]}
]
export const timing={
  deduce:[1,100,n=>route(1,n)],
  quest:[22,36,n=>team(2,n)],
  deck:[1,110,n=>card(1,n)]
}
