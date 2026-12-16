// The physical screen is not a recipe field. Re-evaluate on the recipient's
// device. The drawing primitive stays deterministic for recording a clip.
export function questScreen(){
  const matches=s=>typeof globalThis.matchMedia==='function'&&globalThis.matchMedia(s).matches
  return {still:matches('(prefers-reduced-motion: reduce)'),quality:matches('(max-width: 640px)')?'low':'normal'}
}
