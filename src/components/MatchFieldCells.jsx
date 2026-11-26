import { withCalculatedMatchFields } from '../utils/frontend/calculatedMatchFields.js'
import {
  formatMatchLabel,
  formatNumber,
  formatRange,
  noteText,
  parseCycleAndFuel,
  splitKeywordMatches,
  toNumber,
} from '../utils/frontend/scoutingMetrics.js'

/** Render the configured match-table columns in declaration order. */
export default function MatchFieldCells({ row, fields, page, keyword, included }) {
  if (!fields.length) return null
  const displayRow = fields.some(field => field.calculate) ? withCalculatedMatchFields(row) : row
  const context = { metrics: parseCycleAndFuel(row), matchLabel: formatMatchLabel(row), included }
  return fields.map(field => {
    const raw = field.getValue ? field.getValue(displayRow, context) : displayRow[field.key]
    const numeric = toNumber(raw)
    let value
    if (field.format === 'range') {
      value = formatRange(raw)
    } else if (field.format === 'inclusion') {
      value = (
        <span className={`avg-chip ${raw ? 'avg-chip-on' : 'avg-chip-off'}`}>
          {raw ? 'Included' : 'Omitted'}
        </span>
      )
    } else if (field.format === 'notes') {
      const text = noteText(raw)
      value = text
        ? splitKeywordMatches(text, keyword).map((part, index) =>
            part.match ? (
              <mark key={index} className="keyword-mark">
                {part.text}
              </mark>
            ) : (
              part.text
            ),
          )
        : page === 'offense' && context.metrics.paintedLocationMap
          ? 'Shooting zone mapped'
          : '—'
    } else if (['int', 'number', 'bool'].includes(field.type)) {
      value =
        numeric == null
          ? '—'
          : field.type === 'bool'
            ? numeric > 0
              ? 'Yes'
              : 'No'
            : formatNumber(numeric, field.type === 'int' ? 0 : 2)
    } else {
      value = raw == null ? '—' : String(raw)
    }
    const className = [
      field.className,
      page === 'defense' && field.highlightPositive && numeric > 0 ? 'rating-hot' : null,
    ]
      .filter(Boolean)
      .join(' ')
    return (
      <td key={field.key} className={className || undefined}>
        {value}
      </td>
    )
  })
}
