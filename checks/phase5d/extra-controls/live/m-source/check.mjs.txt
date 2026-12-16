// Full handoff gate. Synthetic on-canvas promise check is separate from the six rule comparisons.
if(!process.argv.includes('--strict'))process.argv.push('--strict')
await import('./guide.mjs')
await import('./integrate.mjs')

