// A close foreground stays with the game. One backdrop at most, always below the pieces.
import {worldLayer} from './landmarks/index.mjs'
import {worldLayer as secondary} from './landmarks-plus/index.mjs'
import {worldLayer as horizon} from './horizons/index.mjs'
import {vistaFor} from './vista/index.mjs'
export function placesFor(config,layered=true){
  if(!layered)return null
  // The old illustrated terraces provide a more legible edge for the tactics board.
  const distance=layered===true&&horizon(config)
  if(distance)return distance
  const landscape=layered!=='legacy'&&config.engine!=='tactics'?worldLayer(config):null
  return landscape||(layered!=='legacy'&&secondary(config))||vistaFor(config)
}
