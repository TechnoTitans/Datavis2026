import {
  CALCULATED_MATCH_FIELDS,
  MATCH_DISPLAY_FIELDS,
} from '../../constants/matchDisplayConfig.js'
import { getRowNumber, parseCycleAndFuel, toNumber } from './scoutingMetrics.js'

/** Return a display copy; never change the stored/scanned record. */
export function withCalculatedMatchFields(row, fields = CALCULATED_MATCH_FIELDS) {
  if (!fields.length) return row
  const inputs = { ...row }
  for (const field of MATCH_DISPLAY_FIELDS) {
    if (field.type === 'int' || field.type === 'bool') {
      const value =
        field.key === 'Cycle Count' ? parseCycleAndFuel(row).cycleCount : getRowNumber(row, [field.key])
      inputs[field.key] = field.type === 'bool' && value != null ? value > 0 : value
    }
  }
  const result = { ...row }
  for (const field of fields) {
    const raw = field.calculate(inputs)
    const numeric = toNumber(raw)
    const value = ['int', 'number'].includes(field.type)
      ? numeric
      : field.type === 'bool'
        ? numeric == null
          ? null
          : numeric > 0
        : (raw ?? null)
    inputs[field.key] = value
    result[field.key] = value
  }
  return result
}
