import {
  CALCULATED_MATCH_FIELDS,
  MATCH_DISPLAY_FIELDS,
} from '../../constants/matchDisplayConfig.js'
import { withCalculatedMatchFields } from './calculatedMatchFields.js'
import { getRowNumber, parseCycleAndFuel, teamFromMatchRow } from './scoutingMetrics.js'

export const getRankingFields = (calculatedFields = CALCULATED_MATCH_FIELDS) =>
  [...MATCH_DISPLAY_FIELDS, ...calculatedFields].filter(
    field => field.rankings && ['int', 'number', 'bool'].includes(field.type),
  )

export const RANKING_FIELDS = getRankingFields()

export const DEFAULT_RANKING_FIELD =
  RANKING_FIELDS.find(field => field.role === 'cycles')?.key ?? RANKING_FIELDS[0]?.key

// Keep applicable saved sort preferences from the previous rankings page.
export function resolveRankingSort(sortBy) {
  if (sortBy === 'teamNumber' || RANKING_FIELDS.some(field => field.key === sortBy)) return sortBy
  const role = { avgCycles: 'cycles', avgDefenseAbility: 'defense-rating' }[sortBy]
  return RANKING_FIELDS.find(field => field.role === role && role)?.key ?? DEFAULT_RANKING_FIELD
}

export function calculateTeamRankings(
  rows,
  useMax = false,
  calculatedFields = CALCULATED_MATCH_FIELDS,
) {
  const fields = getRankingFields(calculatedFields)
  const teams = new Map()
  for (const row of rows) {
    if (row['Use Data'] !== true && row['Use Data'] !== 'true') continue
    const teamNumber = Number(teamFromMatchRow(row))
    if (!Number.isSafeInteger(teamNumber) || teamNumber <= 0) continue
    if (!teams.has(teamNumber)) {
      teams.set(teamNumber, { teamNumber, matchCount: 0, totals: {}, maxima: {} })
    }
    const team = teams.get(teamNumber)
    team.matchCount++
    const calculatedRow = withCalculatedMatchFields(row, calculatedFields)
    for (const field of fields) {
      const raw =
        field.role === 'cycles'
          ? parseCycleAndFuel(row).cycleCount
          : getRowNumber(calculatedRow, [field.key])
      const value = field.type === 'bool' ? Number(raw > 0) : (raw ?? 0)
      team.totals[field.key] = (team.totals[field.key] ?? 0) + value
      team.maxima[field.key] = Math.max(team.maxima[field.key] ?? value, value)
    }
  }
  return [...teams.values()].map(team => ({
    teamNumber: team.teamNumber,
    matchCount: team.matchCount,
    values: Object.fromEntries(
      fields.map(field => [
        field.key,
        useMax ? team.maxima[field.key] : team.totals[field.key] / team.matchCount,
      ]),
    ),
  }))
}
