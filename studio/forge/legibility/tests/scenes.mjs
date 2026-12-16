export const engines=['deck','logic','merge','expedition','traverse','collect','tactics','circuit','survive']
export const patterns=['sweep','switch','pulse']
export const dim=['#0c1d39','#3b4155','#cec4ac',22,8,37,-6]
export const modes=[null,'mono','deep','noir']
export function config(engine,pattern,look='mono',world='neon',extra={}){
  return {engine,pattern,look,world,seed:335,feel:'flow',target:5,difficulty:'normal',...(look==='deep'||look==='noir'?{grade:dim}:{}),...extra}
}
