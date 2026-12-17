import { useMemo } from 'react'
import { findSummaryKeywordMatches } from '../utils/frontend/summaryKeywords.js'
import '../styles/summary.css'

const EMPTY = []

const WIDTHS = { 1: 6, '1/2': 3, '1/3': 2 }

function booleanState(value) {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const text = value.trim().toLowerCase()
    if (text === 'true') return true
    if (text === 'false') return false
    if (!text) return null
    value = Number(text)
  }
  return typeof value === 'number' && Number.isFinite(value) ? value !== 0 : null
}

/**
 * Items render in array order, wrapping when the next box won't fit.
 * Each item: id, label, value (renderable content), width ('1', '1/2', '1/3'),
 * type ('value' or 'boolean'), caption, contrast, suffix, title, and optional
 * progress (0–100). height: 'compact' reduces padding and type size (default: 'regular').
 * Boolean values accept booleans or numbers: nonzero is green, zero is red.
 * Numeric strings are supported; missing/invalid values show a neutral “—”.
 * Boolean status colors take precedence over contrast.
 * yesLabel/noLabel customize boolean text. Boxes stack on narrow screens.
 * caption below the grid is optional; label names the group for accessibility.
 * keywords: literal word/phrase string or array. notes: [{ id, label, text, teams? }].
 * team optionally scopes multi-team note lines; keywordsLoading shows pending results.
 */
export default function Summary({ items = EMPTY, label = 'Summary', caption, keywords = EMPTY, notes = EMPTY, team, keywordsLoading = false }) {
  const matches = useMemo(() => findSummaryKeywordMatches(notes, keywords, team), [notes, keywords, team])
  const hasKeywords = (Array.isArray(keywords) ? keywords : [keywords]).some(keyword => String(keyword ?? '').trim())
  return (
    <div className="summary" role="group" aria-label={label}>
      <div className="summary-grid">
        {items.map(item => {
          const boolean = item.type === 'boolean'
          const state = boolean ? booleanState(item.value) : null
          const known = state !== null
          const value = boolean
            ? known ? state ? (item.yesLabel ?? 'Yes') : (item.noLabel ?? 'No') : '—'
            : (item.value ?? '—')
          return (
            <div
              key={item.id}
              className={[
                'summary-box',
                item.contrast ? 'summary-box-contrast' : '',
                item.height === 'compact' ? 'summary-box-compact' : '',
                boolean ? 'summary-box-boolean' : '',
                boolean && known ? state ? 'summary-box-yes' : 'summary-box-no' : '',
              ].filter(Boolean).join(' ')}
              style={{ '--summary-span': WIDTHS[item.width] ?? 6 }}
              title={item.title}
            >
              <div className="summary-label">{item.label}</div>
              <div className="summary-value">
                {boolean && (
                  <span className="summary-indicator" aria-hidden="true">
                    {known ? state ? '✓' : '–' : '?'}
                  </span>
                )}
                <span className="summary-answer">{value}</span>
                {item.suffix != null && <span className="summary-suffix">{item.suffix}</span>}
              </div>
              {Number.isFinite(item.progress) && (
                <div className="summary-progress" aria-hidden="true">
                  <span style={{ width: `${Math.max(0, Math.min(100, item.progress))}%` }} />
                </div>
              )}
              {item.caption != null && <div className="summary-caption">{item.caption}</div>}
            </div>
          )
        })}
      </div>
      {caption != null && <div className="summary-footer">{caption}</div>}
      {hasKeywords && (
        <section className="summary-keywords" aria-label="Keyword matches">
          <h5>Keyword matches</h5>
          {keywordsLoading && <p role="status">Loading notes…</p>}
          {matches.length > 0 ? (
            <ul className="summary-note-list">
              {matches.map(note => (
                <li key={note.id}>
                  <div className="summary-note-heading">
                    <strong>{note.label}</strong>
                    <span>{note.keywords.join(', ')}</span>
                  </div>
                  <p>{note.text}</p>
                </li>
              ))}
            </ul>
          ) : !keywordsLoading && <p>No notes mention the configured keywords.</p>}
        </section>
      )}
    </div>
  )
}
