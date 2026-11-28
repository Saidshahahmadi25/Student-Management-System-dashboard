// components/layout/Topbar.jsx
// Page title + welcome line, theme switch, notifications and the user menu.

import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Bell, ChevronDown, LogOut, Menu, Moon, Settings, Sun, UserRound } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { findNavItem } from '../../config/navigation'
import { dashboardApi } from '../../api/endpoints'
import { getErrorMessage } from '../../api/client'
import { firstName } from '../../utils/format'
import { Dropdown } from '../ui/Dropdown'
import { ActivityList } from '../dashboard/ActivityFeed'
import Avatar from '../ui/Avatar'

function Notifications({ hasNew }) {
  const [state, setState] = useState({ items: null, loading: false, error: null })

  const load = () => {
    setState((s) => ({ ...s, loading: true, error: null }))
    dashboardApi
      .activity(6)
      .then((res) => setState({ items: res.data, loading: false, error: null }))
      .catch((err) => setState({ items: null, loading: false, error: getErrorMessage(err) }))
  }

  return (
    <Dropdown
      label="Notifications"
      trigger={({ toggle, open, label }) => (
        <button
          className="icon-btn"
          aria-label={label}
          aria-expanded={open}
          onClick={() => {
            if (!open) load()
            toggle()
          }}
        >
          <Bell size={18} />
          {hasNew && <span className="dot" />}
        </button>
      )}
    >
      <div style={{ width: 'min(360px, 86vw)' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ padding: '8px 10px 4px', fontWeight: 700 }}>Recent activity</div>
        <ActivityList items={state.items} loading={state.loading} error={state.error} onRetry={load} compact />
      </div>
    </Dropdown>
  )
}

export default function Topbar({ onOpenMenu, hasNew }) {
  const { user, logout } = useAuth()
  const { resolved, toggle } = useTheme()
  const { pathname } = useLocation()
  const current = findNavItem(user.role, pathname)
  const isOverview = current?.end

  return (
    <header className="topbar">
      <button className="icon-btn menu-button" onClick={onOpenMenu} aria-label="Open menu">
        <Menu size={18} />
      </button>

      <div className="topbar-title">
        <h1 className="truncate">{current?.label || 'Dashboard'}</h1>
        <p className="truncate">
          {isOverview ? `Welcome back, ${firstName(user.name)}` : `Signed in as ${user.role}`}
        </p>
      </div>

      <div className="topbar-actions">
        <button
          className="icon-btn"
          onClick={toggle}
          aria-label={resolved === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={resolved === 'dark' ? 'Light mode' : 'Dark mode'}
        >
          {resolved === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <Notifications hasNew={hasNew} />

        <Dropdown
          label="Account menu"
          trigger={({ toggle: toggleMenu, open, label }) => (
            <button
              className="btn btn-secondary"
              style={{ paddingLeft: 4, paddingRight: 12, gap: 10 }}
              onClick={toggleMenu}
              aria-label={label}
              aria-expanded={open}
            >
              <Avatar name={user.name} src={user.avatar} size={34} />
              <span className="user-chip-text" style={{ textAlign: 'left', lineHeight: 1.2 }}>
                <span style={{ display: 'block', fontSize: 13 }}>{user.name}</span>
                <span className="muted" style={{ fontSize: 11, textTransform: 'capitalize', fontWeight: 500 }}>
                  {user.role}
                </span>
              </span>
              <ChevronDown size={16} className="muted" />
            </button>
          )}
        >
          <Link className="dropdown-item" to={`/${user.role}/profile`}>
            <UserRound size={16} /> Profile
          </Link>
          {user.role === 'admin' && (
            <Link className="dropdown-item" to="/admin/settings">
              <Settings size={16} /> Settings
            </Link>
          )}
          <div className="dropdown-divider" />
          <button className="dropdown-item danger" onClick={logout}>
            <LogOut size={16} /> Log out
          </button>
        </Dropdown>
      </div>
    </header>
  )
}
