// pages/teacher/TeacherOverview.jsx
// Teacher home: my numbers, submission trend for my assignments,
// the review queue and upcoming deadlines.

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CircleCheck, ClipboardList, GraduationCap, Hourglass } from 'lucide-react'
import { assignmentsApi, dashboardApi, submissionsApi } from '../../api/endpoints'
import useFetch from '../../hooks/useFetch'
import { useAuth } from '../../context/AuthContext'
import { dueLabel, firstName, greeting, timeAgo } from '../../utils/format'
import StatCard from '../../components/ui/StatCard'
import TrendChart from '../../components/charts/TrendChart'
import DonutChart from '../../components/charts/DonutChart'
import ActivityFeed from '../../components/dashboard/ActivityFeed'
import { Person } from '../../components/ui/Avatar'
import StatusChip from '../../components/ui/StatusChip'
import { Progress } from '../../components/ui/Misc'
import { EmptyState, ErrorState } from '../../components/ui/States'

export default function TeacherOverview() {
  const { user } = useAuth()
  const [range, setRange] = useState(30)

  const stats = useFetch(() => dashboardApi.stats(), [])
  const trends = useFetch(() => dashboardApi.trends(range), [range])
  const activity = useFetch(() => dashboardApi.activity(8), [])
  const queue = useFetch(() => submissionsApi.list({ status: 'pending', limit: 5 }), [])
  const upcoming = useFetch(() => assignmentsApi.list({ status: 'upcoming', limit: 50 }), [])

  const s = stats.data?.stats
  const loading = stats.loading && !s
  const nextDeadlines = [...(upcoming.data?.data || [])]
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
    .slice(0, 5)

  return (
    <div className="stack">
      <section className="hero">
        <div>
          <h2>
            {greeting()}, {firstName(user.name)}
          </h2>
          <p>
            {s
              ? s.pendingSubmissions.value
                ? `You have ${s.pendingSubmissions.value} submission${s.pendingSubmissions.value === 1 ? '' : 's'} waiting for a grade.`
                : 'You are all caught up on grading. Nice work!'
              : 'Here is how your classes are doing.'}
          </p>
        </div>
        <Link to="/teacher/submissions?status=pending" className="btn btn-lime">
          Start grading
        </Link>
      </section>

      {stats.error && !s ? (
        <div className="card">
          <ErrorState message={stats.error} onRetry={stats.reload} />
        </div>
      ) : (
        <div className="stats-grid">
          <StatCard label="My students" icon={GraduationCap} value={s?.assignedStudents.value} loading={loading} footer={<><strong>+{s?.assignedStudents.recent ?? 0}</strong> joined in 30 days</>} to="/teacher/students" />
          <StatCard label="Assignments created" icon={ClipboardList} tone="amber" value={s?.assignmentsCreated.value} loading={loading} footer={<><strong>+{s?.assignmentsCreated.recent ?? 0}</strong> in the last 30 days</>} to="/teacher/assignments" />
          <StatCard label="Pending submissions" icon={Hourglass} tone="red" value={s?.pendingSubmissions.value} loading={loading} footer="Waiting for your grade" to="/teacher/submissions?status=pending" />
          <StatCard label="Reviewed submissions" icon={CircleCheck} tone="blue" value={s?.reviewedSubmissions.value} loading={loading} footer={<><strong>{s?.reviewedSubmissions.recent ?? 0}</strong> from the last 30 days</>} to="/teacher/submissions?status=reviewed" />
        </div>
      )}

      <div className="grid-2-1">
        <TrendChart title="Submissions received" data={trends.data} range={range} onRangeChange={setRange} loading={trends.loading} error={trends.error} onRetry={trends.reload} />
        <DonutChart
          title="Grading progress"
          centerLabel="Submissions"
          loading={stats.loading}
          segments={
            s && [
              { name: 'Reviewed', value: s.reviewedSubmissions.value, color: 'var(--chart-current)' },
              { name: 'Pending', value: s.pendingSubmissions.value, color: 'var(--warning)' },
            ]
          }
        />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <span className="card-label">Review queue</span>
            <Link to="/teacher/submissions?status=pending" className="btn btn-ghost btn-sm">
              Open all
            </Link>
          </div>
          {queue.error && !queue.data ? (
            <ErrorState message={queue.error} onRetry={queue.reload} />
          ) : queue.data?.data.length === 0 ? (
            <EmptyState title="Nothing to grade" text="New submissions from your students will appear here." />
          ) : (
            <ul className="list">
              {(queue.data?.data || []).map((sub) => (
                <li key={sub._id} className="list-row">
                  <div className="list-row-main">
                    <Person name={sub.student.name} sub={sub.assignment.title} src={sub.student.avatar} />
                  </div>
                  {sub.isLate && <StatusChip status="late" />}
                  <span className="muted small nowrap">{timeAgo(sub.submittedAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-label">Upcoming deadlines</span>
            <Link to="/teacher/assignments?status=upcoming" className="btn btn-ghost btn-sm">
              All assignments
            </Link>
          </div>
          {upcoming.error && !upcoming.data ? (
            <ErrorState message={upcoming.error} onRetry={upcoming.reload} />
          ) : upcoming.data && nextDeadlines.length === 0 ? (
            <EmptyState title="No upcoming deadlines" text="Create an assignment to get started." />
          ) : (
            <ul className="list">
              {nextDeadlines.map((a) => (
                <li key={a._id} className="list-row">
                  <div className="list-row-main">
                    <div className="cell-title truncate">{a.title}</div>
                    <div className="cell-sub">
                      {a.subject} · {dueLabel(a.dueDate)}
                    </div>
                  </div>
                  <div style={{ width: 140 }}>
                    <Progress value={a.submittedCount} max={a.studentCount} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <ActivityFeed items={activity.data?.data} loading={activity.loading} error={activity.error} onRetry={activity.reload} />
    </div>
  )
}
