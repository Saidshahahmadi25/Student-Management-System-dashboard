// layouts/DashboardLayout.jsx
// The frame around every dashboard page: sidebar + top bar + the page itself (<Outlet />).
// It also loads the sidebar badge numbers (pending submissions / pending assignments).

import { useCallback, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from '../components/layout/Sidebar'
import Topbar from '../components/layout/Topbar'
import { dashboardApi } from '../api/endpoints'

const COLLAPSE_KEY = 'sms_sidebar_collapsed'

const readCollapsed = () => {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === '1'
  } catch {
    return false
  }
}

export default function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [badges, setBadges] = useState({})
  const { pathname } = useLocation()

  const toggleCollapse = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem(COLLAPSE_KEY, c ? '0' : '1')
      } catch {
        /* ignore */
      }
      return !c
    })
  }

  // Badge counts come from the same stats endpoint as the overview cards
  const refreshBadges = useCallback(() => {
    dashboardApi
      .stats()
      .then(({ stats }) =>
        setBadges({
          pendingSubmissions: stats.pendingSubmissions?.value,
          pendingAssignments: stats.pendingAssignments?.value,
        }),
      )
      .catch(() => {}) // badges are optional; the pages show their own errors
  }, [])

  useEffect(() => {
    refreshBadges()
    setMobileOpen(false)
    window.scrollTo(0, 0)
  }, [pathname, refreshBadges])

  const hasNew = (badges.pendingSubmissions || badges.pendingAssignments || 0) > 0

  return (
    <div className="app-shell">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={toggleCollapse}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        badges={badges}
      />
      <div className="main">
        <Topbar onOpenMenu={() => setMobileOpen(true)} hasNew={hasNew} />
        <main className="page">
          {/* Pages can call refreshBadges() after changing data, via useOutletContext() */}
          <Outlet context={{ refreshBadges }} />
        </main>
      </div>
    </div>
  )
}
