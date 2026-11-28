// pages/student/MyResults.jsx
// Graded work only: summary numbers, a score chart and the feedback from each teacher.

import { useState } from 'react'
import { Award, Target, Trophy } from 'lucide-react'
import { submissionsApi } from '../../api/endpoints'
import useFetch from '../../hooks/useFetch'
import { formatDate, percent } from '../../utils/format'
import StatCard from '../../components/ui/StatCard'
import BarChartCard from '../../components/charts/BarChartCard'
import DataTable from '../../components/ui/DataTable'
import { PageHeader, ScoreText } from '../../components/ui/Misc'
import SubmitModal from '../../components/forms/SubmitModal'

const scoreColor = (d) => (d.score >= 75 ? 'var(--chart-current)' : d.score >= 50 ? 'var(--warning)' : 'var(--danger)')

export default function MyResults() {
  // Up to 100 graded results — plenty for one student's term
  const results = useFetch(() => submissionsApi.mine({ status: 'reviewed', limit: 100 }), [])
  const [open, setOpen] = useState(null)

  const rows = (results.data?.data || []).filter((s) => s.assignment).map((s) => ({ ...s, score: percent(s.grade, s.assignment.totalMarks) }))
  const loading = results.loading && !results.data

  const average = rows.length ? Math.round(rows.reduce((sum, r) => sum + r.score, 0) / rows.length) : null
  const best = rows.length ? rows.reduce((a, b) => (b.score > a.score ? b : a)) : null

  const chart = [...rows].reverse().map((r) => ({
    name: r.assignment.title.length > 14 ? `${r.assignment.title.slice(0, 13)}…` : r.assignment.title,
    score: r.score,
  }))

  const columns = [
    {
      header: 'Assignment',
      render: (s) => (
        <div style={{ minWidth: 170 }}>
          <div className="cell-title">{s.assignment.title}</div>
          <div className="cell-sub">{s.assignment.subject}</div>
        </div>
      ),
    },
    {
      header: 'Grade',
      render: (s) => (
        <strong className="nowrap" style={{ color: 'var(--text)' }}>
          {s.grade}/{s.assignment.totalMarks}
        </strong>
      ),
    },
    { header: 'Score', render: (s) => <ScoreText value={s.score} /> },
    { header: 'Feedback', render: (s) => <span className="truncate" style={{ display: 'block', maxWidth: 260 }}>{s.feedback || <span className="muted">—</span>}</span> },
    { header: 'Graded by', render: (s) => s.reviewedBy?.name || '—' },
    { header: 'Date', render: (s) => <span className="nowrap">{formatDate(s.reviewedAt)}</span> },
    {
      header: '',
      className: 'col-actions',
      render: (s) => (
        <button className="btn btn-secondary btn-sm" onClick={() => setOpen(s)}>
          Details
        </button>
      ),
    },
  ]

  return (
    <div className="stack">
      <PageHeader title="My Results" description="Grades and feedback from your teachers." />

      <div className="stats-grid">
        <StatCard label="Average score" icon={Target} value={average} suffix="%" loading={loading} footer={`across ${rows.length} graded assignment${rows.length === 1 ? '' : 's'}`} />
        <StatCard label="Best result" icon={Trophy} tone="amber" value={best?.score} suffix="%" loading={loading} footer={best ? best.assignment.title : 'No grades yet'} />
        <StatCard label="Graded assignments" icon={Award} tone="blue" value={rows.length} loading={loading} footer="Reviewed by your teachers" />
      </div>

      <BarChartCard title="Score per assignment" subtitle="Oldest to newest" data={chart} xKey="name" yKey="score" yLabel="Score" unit="%" maxValue={100} colorFor={scoreColor} />

      <div className="card">
        <div className="card-header">
          <span className="card-label">All results</span>
        </div>
        <DataTable
          columns={columns}
          rows={rows}
          loading={results.loading}
          error={results.error}
          onRetry={results.reload}
          emptyIcon={Trophy}
          emptyTitle="No grades yet"
          emptyText="Your results appear here once a teacher grades your work."
        />
      </div>

      <SubmitModal open={Boolean(open)} onClose={() => setOpen(null)} assignment={open?.assignment} submission={open} />
    </div>
  )
}
