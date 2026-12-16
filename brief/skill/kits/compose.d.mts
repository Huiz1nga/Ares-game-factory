export function configure(recipe:unknown,html:string,patch?:Record<string,string>):string
export function variants(recipe:unknown):Record<string,string>[]
export function validateRecipe<T>(recipe:T):T
export function normalize(recipe:unknown,patch?:Record<string,string>):Record<string,string>
