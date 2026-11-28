// pages/admin/SettingsPage.jsx
// Admin settings:
// - Appearance: light / dark / follow the system (saved in this browser).
// - System status: checks the API is reachable and how fast it answers.
// - Security notes: how access is protected.
// There is no "settings" collection in the database yet, so nothing here changes server data.

import { useCallback, useEffect, useState } from 'react'
import { Monitor, Moon, RefreshCw, Server, ShieldCheck, Sun } from 'lucide-react'
import { systemApi } from '../../api/endpoints'
import { getErrorMessage } from '../../api/client'
import { useTheme } from '../../context/ThemeContext'
import { PageHeader } from '../../components/ui/Misc'
import { PillTabs } from '../../components/ui/Filters'
import StatusChip from '../../components/ui/StatusChip'
import { Spinner } from '../../components/ui/States'

const THEMES = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
]

function SystemStatus() {
  const [state, setState] = useState({ loading: true })

  const check = useCallback(() => {
    setState({ loading: true })
    const started = performance.now()
    systemApi
      .health()
      .then((res) => setState({ ok: true, message: res.message, ms: Math.round(performance.now() - started) }))
      .catch((err) => setState({ ok: false, message: getErrorMessage(err) }))
  }, [])

  useEffect(check, [check])

  return (
    <div className="card">
      <div className="card-header">
        <span className="card-label">System status</span>
        <button className="btn btn-ghost btn-sm" onClick={check} disabled={state.loading}>
          <RefreshCw size={14} /> Check again
        </button>
      </div>
      <ul className="list">
        <li className="list-row">
          <Server size={18} className="muted" />
          <div className="list-row-main">
            <div className="cell-title">Backend API</div>
            <div className="cell-sub">{state.loading ? 'Checking…' : state.message}</div>
          </div>
          {state.loading ? <Spinner /> : <StatusChip tone={state.ok ? 'success' : 'danger'} label={state.ok ? `Online · ${state.ms} ms` : 'Offline'} />}
        </li>
        <li className="list-row">
          <Monitor size={18} className="muted" />
          <div className="list-row-main">
            <div className="cell-title">Frontend</div>
            <div className="cell-sub">{import.meta.env.DEV ? 'Development server (Vite)' : 'Production build'}</div>
          </div>
          <StatusChip tone="info" label={import.meta.env.MODE} />
        </li>
      </ul>
    </div>
  )
}

export default function SettingsPage() {
  const { theme, setTheme } = useTheme()

  return (
    <div className="stack">
      <PageHeader title="Settings" description="Appearance and system information." />

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <span className="card-label">Appearance</span>
          </div>
          <div className="card-body stack" style={{ gap: 12 }}>
            <p className="text-2">Choose how Campusly looks in this browser.</p>
            <PillTabs options={THEMES} value={theme} onChange={setTheme} label="Theme" />
          </div>
        </div>

        <SystemStatus />
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-label">How access is protected</span>
        </div>
        <ul className="list">
          {[
            ['JWT sign-in', 'Every API request carries a signed token. Expired or fake tokens are rejected (401).'],
            ['Role checks on the server', 'Each route checks the role (admin / teacher / student). Hiding a menu item is never the only protection (403).'],
            ['Data scoping', 'Teachers only receive their own students, assignments and submissions; students only their own work.'],
            ['Inactive accounts', 'Setting a user to inactive blocks login and any request made with an old token.'],
            ['Passwords', 'Stored as bcrypt hashes and never sent back by the API.'],
          ].map(([title, text]) => (
            <li key={title} className="list-row">
              <ShieldCheck size={18} style={{ color: 'var(--success)' }} />
              <div className="list-row-main">
                <div className="cell-title">{title}</div>
                <div className="cell-sub">{text}</div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
