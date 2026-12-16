// Body coordinates in metres, -Z forward. Each detachable panel has its own
// centre of mass, collision envelope and mass. Dual tyres share a hub.
const hubs=(x,r,z1,z2,z3)=>[[-x,z1,r],[x,z1,r],...(z3==null?[[-x,z2,r],[x,z2,r]]:[[-.924,z2,r],[.924,z2,r],[-.924,z3,r],[.924,z3,r]])]
export const garage=[
 {name:'溜背跑车',key:'coupe',kg:1425,w:1.99,l:4.86,h:1.34,cg:.56,power:1.05,turn:.596,pace:1,gear:1,grip:1,stiff:1,brakes:1,armour:1,
 hubs:hubs(.845,.36,-1.43,1.43),cab:[1.462,.51,1.77,.258],sill:.19,deck:.84,
 parts:[[[0,.452,-2.36],[1.95,.14,.18],16],[[0,.442,2.36],[1.95,.15,.18],16],[[0,.874,-1.49],[1.38,.10,1.58],21],[[0,.934,1.989],[1.42,.10,.70],14]]},
 {name:'长斗皮卡',key:'pickup',kg:1930,w:2.08,l:5.34,h:1.87,cg:.692,power:.985,turn:.632,pace:.978,gear:.91,grip:1.02,stiff:.9,brakes:.91,armour:1.24,
 hubs:hubs(.878,.415,-1.61,1.61),cab:[1.81,.75,1.61,-.264],sill:.262,deck:1.138,
 parts:[[[0,.516,-2.554],[2.044,.204,.246],24],[[0,.493,2.554],[2.044,.21,.246],26],[[0,1.201,-1.731],[1.536,.142,1.517],27],[[0,.998,2.517],[1.819,.598,.138],32]]},
 {name:'短鼻面包车',key:'van',kg:2140,w:2.04,l:4.98,h:2.23,cg:.764,power:.925,turn:.622,pace:.945,gear:.86,grip:.976,stiff:.91,brakes:.88,armour:1.19,
 hubs:hubs(.85,.385,-1.52,1.52),cab:[1.918,1.16,4.04,.321],sill:.199,deck:1.1,
 parts:[[[0,.464,-2.385],[2.05,.191,.21],21],[[0,.464,2.385],[2.05,.191,.21],21],[[0,1.065,-2.075],[1.472,.155,.535],18],[[.401,1.207,2.305],[.794,1.399,.188],32]]},
 {name:'三轴牵引车',key:'tractor',kg:5650,w:2.48,l:6.64,h:2.95,cg:.994,power:.846,turn:.709,pace:.895,gear:.59,grip:.987,stiff:1.23,brakes:.79,armour:2.55,
 hubs:hubs(1.02,.51,-2.17,.97,2.23),cab:[1.94,1.39,1.57,-.415],sill:.308,deck:1.57,
 parts:[[[0,.521,-3.209],[2.46,.356,.222],61],[[0,.619,3.218],[2.39,.304,.204],49],[[0,1.49,-2.124],[1.35,.754,1.944],65],[[0,2.779,-1.097],[2.01,.188,.394],14]]}
]
// Driven-wheel reduction includes the final drive. Torque is in N m at
// the crank, steering response in s^-1, brake capacity in m/s² on dry dirt.
// Short-travel coupe, unloaded pickup, forward-control van and diesel tractor.
const drivetrains=[
 {ratios:[16.4,11.62,8.29,5.78],torque:353,idle:940,shiftAt:5780,limit:6800,peak:3620,delay:.124,rack:10.9,pedal:15,stop:12.6,bias:.615,split:.417,rollBar:4600,bump:1,rebound:1.08,corner:[9.55,10.3],trail:.22,coast:.62},
 {ratios:[17.1,11.93,8.37,5.9],torque:461,idle:820,shiftAt:5060,limit:5800,peak:2590,delay:.174,rack:8.25,pedal:11.6,stop:10.6,bias:.636,split:.395,rollBar:2600,bump:.93,rebound:.978,corner:[9.05,9.15],trail:.32,coast:.76},
 {ratios:[17.6,12.18,8.31,5.53],torque:410,idle:850,shiftAt:4840,limit:5700,peak:2760,delay:.199,rack:7.17,pedal:10.3,stop:10.55,bias:.655,split:.48,rollBar:3480,bump:.962,rebound:1.02,corner:[8.39,10.15],trail:.37,coast:.8},
 {ratios:[14.7,10.5,7.6,5.65,4.35,3.25],torque:1660,idle:720,shiftAt:2500,limit:2950,peak:1410,delay:.23,rack:5.84,pedal:8.6,stop:9.35,bias:.562,split:.365,rollBar:4650,bump:1.08,rebound:1.15,corner:[8.99,10],trail:.45,coast:1.06}
]
for(const [id,spec] of garage.entries()){
 spec.drive=drivetrains[id]
 spec.scale=[spec.w/1.99,spec.h/1.34,spec.l/4.86]
 spec.wb=spec.hubs.slice(2).reduce((n,h)=>n+h[1],0)/(spec.hubs.length-2)-spec.hubs[0][1]
 spec.front=(spec.wb+spec.hubs[0][1])/spec.wb
}
export const lineup=[0,1,2,0,3,1,0,2]
export const driverNo=['07','32','18','46','85','11','24','63']

