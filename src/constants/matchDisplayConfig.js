import { MATCH_FIELDS } from './matchSchema.js'
import { formatNumber, formatRange } from '../utils/frontend/scoutingMetrics.js'

// Summary searches literal words/phrases; list spelling and word-form variants explicitly.
// An empty list disables keyword matching for that page.
export const SUMMARY_KEYWORDS = {
  offense: ['ferry', 'ferries', 'ferrying'],
  defense: ['defense', 'defence', 'pin', 'pins', 'steal', 'steals', 'block', 'blocks', 'ram', 'rams'],
}

// Shared visuals for the compact defense indicators; each field can override them.
const defenseIndicator = getAction => ({
  type: 'boolean', width: '1/3', height: 'compact',
  getValue: summary => {
    const action = getAction(summary)
    return action?.matches > 0 ? action.didCount : null
  },
  caption: summary => {
    const action = getAction(summary)
    if (!action?.matches) return 'No recorded data'
    const detail = summary.binary || action.key === 'penalties'
      ? `${formatNumber(action.didCount / action.matches * 100, 0)}%`
      : `avg ${formatNumber(action.average)}`
    return `${action.didCount}/${action.matches} matches · ${detail}`
  },
})

/**
 * All DataVis configuration lives in FIELDS_DISPLAYED.
 * Stored-field entries reference matchSchema.js by key and inherit their types.
 * Calculated entries use a new key plus type and calculate: row => value.
 * Calculations read normalized values by schema key; missing numbers are null.
 * Return null for unavailable results. Calculations may use earlier calculated
 * entries in declaration order. They never enter Data, QR, CSV, or uploads.
 *
 * label overrides a heading. rankings enables numeric/boolean averages and maxima
 * (unavailable values count as zero). offense / defense select match-table columns.
 * Declaration order controls column order. getValue(row, context) overrides the
 * displayed value; format and className control presentation only.
 * summary opts a field into summary boxes on its enabled offense/defense pages.
 * summary supports label, width ('1', '1/2', '1/3'), height ('regular', 'compact'),
 * type ('value', 'boolean'), contrast, suffix, title, progress, and caption.
 * getValue receives the page's calculated summary; caption/suffix/progress/title
 * may also be functions of that summary. order overrides declaration order.
 * Omitted flags are off. Specialized calculations still read schema fields directly.
 */
const FIELDS_DISPLAYED = {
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
    label: 'Cycles',
    summary: { label: 'Avg cycles', width: '1/3', getValue: summary => formatNumber(summary.cycleAvg) },
    rankings: true,
    offense: true,
    getValue: (_row, context) => context.metrics.cycleCount,
  },
  Tier: {
    summary: {
      label: 'Avg tier', width: '1/3',
      getValue: summary => formatNumber(summary.tierAvg),
      caption: summary => `Fuel range: ${formatRange(summary.fuelRange)}`,
    },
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
    summary: {
      label: 'Avg optimistic score', width: '1/3', contrast: true,
      getValue: summary => formatRange(summary.optimisticRange),
    },
    offense: true,
    format: 'range',
    getValue: (_row, context) => context.metrics.optimisticRange,
  },
  Pins: {
    summary: defenseIndicator(summary => summary.actions.find(action => action.columns.includes('Pins'))),
    label: 'Pin',
    rankings: true,
    defense: true,
    highlightPositive: true,
  },
  Steals: {
    summary: defenseIndicator(summary => summary.actions.find(action => action.columns.includes('Steals'))),
    label: 'Steal',
    rankings: true,
    defense: true,
    highlightPositive: true,
  },
  Blocks: {
    summary: defenseIndicator(summary => summary.actions.find(action => action.columns.includes('Blocks'))),
    label: 'Block',
    rankings: true,
    defense: true,
    highlightPositive: true,
  },
  Rams: {
    summary: defenseIndicator(summary => summary.actions.find(action => action.columns.includes('Rams'))),
    label: 'Ram',
    rankings: true,
    defense: true,
    highlightPositive: true,
  },
  'Defense Rating': {
    summary: {
      label: 'General defense rating', width: '1', order: -1,
      getValue: summary => formatNumber(summary.generalAverage),
      suffix: summary => `/ ${summary.scale}`,
      progress: summary => summary.generalAverage == null ? 0 : summary.generalAverage / summary.scale * 100,
      caption: summary => `Average Defense Rating from ${summary.includedCount} matches where they played defense. ${summary.excludedCount} matches omitted.`,
    },
    label: 'Stars',
    rankings: true,
    defense: true,
    highlightPositive: true,
  },
  'Bump?': { rankings: true },
  'Trench?': { rankings: true },
  'Penalties?': {
    summary: defenseIndicator(summary => summary.penalties),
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
  ...FIELDS_DISPLAYED[field.key],
}))

// Derived lists for consumers; edit FIELDS_DISPLAYED above to configure either kind.
export const CALCULATED_MATCH_FIELDS = Object.entries(FIELDS_DISPLAYED)
  .filter(([, field]) => typeof field.calculate === 'function')
  .map(([key, field]) => ({ key, ...field }))

const TABLE_FIELDS = Object.entries(FIELDS_DISPLAYED).map(([key, field]) => ({
  ...MATCH_FIELDS.find(stored => stored.key === key),
  key,
  ...field,
}))

export const getMatchDisplayFields = (page, fields = TABLE_FIELDS) =>
  fields.filter(field => field[page] === true)

/** Resolve box visuals and values using the same page flags as the match table. */
export function getSummaryItems(page, summary, fields = TABLE_FIELDS) {
  return getMatchDisplayFields(page, fields)
    .filter(field => field.summary)
    .sort((a, b) => (a.summary.order ?? 0) - (b.summary.order ?? 0))
    .map(field => {
      const { getValue, order: _order, ...visuals } = field.summary
      return {
        id: field.key,
        label: field.label || field.key,
        ...Object.fromEntries(Object.entries(visuals).map(([key, value]) => [
          key, typeof value === 'function' ? value(summary) : value,
        ])),
        value: getValue(summary),
      }
    })
}

export function getSummaryCaption(page, summary, { locationMapOnly = false } = {}) {
  if (page !== 'offense') return null
  const explanation = summary.optimisticRange
    ? 'Optimistic score = cycles × tier point range (T1: 0–20, T2: 21–40, T3: 41–60), averaged across matches.'
    : 'No cycle or tier values recorded yet.'
  return locationMapOnly
    ? `${explanation} Some matches only have a painted shooting zone, so those are counted as shooting but not as cycle/fuel totals.`
    : explanation
}
