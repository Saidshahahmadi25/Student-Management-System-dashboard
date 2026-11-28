// pages/admin/AdminOverview.jsx
// Admin home: school-wide numbers, submissions trend, status split,
// recent activity and the newest work waiting for review.

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ClipboardList, FileCheck, GraduationCap, Hourglass, Users } from 'lucide-react'
import { dashboardApi, submissionsApi } from '../../api/endpoints'
import useFetch from '../../hooks/useFetch'
import { useAuth } from '../../context/AuthContext'
import { firstName, greeting, timeAgo } from '../../utils/format'
import StatCard from '../../components/ui/StatCard'
import TrendChart from '../../components/charts/TrendChart'
import DonutChart from '../../components/charts/DonutChart'
import ActivityFeed from '../../components/dashboard/ActivityFeed'
import { Person } from '../../components/ui/Avatar'
import StatusChip from '../../components/ui/StatusChip'
import { EmptyState, ErrorState } from '../../components/ui/States'

const recentFooter = (stat, noun) => (
  <>
    <strong>+{stat?.recent ?? 0}</strong> {noun} in the last 30 days
  </>
)

export default function AdminOverview() {
  const { user } = useAuth()
  const [range, setRange] = useState(30)

  const stats = useFetch(() => dashboardApi.stats(), [])
  const trends = useFetch(() => dashboardApi.trends(range), [range])
  const activity = useFetch(() => dashboardApi.activity(8), [])
  const pending = useFetch(() => submissionsApi.list({ status: 'pending', limit: 5 }), [])

  const s = stats.data?.stats
  const loading = stats.loading && !s

  return (
    <div className="stack">
      <section className="hero">
        <div>
          <h2>
            {greeting()}, {firstName(user.name)}
          </h2>
          <p>
            {s
              ? `${s.totalStudents.value} students and ${s.totalTeachers.value} teachers are on Campusly. ${s.pendingSubmissions.value} submissions are waiting for a grade.`
              : 'Here is what is happening across your school today.'}
          </p>
        </div>
        <Link to="/admin/submissions?status=pending" className="btn btn-lime">
          Review queue
        </Link>
      </section>

      {stats.error && !s ? (
        <div className="card">
          <ErrorState message={stats.error} onRetry={stats.reload} />
        </div>
      ) : (
        <div className="stats-grid">
          <StatCard label="Total students" icon={GraduationCap} value={s?.totalStudents.value} loading={loading} footer={recentFooter(s?.totalStudents, 'new')} to="/admin/students" />
          <StatCard label="Total teachers" icon={Users} tone="blue" value={s?.totalTeachers.value} loading={loading} footer={recentFooter(s?.totalTeachers, 'new')} to="/admin/teachers" />
          <StatCard label="Assignments" icon={ClipboardList} tone="amber" value={s?.totalAssignments.value} loading={loading} footer={recentFooter(s?.totalAssignments, 'created')} to="/admin/assignments" />
          <StatCard label="Submissions" icon={FileCheck} value={s?.totalSubmissions.value} loading={loading} footer={recentFooter(s?.totalSubmissions, 'received')} to="/admin/submissions" />
          <StatCard
            label="Pending review"
            icon={Hourglass}
            tone="red"
            value={s?.pendingSubmissions.value}
            loading={loading}
            chip={s && s.totalSubmissions.value ? { text: `${Math.round((s.pendingSubmissions.value / s.totalSubmissions.value) * 100)}%`, direction: 'flat' } : null}
            footer="of all submissions"
            to="/admin/submissions?status=pending"
          />
        </div>
      )}

      <div className="grid-2-1">
        <TrendChart
          title="Overall submissions"
          data={trends.data}
          range={range}
          onRangeChange={setRange}
          loading={trends.loading}
          error={trends.error}
          onRetry={trends.reload}
        />
        <DonutChart
          title="Submission status"
          centerLabel="Submissions"
          loading={stats.loading}
          segments={
            s && [
              { name: 'Reviewed', value: s.reviewedSubmissions.value, color: 'var(--chart-current)' },
              { name: 'Pending review', value: s.pendingSubmissions.value, color: 'var(--warning)' },
            ]
          }
        />
      </div>

      <div className="grid-2">
        <ActivityFeed items={activity.data?.data} loading={activity.loading} error={activity.error} onRetry={activity.reload} />

        <div className="card">
          <div className="card-header">
            <span className="card-label">Waiting for review</span>
            <Link to="/admin/submissions?status=pending" className="btn btn-ghost btn-sm">
              View all
            </Link>
          </div>
          {pending.error && !pending.data ? (
            <ErrorState message={pending.error} onRetry={pending.reload} />
          ) : pending.data?.data.length === 0 ? (
            <EmptyState title="All caught up" text="There are no submissions waiting for a grade." />
          ) : (
            <ul className="list">
              {(pending.data?.data || []).map((sub) => (
                <li key={sub._id} className="list-row">
                  <div className="list-row-main">
                    <Person name={sub.student.name} sub={sub.assignment.title} src={sub.student.avatar} />
                  </div>
                  {sub.isLate && <StatusChip status="late" />}
                  <span className="muted small nowrap">{timeAgo(sub.submittedAt)}</span>
                </li>
              ))}
              {pending.loading && !pending.data && (
                <li className="list-row">
                  <span className="skeleton" style={{ width: '60%' }} />
                </li>
              )}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
