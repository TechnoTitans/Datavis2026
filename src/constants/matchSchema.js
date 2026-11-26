/**
 * Scanned/stored match data contract. Keep MATCH_FIELDS in QR payload order:
 * team number, match number, then one line per field.
 * Notes must stay last and may contain additional lines.
 * Types: string, nullable text, int, bool.
 * DataVis roles, labels, page visibility, and calculations live separately in
 * matchDisplayConfig.js and never change this positional format.
 */
export const EVENT_CODE = 'GACMP'

export const MATCH_FIELDS = [
  { key: 'No Show', type: 'bool' },
  { key: 'Scouter Name', type: 'string' },
  { key: 'Position', type: 'string' },
  { key: 'Auto Path', type: 'nullable' },
  { key: 'Cycle Count', type: 'int' },
  { key: 'Tier', type: 'int' },
  { key: 'Pins', type: 'int' },
  { key: 'Steals', type: 'int' },
  { key: 'Blocks', type: 'int' },
  { key: 'Rams', type: 'int' },
  { key: 'Defense Rating', type: 'int' },
  { key: 'Endgame Climb', type: 'string' },
  { key: 'Bump?', type: 'bool' },
  { key: 'Trench?', type: 'bool' },
  { key: 'Penalties?', type: 'bool' },
  { key: 'Broke Down?', type: 'bool' },
  { key: 'Notes', type: 'string' },
]

export const MATCH_COLUMN_KEYS = [
  'Scouting ID',
  ...MATCH_FIELDS.map(field => field.key),
  'Use Data',
]

export const QR_LINE_COUNT = 2 + MATCH_FIELDS.length
