type Item = {recipe:{slug:string;kit:string;title:string};releases:unknown[]}
export function matchStarters<T extends Item>(text:string,editions:T[]):T[]
export function starterChoice(text:string,item:Item,level?:string):number
export function starterGaps(text:string,kit:string):string[]
