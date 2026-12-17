import { getSummaryNotes } from '../utils/frontend/summaryKeywords.js'
import { useState } from 'react'
import Summary from '../components/Summary.jsx'
import { getSummaryItems, getSummaryCaption, SUMMARY_KEYWORDS } from '../constants/matchDisplayConfig.js'
import { summarizeDefense, summarizeShooter } from '../utils/frontend/scoutingMetrics.js'

const SAMPLE_ROWS = [
  { Notes: 'Ferrying fuel between cycles; strong defense and pins.', 'Cycle Count': 5, Tier: 2, Pins: 2, Steals: 1, Blocks: 0, Rams: 0, 'Defense Rating': 4, 'Penalties?': false },
  { 'Cycle Count': 8, Tier: 3, Pins: 0, Steals: 0, Blocks: 3, Rams: 1, 'Defense Rating': 5, 'Penalties?': true },
  { 'Cycle Count': 3, Tier: 1, Pins: 0, Steals: 0, Blocks: 0, Rams: 0, 'Defense Rating': 0, 'Penalties?': false },
]

const EXAMPLES = {
  sample: { label: 'Sample matches', rows: SAMPLE_ROWS },
  empty: { label: 'No matches', rows: [] },
}

export default function DevTestingPage() {
  const [example, setExample] = useState('sample')
  const rows = EXAMPLES[example].rows
  const offense = summarizeShooter(rows)
  const defense = summarizeDefense(rows)

  return (
    <div className="role-page">
      <h1>Summary preview</h1>
      <p className="role-lead">Preview the layouts configured in matchDisplayConfig.js with sample data.</p>
      <label className="filter-label">
        Example:
        <select className="filter-input" value={example} onChange={event => setExample(event.target.value)}>
          {Object.entries(EXAMPLES).map(([key, value]) => (
            <option key={key} value={key}>{value.label}</option>
          ))}
        </select>
      </label>
      <div className="role-team-grid">
        <section className="role-team-card" aria-labelledby="offense-preview-title">
          <h2 id="offense-preview-title">Offense</h2>
          <Summary
            label="Offense preview"
            keywords={SUMMARY_KEYWORDS.offense}
            notes={getSummaryNotes(rows)}
            items={getSummaryItems('offense', offense)}
            caption={getSummaryCaption('offense', offense)}
          />
        </section>
        <section className="role-team-card" aria-labelledby="defense-preview-title">
          <h2 id="defense-preview-title">Defense</h2>
          <Summary
            label="Defense preview"
            keywords={SUMMARY_KEYWORDS.defense}
            notes={getSummaryNotes(rows)}
            items={getSummaryItems('defense', defense)}
          />
        </section>
      </div>
    </div>
  )
}
