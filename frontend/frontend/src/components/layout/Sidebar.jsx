// components/layout/Sidebar.jsx
// Left navigation. The menu items come from config/navigation.js for the user's role.

import { NavLink, Link } from 'react-router-dom'
import { GraduationCap, LogOut, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import { navigation } from '../../config/navigation'
import { useAuth } from '../../context/AuthContext'
import Avatar from '../ui/Avatar'

export default function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile, badges = {} }) {
  const { user, logout } = useAuth()
  const sections = navigation[user.role] || []

  return (
    <>
      <div className={`sidebar-backdrop ${mobileOpen ? 'show' : ''}`} onClick={onCloseMobile} />
      <aside
        className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}
        aria-label="Main navigation"
      >
        <div className="sidebar-head">
          <Link to={`/${user.role}`} className="brand" onClick={onCloseMobile}>
            <span className="brand-mark">
              <GraduationCap size={20} />
            </span>
            <span className="brand-name">Campusly</span>
          </Link>
          <button
            className="sidebar-toggle desktop-only"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
          <button className="sidebar-toggle mobile-only" onClick={onCloseMobile} aria-label="Close menu">
            <X size={16} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {sections.map((section) => (
            <div key={section.title} className="nav-section">
              <div className="nav-section-title">{section.title}</div>
              {section.items.map((item) => {
                const badge = item.badge ? badges[item.badge] : null
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.end}
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                    onClick={onCloseMobile}
                    title={collapsed ? item.label : undefined}
                  >
                    <item.icon size={19} />
                    <span className="nav-label">{item.label}</span>
                    {badge > 0 && <span className="nav-badge">{badge > 99 ? '99+' : badge}</span>}
                  </NavLink>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-user">
          <Avatar name={user.name} src={user.avatar} size={36} />
          <div className="sidebar-user-info">
            <div className="sidebar-user-name truncate">{user.name}</div>
            <div className="sidebar-user-role">{user.role}</div>
          </div>
          <button className="sidebar-toggle" onClick={logout} aria-label="Log out" title="Log out">
            <LogOut size={16} />
          </button>
        </div>
      </aside>
    </>
  )
}
