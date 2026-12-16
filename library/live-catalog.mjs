// Keep the published registry immutable for reproduction of earlier deliveries.
import {records as base,stats as original} from './registry.mjs'
import {entries as phase4c} from './volumes/phase4c/entries.mjs'

import {entries as phase4d} from './volumes/phase4d/entries.mjs'

const additions=[...phase4c,...phase4d]
export const records=[...base,...additions]
export const stats={...original,count:records.length,editorial:original.editorial+additions.length,
 tagged:records.filter(g=>g.art?.length&&g.play?.length).length}
