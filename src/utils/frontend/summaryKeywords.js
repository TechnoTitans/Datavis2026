import { formatMatchLabel, noteText, teamsFromQualRow } from './scoutingMetrics.js'

/** Adapt scouting and qual records to the generic notes accepted by Summary. */
export function getSummaryNotes(matchRows = [], qualRows = []) {
  return [
    ...matchRows.map((row, index) => ({
      id: `scout:${row['Scouting ID'] ?? index}`,
      label: `${formatMatchLabel(row)} · Scouting`,
      text: noteText(row.Notes),
    })),
    ...qualRows.flatMap((row, index) => ['defense', 'strategies', 'misc'].map(field => ({
      id: `qual:${row.id ?? index}:${field}`,
      label: `${row.match || 'Qual'} · ${field}`,
      text: noteText(row[field]),
      teams: teamsFromQualRow(row),
    }))),
  ].filter(note => note.text)
}

/** Literal words/phrases, never executable regular expressions. One result per note. */
export function findSummaryKeywordMatches(notes, keywords, team) {
  const terms = [...new Set((Array.isArray(keywords) ? keywords : [keywords])
    .map(value => String(value ?? '').trim().toLowerCase()).filter(Boolean))]
  const patterns = terms.map(term => ({
    term,
    pattern: new RegExp(`(^|[^\\p{L}\\p{N}_])${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|[^\\p{L}\\p{N}_])`, 'iu'),
  }))
  return notes.flatMap(note => {
    const matched = new Set()
    const lines = String(note.text ?? '').split(/\r?\n/).filter(line => {
      // Qual notes may discuss several teams; don't attribute another team's line here.
      const mentioned = (line.match(/\b\d+\b/g) || []).filter(number => note.teams?.includes(number))
      if (team != null && mentioned.length && !mentioned.includes(String(team))) return false
      const hits = patterns.filter(({ pattern }) => pattern.test(line))
      hits.forEach(({ term }) => matched.add(term))
      return hits.length > 0
    })
    return lines.length ? [{ ...note, text: lines.join('\n').trim(), keywords: [...matched] }] : []
  })
}
