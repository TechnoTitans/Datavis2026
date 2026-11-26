import { useCallback, useMemo } from 'react'
import { useSelectedTeams } from './usePreferences.js'

const EMPTY_TEAMS = []

/** Default teams apply until the first selection; omit storageKey for in-memory state. */
export function useTeamSelection(storageKey, defaultTeams = EMPTY_TEAMS) {
  const [storedTeams, setSelectedTeams] = useSelectedTeams(storageKey, null)
  const selectedTeams = useMemo(
    () => Array.isArray(storedTeams) ? storedTeams.map(String) : defaultTeams.map(String),
    [storedTeams, defaultTeams],
  )
  const toggleTeam = useCallback(teamNumber => {
    const team = String(teamNumber)
    setSelectedTeams(previous => {
      const current = Array.isArray(previous) ? previous.map(String) : defaultTeams.map(String)
      return current.includes(team) ? current.filter(value => value !== team) : [...current, team]
    })
  }, [setSelectedTeams, defaultTeams])
  const clearTeams = useCallback(() => setSelectedTeams([]), [setSelectedTeams])
  const selectTeams = useCallback(teams => setSelectedTeams([...new Set(teams.map(String))]), [setSelectedTeams])
  const selectionLabel = selectedTeams.length === 0
    ? 'No Teams'
    : selectedTeams.length === 1 ? `Team ${selectedTeams[0]}` : `${selectedTeams.length} Teams`

  return { selectedTeams, toggleTeam, clearTeams, selectTeams, selectionLabel }
}
