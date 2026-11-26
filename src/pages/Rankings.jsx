import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import Loading from '../components/Loading'
import Toggle from '../components/Toggle'
import TeamSelector from '../components/TeamSelector'
import { useTeamSelection } from '../hooks/useTeamSelection.js'
import { useLocalStorage } from '../hooks/usePreferences.js'
import { useDataTable } from '../hooks/useAppData.js'
import {
  RANKING_FIELDS,
  DEFAULT_RANKING_FIELD,
  calculateTeamRankings,
  resolveRankingSort,
} from '../utils/frontend/rankingMetrics.js'
import '../styles/tables.css'

function Rankings() {
  const navigate = useNavigate()
  const [savedSortBy, setSortBy] = useLocalStorage('rankingsSortBy', DEFAULT_RANKING_FIELD)
  const [sortOrder, setSortOrder] = useLocalStorage('rankingsSortOrder', 'desc')
  const [useMax, setUseMax] = useLocalStorage('rankingsUseMax', false)
  const { rows: matchRows, loading: dataLoading, error } = useDataTable('match_data')
  const sortBy = resolveRankingSort(savedSortBy)

  const teamStats = useMemo(() => calculateTeamRankings(matchRows, useMax), [matchRows, useMax])
  const allTeams = useMemo(
    () => teamStats.map(team => team.teamNumber).sort((a, b) => a - b),
    [teamStats],
  )
  const { selectedTeams, toggleTeam, clearTeams, selectTeams } = useTeamSelection(
    'selectedTeamsRankings',
    allTeams,
  )
  const columns = [
    ...RANKING_FIELDS.filter(field => field.key === sortBy),
    ...RANKING_FIELDS.filter(field => field.key !== sortBy),
  ]
  const sortedTeams = teamStats
    .filter(team => selectedTeams.includes(String(team.teamNumber)))
    .sort((a, b) => {
      const aValue = sortBy === 'teamNumber' ? a.teamNumber : a.values[sortBy]
      const bValue = sortBy === 'teamNumber' ? b.teamNumber : b.values[sortBy]
      return sortOrder === 'desc' ? bValue - aValue : aValue - bValue
    })

  const handleSort = (stat) => {
    if (sortBy === stat) {
      setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')
    } else {
      setSortBy(stat)
      setSortOrder('desc')
    }
  }

  const handleTeamClick = (teamNumber) => {
    localStorage.setItem('selectedTeamsAnalysis', JSON.stringify([String(teamNumber)]))
    navigate('/team-data')
  }

  const getSortIcon = (stat) => (sortBy !== stat ? '↕️' : sortOrder === 'desc' ? '↓' : '↑')
  const formatValue = (team, field) =>
    field.type === 'bool'
      ? `${(team.values[field.key] * 100).toFixed(2)}%`
      : team.values[field.key].toFixed(2)

  if (dataLoading) {
    return (
      <div className="rankings-container">
        <h2>Rankings</h2>
        <Loading />
      </div>
    )
  }

  if (error) return <p role="alert">{error}</p>

  return (
    <div className="rankings-container">
      <h2>Team Rankings</h2>
      <TeamSelector
        allTeams={allTeams}
        selectedTeams={selectedTeams}
        onTeamToggle={toggleTeam}
        onClearAll={clearTeams}
        onSelectAll={() => selectTeams(allTeams)}
        title="Select Teams to Rank"
        showByDefault
      />
      <div className="rankings-controls">
        <Toggle
          label="Use Max Values (instead of Average)"
          checked={useMax}
          onChange={(e) => setUseMax(e.target.checked)}
        />
      </div>
      {teamStats.length === 0 ? (
        <p>No team data available. Upload some match data first!</p>
      ) : sortedTeams.length === 0 ? (
        <p>Select one or more teams above to view their rankings.</p>
      ) : (
        <div className="rankings-table-container">
          <table className="rankings-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th onClick={() => handleSort('teamNumber')} className="sortable">
                  Team {getSortIcon('teamNumber')}
                </th>
                {columns.map(field => (
                  <th
                    key={field.key}
                    onClick={() => handleSort(field.key)} className={`sortable${sortBy === field.key ? ' rankings-current-sort-header' : ''}`}
                  >
                    {useMax ? 'Max' : 'Avg'} {field.label || field.key.replace(/\?$/, '')}
                    {field.type === 'bool' ? ' %' : ''} {getSortIcon(field.key)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sortedTeams.map((team, index) => (
                <tr key={team.teamNumber}>
                  <td className="rank-cell">
                    <strong>#{index + 1}</strong>
                  </td>
                  <td 
                    className="team-cell team-cell-link" 
                    onClick={() => handleTeamClick(team.teamNumber)}
                  >
                    <strong>{team.teamNumber}</strong>
                  </td>
                  {columns.map(field => (
                    <td
                      key={field.key}
                      className={sortBy === field.key ? 'rankings-current-sort-cell' : undefined}
                    >
                      {sortBy === field.key || field.role === 'cycles' ? (
                        <strong>{formatValue(team, field)}</strong>
                      ) : (
                        formatValue(team, field)
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default Rankings
