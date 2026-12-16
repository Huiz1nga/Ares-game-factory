export type Concept={genre:string;question:string;options:string[];gap:string}
export function conceptFor(text:string): Concept|undefined
export function intentWeight(q:string, slug:string, keywords:string[]):number
export function ideaGaps(idea:string, slug:string):string[]
