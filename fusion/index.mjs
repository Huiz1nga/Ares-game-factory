import { games } from '../library/catalog.mjs';
import { compileWithCatalog } from './core.mjs';

export function compile(input) {
  return compileWithCatalog(input, games);
}
