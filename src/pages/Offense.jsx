import { getSummaryNotes } from '../utils/frontend/summaryKeywords.js'
import Summary from '../components/Summary.jsx'
import MatchFieldCells from '../components/MatchFieldCells'
import { getMatchDisplayFields, getSummaryItems, getSummaryCaption, SUMMARY_KEYWORDS } from '../constants/matchDisplayConfig.js'
import { useMemo, useState } from 'react'
import TeamSelector from '../components/TeamSelector'
import Loading from '../components/Loading'
import { useTeamData, useQualData, useRowsByTeam } from '../hooks/useScoutingData.js'
import { useTeamSelection } from '../hooks/useTeamSelection.js'
import { checkCycleOutliers } from '../utils/frontend/scoutingMetrics.js'
import {
  orderedTeamIds,
  mergeTeamLists,
  summarizeShooter,
} from '../utils/frontend/scoutingMetrics'

const DISPLAY_FIELDS = getMatchDisplayFields('offense')

const getMatchKey = (row, idx, team) =>
  `${team}-${String(row?.['Scouting ID'] ?? 'no-id')}-${idx}`

function ShooterTeamCard({ team, matchRows, qualRows, matchLoading, qualLoading }) {
  const [excludedMatchKeys, setExcludedMatchKeys] = useState(() => new Set())

  
  const summary = useMemo(
    () => summarizeShooter(matchRows),
    [matchRows],
  )

  const includedMatchRows = useMemo(
    () => (matchRows || []).filter(
      (row, idx) => !excludedMatchKeys.has(getMatchKey(row, idx, team)),
    ),
    [matchRows, excludedMatchKeys, team],
  )

  // Exclusions affect scoring; keep every match visible in the table.
  const scoringSummary = useMemo(
    () => summarizeShooter(includedMatchRows),
    [includedMatchRows],
  )

  const toggleMatch = (key) => {
    setExcludedMatchKeys(previous => {
      const next = new Set(previous)

      if (next.has(key)) {
        next.delete(key)
      } else {
        next.add(key)
      }

      return next
    })
  }

  const resetMatchSelections = () => setExcludedMatchKeys(new Set())

  const cycleWarnings = useMemo(
    () => checkCycleOutliers(summary.parsedRows.map(entry => entry.row)),
    [summary.parsedRows],
  )

  return (
    <article className="role-team-card">
      <div className="role-team-header">
        <h3 className="team-header">Team {team}</h3>
        <span className={`role-badge ${summary.shoots ? 'role-badge-shoot' : 'role-badge-neither'}`}>
          {summary.shoots ? 'Shoots' : 'No shooting recorded'}
        </span>
      </div>

      <section className="role-panel">
        <h4>Shoot</h4>
        <Summary
          label={`Offense summary for team ${team}`}
          items={matchLoading || !matchRows.length ? [] : getSummaryItems('offense', scoringSummary)}
          caption={matchRows.length ? getSummaryCaption('offense', scoringSummary, { locationMapOnly: summary.locationMapOnly }) : null}
          keywords={SUMMARY_KEYWORDS.offense}
          notes={getSummaryNotes(matchRows, qualRows)}
          team={team}
          keywordsLoading={matchLoading || qualLoading}
        />
        {matchLoading ? (
          <Loading message="Loading scouting records..." />
        ) : summary.matchCount === 0 ? (
          <p>No scouting records for this team.</p>
        ) : (
          <>
          <div className="match-selection-controls">
          <span>
            Included matches: {includedMatchRows.length}/{matchRows.length}
          </span>
          <button type="button" onClick={resetMatchSelections}>
            Reset match selections
          </button>
        </div>

            <div className="team-data-table-container">
              <div className="table-wrapper">
                <table className="offense-raw-table">
                  <thead>
                    <tr>
                      <th>Include</th>
                      {DISPLAY_FIELDS.map(field => (
                        <th key={field.key} className={field.className}>
                          {field.label || field.key}
                        </th>
                      ))}
                    </tr>
                  </thead>
                    <tbody>
                    {summary.parsedRows.map((entry, idx) => (
                      <tr key={getMatchKey(entry.row, idx, team)} className={cycleWarnings[idx] ? 'cycle-outlier-row' : undefined}>
                        <td>
                          <input
                            type="checkbox"
                            aria-label={`Include ${entry.matchLabel} in Team ${team} scoring`}
                            checked={!excludedMatchKeys.has(getMatchKey(entry.row, idx, team))}
                            onChange={() => toggleMatch(getMatchKey(entry.row, idx, team))}
                          />
                        </td>
                        <MatchFieldCells
                          fields={DISPLAY_FIELDS}
                          row={entry.row}
                          page="offense"
                        />
                      </tr>
                    ))}
                  </tbody>

                </table>
              </div>
            </div>
          </>
        )}
      </section>

    </article>
  )
}

function Offense() {
  const { selectedTeams, toggleTeam, clearTeams } = useTeamSelection('selectedTeamsShooterFerry')
  const { allTeams: matchTeams, matchRows, loading: matchLoading, error: matchError } = useTeamData(selectedTeams, true)
  const { rows: qualRows, teams: qualTeams, loading: qualLoading, error: qualError } = useQualData()
  const allTeams = useMemo(() => mergeTeamLists(matchTeams, qualTeams), [matchTeams, qualTeams])
  const orderedTeams = useMemo(() => orderedTeamIds(selectedTeams), [selectedTeams])

  const { matchRowsByTeam, qualRowsByTeam } = useRowsByTeam(matchRows, qualRows, orderedTeams)

  return (
    <div className="role-page">
      {(matchError || qualError) && <p role="status">{matchError || qualError}</p>}
      <h1>Offense</h1>
      <p className="role-lead">
        Shooting comes from scouted cycles and tier.
        Optimistic score multiplies cycles by the point range of the shooting tier (T1: 0–20, T2: 21–40, T3: 41–60),
        averaged across matches.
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
        <p>Select one or more teams to view their offense data.</p>
      ) : (
        <div className="role-team-grid">
          {orderedTeams.map(team => (
            <ShooterTeamCard
              key={team}
              team={team}
              matchRows={matchRowsByTeam.get(team) || []}
              qualRows={qualRowsByTeam.get(team) || []}
              qualLoading={qualLoading}
              matchLoading={matchLoading}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default Offense
