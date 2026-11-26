import { MATCH_FIELDS } from './matchSchema.js'

/**
 * All DataVis configuration lives in FIELD_DISPLAY.
 * Stored-field entries reference matchSchema.js by key and inherit their types.
 * Calculated entries use a new key plus type and calculate: row => value.
 * Calculations read normalized values by schema key; missing numbers are null.
 * Return null for unavailable results. Calculations may use earlier calculated
 * entries in declaration order. They never enter Data, QR, CSV, or uploads.
 *
 * role identifies cycles, defense-action, defense-rating, or penalties to metrics.
 * label overrides a heading. rankings enables numeric/boolean averages and maxima
 * (unavailable values count as zero). offense / defense select match-table columns.
 * Declaration order controls column order. getValue(row, context) overrides the
 * displayed value; format and className control presentation only.
 * Omitted flags are off. Existing specialized summaries still use role metadata.
 */
const FIELD_DISPLAY = {
  'Scouting ID': {
    label: 'Match',
    offense: true,
    defense: true,
    className: 'sticky-column',
    getValue: (_row, context) => context.matchLabel,
  },
  'Scouter Name': {
    label: 'Scouter',
    offense: true,
    defense: true,
    getValue: row => row['Scouter Name'] || row._scouterName || null,
  },
  'Cycle Count': {
    role: 'cycles',
    label: 'Cycles',
    rankings: true,
    offense: true,
    getValue: (_row, context) => context.metrics.cycleCount,
  },
  Tier: {
    rankings: true,
    offense: true,
    getValue: (_row, context) => context.metrics.tier,
  },
  'Fuel range': {
    offense: true,
    format: 'range',
    getValue: (_row, context) => context.metrics.fuelRange,
  },
  Optimistic: {
    offense: true,
    format: 'range',
    getValue: (_row, context) => context.metrics.optimisticRange,
  },
  Pins: {
    role: 'defense-action',
    label: 'Pin',
    rankings: true,
    defense: true,
    highlightPositive: true,
  },
  Steals: {
    role: 'defense-action',
    label: 'Steal',
    rankings: true,
    defense: true,
    highlightPositive: true,
  },
  Blocks: {
    role: 'defense-action',
    label: 'Block',
    rankings: true,
    defense: true,
    highlightPositive: true,
  },
  Rams: {
    role: 'defense-action',
    label: 'Ram',
    rankings: true,
    defense: true,
    highlightPositive: true,
  },
  'Defense Rating': {
    role: 'defense-rating',
    label: 'Stars',
    rankings: true,
    defense: true,
    highlightPositive: true,
  },
  'Bump?': { rankings: true },
  'Trench?': { rankings: true },
  'Penalties?': {
    role: 'penalties',
    label: 'Penalties',
    rankings: true,
    defense: true,
    highlightPositive: true,
  },
  'Broke Down?': { rankings: true },
  'In avg': {
    defense: true,
    format: 'inclusion',
    getValue: (_row, context) => context.included,
  },
  'Estimated Points': {
    type: 'int',
    offense: true,
    rankings: true,
    calculate: row => {
      const cycles = row['Cycle Count']
      const tier = row.Tier
      return cycles != null && cycles >= 0 && [1, 2, 3].includes(tier) ? 20 * tier * cycles : null
    },
  },
  Notes: { offense: true, defense: true, format: 'notes', className: 'wrap-cell' },
}

export const MATCH_DISPLAY_FIELDS = MATCH_FIELDS.map(field => ({
  ...field,
  ...FIELD_DISPLAY[field.key],
}))

// Derived lists for consumers; edit FIELD_DISPLAY above to configure either kind.
export const CALCULATED_MATCH_FIELDS = Object.entries(FIELD_DISPLAY)
  .filter(([, field]) => typeof field.calculate === 'function')
  .map(([key, field]) => ({ key, ...field }))

const TABLE_FIELDS = Object.entries(FIELD_DISPLAY).map(([key, field]) => ({
  ...MATCH_FIELDS.find(stored => stored.key === key),
  key,
  ...field,
}))

export const getMatchDisplayFields = (page, fields = TABLE_FIELDS) =>
  fields.filter(field => field[page] === true)

export const DEFENSE_ACTIONS = MATCH_DISPLAY_FIELDS.filter(
  field => field.role === 'defense-action',
).map(field => ({
  key: (field.label || field.key).toLowerCase(),
  label: field.label || field.key,
  columns: [field.key],
}))

export const DEFENSE_RATING_COLUMNS = MATCH_DISPLAY_FIELDS.filter(
  field => field.role === 'defense-rating',
).map(field => field.key)

export const CYCLE_COLUMNS = MATCH_DISPLAY_FIELDS.filter(field => field.role === 'cycles').map(
  field => field.key,
)

export const PENALTY_COLUMNS = MATCH_DISPLAY_FIELDS.filter(field => field.role === 'penalties').map(
  field => field.key,
)
