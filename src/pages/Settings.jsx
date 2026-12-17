import { useTheme } from '../hooks/useTheme.js'
import { useState, useEffect } from 'react'
import { useDataTable } from '../hooks/useAppData.js'
import { displayLastUpdated, periodicUpdate } from '../utils/backend/data/dataSync.js'
import '../styles/settings.css'
import '../styles/tables.css'
import { updateMatchUseData } from '../utils/backend/data/uploadQueue'
import { toast } from 'sonner'
import { setThemePreference } from '../utils/frontend/theme'

function Settings() {
  const [databaseEditingPerms, setDatabaseEditingPerms] = useState(() => {
    return localStorage.getItem('databaseEditingPerms') === 'true'
  })
  const isDarkMode = useTheme() === 'dark'
  const [showPasswordModal, setShowPasswordModal] = useState(false)
  const [passwordInput, setPasswordInput] = useState('')
  const { rows, loading, error } = useDataTable('match_data')
  const unusedMatches = rows.filter(row => row['Use Data'] === false || row['Use Data'] === 'false')
  const [updated, setUpdated] = useState('Not updated yet')

  const ADMIN_PASSWORD = '0'

  useEffect(() => {
    let active = true
    displayLastUpdated().then(text => { if (active) setUpdated(text) }).catch(() => {})
    return () => { active = false }
  }, [rows])


  const handleToggleAttempt = (checked) => {
    if (checked && !databaseEditingPerms) {
      setShowPasswordModal(true)
    } else {
      setDatabaseEditingPerms(checked)
      localStorage.setItem('databaseEditingPerms', checked.toString())
    }
  }

  const handleDarkModeToggle = (checked) => {
    setThemePreference(checked ? 'dark' : 'light')
  }

  const handlePasswordSubmit = () => {
    if (passwordInput === ADMIN_PASSWORD) {
      setDatabaseEditingPerms(true)
      localStorage.setItem('databaseEditingPerms', 'true')
      setShowPasswordModal(false)
      setPasswordInput('')
      toast.success('Enabled', { description: 'Database editing permissions enabled.' })
    } else {
      toast.error('Incorrect password', { description: 'Try again.' })
      setPasswordInput('')
    }
  }

  const handlePasswordCancel = () => {
    setShowPasswordModal(false)
    setPasswordInput('')
  }

  const handleUseDataToggle = async (scoutingId, newValue) => {
    if (!databaseEditingPerms) {
      toast.message('Permission required', { description: 'Enable database editing in Settings first.' })
      return
    }

    try {
      const result = await updateMatchUseData({ scoutingId, value: newValue })

      if (result.queued) {
        toast.message(newValue ? 'Match enabled (offline)' : 'Match disabled (offline)', {
          description: 'Queued and will sync when online.',
        })
      } else {
        toast.success(newValue ? 'Match enabled' : 'Match disabled', { description: 'Saved.' })
      }
    } catch (error) {
      console.error('Error updating match:', error)
      toast.error('Update failed', { description: error.message })
    }
  }

  return (
    <div>
      <h2>Settings</h2>
      <div className="settings-section">
        <p role="status">{updated}</p>
        <button type="button" onClick={() => {
          const run = periodicUpdate()
          run.ready.then(() => toast.success('Data refreshed')).catch(error => toast.error(error.message))
        }}>Refresh data</button>
        {error && <p role="alert">{error}</p>}
      </div>
      
      <div className="settings-section">
        <div className="setting-item">
          <label className="switch-label">
            <span>Dark Mode</span>
            <div className="switch">
              <input
                type="checkbox"
                checked={isDarkMode}
                onChange={(e) => handleDarkModeToggle(e.target.checked)}
              />
              <span className="slider"></span>
            </div>
          </label>
          <p className="setting-description">
            Enable dark mode for low-light use.
          </p>
        </div>
      </div>

      <div className="settings-section">
        <div className="setting-item">
          <label className="switch-label">
            <span>Database Editing Permissions</span>
            <div className="switch">
              <input
                type="checkbox"
                checked={databaseEditingPerms}
                onChange={(e) => handleToggleAttempt(e.target.checked)}
              />
              <span className="slider"></span>
            </div>
          </label>
          <p className="setting-description">
            Enable this to allow editing of database records.
          </p>
        </div>
      </div>

      {/* Password Modal */}
      {showPasswordModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Admin Password Required</h3>
            <p>Enter the admin password to enable database editing permissions:</p>
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Enter admin password"
              className="password-input"
              onKeyDown={(e) => e.key === 'Enter' && handlePasswordSubmit()}
            />
            <div className="modal-buttons">
              <button onClick={handlePasswordSubmit} className="btn-confirm">
                Confirm
              </button>
              <button onClick={handlePasswordCancel} className="btn-cancel">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unused Matches Section */}
      <div className="settings-section">
        <h3>Unused Data</h3>

        {loading ? (
          <p>Loading unused matches...</p>
        ) : (
          <div className="team-data-table-container">
            <table>
              <thead>
                <tr>
                  {/* Always render Use Data as the first column */}
                  <th>Use Data</th>
                  {/* Dynamically render all other columns from the first row, excluding "Use Data" to avoid duplication */}
                  {unusedMatches.length > 0 && Object.keys(unusedMatches[0])
                    .filter(col => col !== 'Use Data')
                    .map(col => (
                      <th key={col}>{col}</th>
                    ))}
                </tr>
              </thead>
              <tbody>
                {unusedMatches.length === 0 ? (
                  <tr>
                    <td colSpan="100%" className="table-empty-state">
                      No unused data.
                    </td>
                  </tr>
                ) : (
                  unusedMatches.map((row, idx) => (
                    <tr key={row["Scouting ID"] ?? row.id ?? idx}>
                      {/* Use Data checkbox always first */}
                      <td>
                        <input
                          type="checkbox"
                          checked={row['Use Data'] === true || row['Use Data'] === 'true'}
                          onChange={e => handleUseDataToggle(row["Scouting ID"], e.target.checked)}
                          disabled={!databaseEditingPerms}
                        />
                      </td>
                      {/* Render other columns dynamically, convert boolean/null to string */}
                      {Object.keys(unusedMatches[0])
                        .filter(col => col !== 'Use Data')
                        .map(col => {
                          const displayVal = String(row[col])
                          return (
                            <td 
                              key={col} 
                              title={displayVal.length > 15 ? displayVal : undefined}
                            >
                              {displayVal}
                            </td>
                          )
                        })}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default Settings
