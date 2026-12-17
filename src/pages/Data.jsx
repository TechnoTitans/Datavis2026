import { executeWithPermission } from '../utils/frontend/permissions'
import { useTeamData } from '../hooks/useScoutingData.js'
import { useTeamSelection } from '../hooks/useTeamSelection.js'
import TeamSelector from '../components/TeamSelector'
import Loading from '../components/Loading'
import MissingMatches from '../components/MissingMatches'
import { updateMatchUseData } from '../utils/backend/data/uploadQueue'
import { noShowStatus } from '../utils/frontend/scoutingMetrics.js'
import { toast } from 'sonner'

function Data() {
  const { selectedTeams, toggleTeam, clearTeams, selectionLabel } =
    useTeamSelection('selectedTeamsAnalysis')
  const { allTeams, matchRows, loading, error } = useTeamData(selectedTeams, false)

  const handleUseDataChange = async (scoutingId, checked) => {
    try {
      await executeWithPermission(async () => {
        const result = await updateMatchUseData({ scoutingId, value: checked })
        if (result.queued) {
          toast.message('Saved offline', { description: 'Change queued and will sync when online.' })
        } else {
          toast.success('Saved', { description: '"Use Data" updated.' })
        }
      })
    } catch (error) {
      toast.error('Could not update "Use Data".', { description: error.message })
    }
  }

  const EXCLUDED_COLUMNS = ['Use Data', 'team', 'Scouting ID', 'Shot Coordinates', 'No Show', 'No Show?', 'NoShow', 'no_show']

  if (error) return <p role="alert">{error}</p>

  return (
    <div>
      <h1>Data</h1>
      <MissingMatches />

      <TeamSelector
        allTeams={allTeams}
        selectedTeams={selectedTeams}
        onTeamToggle={toggleTeam}
        onClearAll={clearTeams}
        title="Select Teams to View"
      />

      <div style={{ marginTop: '2rem' }}>
        <h2>Matches for {selectionLabel}</h2>
        {loading ? (
          <Loading message="Loading matches..." />
        ) : matchRows.length === 0 ? (
          <p>No matches found.</p>
        ) : (
          <div className="team-data-container">
            {selectedTeams.map(team => {
              const teamRows = matchRows.filter(row => String(row.team) === String(team))
              if (teamRows.length === 0) return null
              const visibleCols = [...new Set(teamRows.flatMap(Object.keys))].filter(
                col => !EXCLUDED_COLUMNS.includes(col)
              )

              return (
                <div key={team} className="team-data-table-section">
                  <h3 className="team-header">Team {team}</h3>
                  <div className="team-data-table-container">
                    <table style={{ width: 'max-content', minWidth: '100%' }}>
                      <thead>
                        <tr>
                          <th className="sticky-column">Use Data</th>
                          <th className="second-column">Scouting ID</th>
                          <th>No Show</th>
                          {visibleCols.map(col => (
                            <th key={col}>{col}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {teamRows.map((row, idx) => (
                          <tr key={row["Scouting ID"] ?? row.id ?? idx}>
                            <td className="sticky-column">
                              <input
                                type="checkbox"
                                checked={row['Use Data'] === true || row['Use Data'] === 'true'}
                                onChange={e => handleUseDataChange(row["Scouting ID"], e.target.checked)}
                              />
                            </td>
                            <td className="second-column">
                              {String(row['Scouting ID'] || '')}
                            </td>
                            <td>{noShowStatus(row) == null ? 'Unknown' : noShowStatus(row) ? 'Yes' : 'No'}</td>
                            {visibleCols.map(col => {
                              const displayVal = String(row[col])
                              return (
                                <td key={col} title={displayVal}>
                                  {displayVal}
                                </td>
                              )
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export default Data
