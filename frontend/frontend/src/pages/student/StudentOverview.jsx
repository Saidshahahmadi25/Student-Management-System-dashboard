// pages/student/StudentOverview.jsx
// Student home: my assignment numbers, what's due next, my recent scores and activity.

import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { BookOpen, CircleCheck, Hourglass, Send } from 'lucide-react'
import { assignmentsApi, dashboardApi, submissionsApi } from '../../api/endpoints'
import useFetch from '../../hooks/useFetch'
import { useAuth } from '../../context/AuthContext'
import { dueLabel, firstName, greeting, isPast, percent } from '../../utils/format'
import StatCard from '../../components/ui/StatCard'
import BarChartCard from '../../components/charts/BarChartCard'
import ActivityFeed from '../../components/dashboard/ActivityFeed'
import StatusChip from '../../components/ui/StatusChip'
import SubmitModal from '../../components/forms/SubmitModal'
import { EmptyState, ErrorState } from '../../components/ui/States'

const scoreColor = (d) => (d.score >= 75 ? 'var(--chart-current)' : d.score >= 50 ? 'var(--warning)' : 'var(--danger)')

export default function StudentOverview() {
  const { user } = useAuth()
  const { refreshBadges } = useOutletContext()
  const [selected, setSelected] = useState(null)

  const stats = useFetch(() => dashboardApi.stats(), [])
  const todo = useFetch(() => assignmentsApi.list({ status: 'pending', limit: 5 }), [])
  const results = useFetch(() => submissionsApi.mine({ status: 'reviewed', limit: 12 }), [])
  const activity = useFetch(() => dashboardApi.activity(6), [])

  const s = stats.data?.stats
  const loading = stats.loading && !s

  const scores = [...(results.data?.data || [])]
    .filter((sub) => sub.assignment)
    .reverse() // oldest first, so the chart reads left to right
    .map((sub) => ({
      name: sub.assignment.title.length > 14 ? `${sub.assignment.title.slice(0, 13)}…` : sub.assignment.title,
      score: percent(sub.grade, sub.assignment.totalMarks),
    }))

  const afterSubmit = () => {
    stats.reload()
    todo.reload()
    activity.reload()
    refreshBadges()
  }

  return (
    <div className="stack">
      <section className="hero">
        <div>
          <h2>
            {greeting()}, {firstName(user.name)}
          </h2>
          <p>
            {s
              ? s.pendingAssignments.value
                ? `You have ${s.pendingAssignments.value} assignment${s.pendingAssignments.value === 1 ? '' : 's'} to hand in${s.pendingAssignments.overdue ? ` — ${s.pendingAssignments.overdue} overdue` : ''}.`
                : 'You have handed in everything. Great job!'
              : 'Here is your work at a glance.'}
          </p>
        </div>
        <Link to="/student/assignments?status=pending" className="btn btn-lime">
          View my to-do list
        </Link>
      </section>

      {stats.error && !s ? (
        <div className="card">
          <ErrorState message={stats.error} onRetry={stats.reload} />
        </div>
      ) : (
        <div className="stats-grid">
          <StatCard label="Available assignments" icon={BookOpen} value={s?.availableAssignments.value} loading={loading} footer={<><strong>+{s?.availableAssignments.recent ?? 0}</strong> new in 30 days</>} to="/student/assignments" />
          <StatCard label="Pending" icon={Hourglass} tone="red" value={s?.pendingAssignments.value} loading={loading} footer={s?.pendingAssignments.overdue ? <><strong>{s.pendingAssignments.overdue}</strong> overdue</> : 'Nothing overdue'} to="/student/assignments?status=pending" />
          <StatCard label="Submitted" icon={Send} tone="blue" value={s?.submittedAssignments.value} loading={loading} footer={<><strong>{s?.submittedAssignments.awaitingReview ?? 0}</strong> waiting for a grade</>} to="/student/submissions" />
          <StatCard label="Reviewed" icon={CircleCheck} tone="amber" value={s?.reviewedAssignments.value} loading={loading} footer={s?.reviewedAssignments.avgScore != null ? <>Average score <strong>{s.reviewedAssignments.avgScore}%</strong></> : 'No grades yet'} to="/student/results" />
        </div>
      )}

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <span className="card-label">Due next</span>
            <Link to="/student/assignments?status=pending" className="btn btn-ghost btn-sm">
              See all
            </Link>
          </div>
          {todo.error && !todo.data ? (
            <ErrorState message={todo.error} onRetry={todo.reload} />
          ) : todo.data?.data.length === 0 ? (
            <EmptyState icon={CircleCheck} title="Nothing to hand in" text="New assignments from your teacher will appear here." />
          ) : (
            <ul className="list">
              {(todo.data?.data || []).map((a) => (
                <li key={a._id} className="list-row">
                  <div className="list-row-main">
                    <div className="cell-title truncate">{a.title}</div>
                    <div className="cell-sub" style={{ color: isPast(a.dueDate) ? 'var(--danger)' : undefined }}>
                      {a.subject} · {dueLabel(a.dueDate)}
                    </div>
                  </div>
                  {isPast(a.dueDate) && <StatusChip status="overdue" />}
                  <button className="btn btn-primary btn-sm" onClick={() => setSelected(a)}>
                    Submit
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <BarChartCard
          title="My recent scores"
          subtitle="Percentage on each graded assignment"
          data={scores}
          xKey="name"
          yKey="score"
          yLabel="Score"
          unit="%"
          maxValue={100}
          colorFor={scoreColor}
        />
      </div>

      <ActivityFeed items={activity.data?.data} loading={activity.loading} error={activity.error} onRetry={activity.reload} />

      <SubmitModal open={Boolean(selected)} onClose={() => setSelected(null)} assignment={selected} submission={null} onSaved={afterSubmit} />
    </div>
  )
}
