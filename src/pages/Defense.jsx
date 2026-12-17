import { getSummaryNotes } from '../utils/frontend/summaryKeywords.js'
import Summary from '../components/Summary.jsx'
import MatchFieldCells from '../components/MatchFieldCells'
import { getMatchDisplayFields, getSummaryItems, SUMMARY_KEYWORDS } from '../constants/matchDisplayConfig.js'
import { useMemo, useState } from 'react'
import TeamSelector from '../components/TeamSelector'
import Loading from '../components/Loading'
import { useTeamData, useQualData, useRowsByTeam } from '../hooks/useScoutingData.js'
import { useTeamSelection } from '../hooks/useTeamSelection.js'
import {
  isEmptyDefenseText,
  mergeTeamLists,
  orderedTeamIds,
  summarizeDefense,
} from '../utils/frontend/scoutingMetrics'

const DISPLAY_FIELDS = getMatchDisplayFields('defense')

function ScoutingDefenseCard({ team, rows, qualRows, qualLoading }) {
  const summary = useMemo(() => summarizeDefense(rows), [rows])

  return (
    <article className="role-team-card">
      <div className="role-team-header">
        <h3 className="team-header">Team {team}</h3>
        <p className="role-team-sub">{summary.matchCount} scouted match{summary.matchCount === 1 ? '' : 'es'}</p>
      </div>

      <Summary
        label={`Defense summary for team ${team}`}
        items={rows.length ? getSummaryItems('defense', summary) : []}
        keywords={SUMMARY_KEYWORDS.defense}
        notes={getSummaryNotes(rows, qualRows)}
        team={team}
        keywordsLoading={qualLoading}
      />

      {rows.length === 0 ? (
        <p>No scouting defense data for this team.</p>
      ) : (
        <>

          <div className="team-data-table-container">
            <div className="table-wrapper">
              <table className="defense-raw-table">
                <thead>
                  <tr>
                    {DISPLAY_FIELDS.map(field => (
                      <th key={field.key} className={field.className}>
                        {field.label || field.key}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, idx) => {
                    const included = summary.assessedRows[idx].included
                    return (
                      <tr
                        key={row['Scouting ID'] || `${team}-${idx}`}
                        className={included ? 'defense-row-included' : 'defense-row-excluded'}
                        title={included ? 'Included in defense average' : 'Omitted from defense average: no checks and 0 stars'}
                      >
                        <MatchFieldCells
                          fields={DISPLAY_FIELDS}
                          row={row}
                          page="defense"
                          included={included}
                        />
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </article>
  )
}

function QualDefenseCard({ team, rows, hideEmpty }) {
  const visibleRows = hideEmpty ? rows.filter(row => !isEmptyDefenseText(row.defense)) : rows

  return (
    <article className="role-team-card">
      <div className="role-team-header">
        <h3 className="team-header">Team {team}</h3>
        <p className="role-team-sub">
          {visibleRows.length} defense note{visibleRows.length === 1 ? '' : 's'}
          {hideEmpty && rows.length !== visibleRows.length ? ` · ${rows.length - visibleRows.length} empty hidden` : ''}
        </p>
      </div>

      {visibleRows.length === 0 ? (
        <p>{rows.length === 0 ? 'No qual records for this team.' : 'No isolated defense notes for this team.'}</p>
      ) : (
        <div className="team-data-table-container">
          <div className="table-wrapper">
            <table className="qual-data-table">
              <thead>
                <tr>
                  <th className="sticky-column">Match</th>
                  <th>Scouter</th>
                  <th>Alliance</th>
                  <th>Teams</th>
                  <th>Defense</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row, idx) => (
                  <tr key={row.id ?? `${team}-qual-${idx}`}>
                    <td className="sticky-column">{row.match || '—'}</td>
                    <td>{row.name || '—'}</td>
                    <td>{row.alliance || '—'}</td>
                    <td>{row.teams || '—'}</td>
                    <td className={isEmptyDefenseText(row.defense) ? 'muted-cell' : ''}>
                      {isEmptyDefenseText(row.defense) ? '—' : row.defense}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </article>
  )
}

function Defense() {
  const { selectedTeams, toggleTeam, clearTeams } = useTeamSelection('selectedTeamsDefense')
  const [hideEmptyQual, setHideEmptyQual] = useState(true)
  const { allTeams: matchTeams, matchRows, loading: matchLoading, error: matchError } = useTeamData(selectedTeams, true)
  const { rows: qualRows, teams: qualTeams, loading: qualLoading, error: qualError } = useQualData()

  const allTeams = useMemo(
    () => mergeTeamLists(matchTeams, qualTeams),
    [matchTeams, qualTeams],
  )
  const orderedTeams = useMemo(() => orderedTeamIds(selectedTeams), [selectedTeams])

  const { matchRowsByTeam, qualRowsByTeam } = useRowsByTeam(matchRows, qualRows, orderedTeams)

  return (
    <div className="role-page">
      {(matchError || qualError) && <p role="status">{matchError || qualError}</p>}
      <h1>Defense</h1>
      <p className="role-lead">
        Pin, ram, block, steal, and penalties come from scouting. A check means they did that in at least one match.
        Defense rating averages only matches with a checked action or more than 0 stars. Qual notes are the defense field only.
      </p>

      <TeamSelector
        allTeams={allTeams}
        selectedTeams={selectedTeams}
        onTeamToggle={toggleTeam}
        onClearAll={clearTeams}
        title="Filter teams"
        showByDefault
      />

      {orderedTeams.length === 0 ? (
        <p>Select one or more teams to view defense data.</p>
      ) : (
        <>
          <section className="role-section">
            <div className="team-data-header">
              <h2>Scouting app</h2>
            </div>
            {matchLoading ? (
              <Loading message="Loading scouting defense data..." />
            ) : (
              <div className="role-team-grid">
                {orderedTeams.map(team => (
                  <ScoutingDefenseCard key={`scout-${team}`} team={team} rows={matchRowsByTeam.get(team) || []} qualRows={qualRowsByTeam.get(team) || []} qualLoading={qualLoading} />
                ))}
              </div>
            )}
          </section>

          <section className="role-section">
            <div className="team-data-header">
              <h2>Qual data</h2>
              <label className="filter-label role-toggle">
                <input
                  type="checkbox"
                  checked={hideEmptyQual}
                  onChange={event => setHideEmptyQual(event.target.checked)}
                />
                Hide empty defense notes
              </label>
            </div>
            {qualLoading ? (
              <Loading message="Loading qual defense notes..." />
            ) : (
              <div className="role-team-grid">
                {orderedTeams.map(team => (
                  <QualDefenseCard
                    key={`qual-${team}`}
                    team={team}
                    rows={qualRowsByTeam.get(team) || []}
                    hideEmpty={hideEmptyQual}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}

export default Defense
