// pages/shared/ReportsPage.jsx
// Admin / teacher reports from GET /api/reports:
// headline rates, grade spread, subject averages, top students and a per-assignment table.
// "Export CSV" downloads the assignment table.

import { Download, Percent, Target, Timer, Trophy } from 'lucide-react'
import { reportsApi, teachersApi } from '../../api/endpoints'
import useFetch from '../../hooks/useFetch'
import useTableQuery from '../../hooks/useTableQuery'
import { useAuth } from '../../context/AuthContext'
import { downloadCsv, formatDate } from '../../utils/format'
import StatCard from '../../components/ui/StatCard'
import BarChartCard from '../../components/charts/BarChartCard'
import DataTable from '../../components/ui/DataTable'
import { SelectFilter } from '../../components/ui/Filters'
import { Person } from '../../components/ui/Avatar'
import { PageHeader, Progress, ScoreText } from '../../components/ui/Misc'
import { EmptyState, ErrorState } from '../../components/ui/States'

const scoreColor = (value) => (value >= 75 ? 'var(--chart-current)' : value >= 50 ? 'var(--warning)' : 'var(--danger)')
const BUCKET_COLORS = ['var(--danger)', 'var(--warning)', 'var(--warning)', 'var(--chart-current)', 'var(--chart-current)', 'var(--accent-strong)']

export default function ReportsPage() {
  const { user } = useAuth()
  const isAdmin = user.role === 'admin'
  const { query, setFilter } = useTableQuery({ teacher: '' })

  const report = useFetch(() => reportsApi.get({ teacher: query.teacher }), [query.teacher])
  const teachers = useFetch(() => (isAdmin ? teachersApi.list({ limit: 100 }) : Promise.resolve({ data: [] })), [isAdmin])

  const r = report.data?.data
  const loading = report.loading && !r

  const exportCsv = () =>
    downloadCsv(
      `assignment-report-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        { header: 'Assignment', value: (a) => a.title },
        { header: 'Subject', value: (a) => a.subject },
        { header: 'Teacher', value: (a) => a.owner },
        { header: 'Due date', value: (a) => formatDate(a.dueDate) },
        { header: 'Assigned', value: (a) => a.assigned },
        { header: 'Submitted', value: (a) => a.submitted },
        { header: 'Reviewed', value: (a) => a.reviewed },
        { header: 'Late', value: (a) => a.late },
        { header: 'Submission rate %', value: (a) => a.submissionRate },
        { header: 'Average score %', value: (a) => a.avgScore ?? '' },
      ],
      r.assignments,
    )

  const columns = [
    {
      header: 'Assignment',
      render: (a) => (
        <div style={{ minWidth: 170 }}>
          <div className="cell-title">{a.title}</div>
          <div className="cell-sub">
            {a.subject}
            {isAdmin && a.owner ? ` · ${a.owner}` : ''}
          </div>
        </div>
      ),
    },
    { header: 'Due', render: (a) => <span className="nowrap">{formatDate(a.dueDate)}</span> },
    { header: 'Submission rate', render: (a) => <Progress value={a.submitted} max={a.assigned} label={`${a.submissionRate}%`} /> },
    { header: 'Reviewed', render: (a) => `${a.reviewed}/${a.submitted}` },
    { header: 'Late', render: (a) => (a.late ? <span className="text-danger strong">{a.late}</span> : 0) },
    { header: 'Avg. score', render: (a) => <ScoreText value={a.avgScore} /> },
  ]

  const teacherOptions = [{ value: '', label: 'All teachers' }, ...(teachers.data?.data || []).map((t) => ({ value: t._id, label: t.name }))]

  return (
    <div className="stack">
      <PageHeader
        title="Reports"
        description={isAdmin ? 'How students are performing across the school.' : 'How your students are performing on your assignments.'}
        actions={
          <>
            {isAdmin && <SelectFilter value={query.teacher} onChange={setFilter('teacher')} options={teacherOptions} label="Teacher" />}
            <button className="btn btn-secondary" onClick={exportCsv} disabled={!r?.assignments.length}>
              <Download size={16} /> Export CSV
            </button>
          </>
        }
      />

      {report.error && !r ? (
        <div className="card">
          <ErrorState message={report.error} onRetry={report.reload} />
        </div>
      ) : r && r.assignments.length === 0 ? (
        <div className="card">
          <EmptyState title="No data to report yet" text="Reports appear once assignments have been created and submitted." />
        </div>
      ) : (
        <>
          <div className="stats-grid">
            <StatCard label="Submission rate" icon={Target} value={r?.summary.submissionRate} suffix="%" loading={loading} footer={r && <><strong>{r.summary.submitted}</strong> of {r.summary.assigned} handed in</>} />
            <StatCard label="Average score" icon={Trophy} tone="amber" value={r?.summary.avgScore} suffix="%" loading={loading} footer={r && <>across <strong>{r.summary.reviewed}</strong> graded submissions</>} />
            <StatCard label="On-time rate" icon={Timer} tone="blue" value={r?.summary.onTimeRate} suffix="%" loading={loading} footer={r && <><strong>{r.summary.late}</strong> late submissions</>} />
            <StatCard label="Review rate" icon={Percent} tone="red" value={r?.summary.reviewRate} suffix="%" loading={loading} footer={r && <><strong>{r.summary.submitted - r.summary.reviewed}</strong> still to grade</>} />
          </div>

          <div className="grid-2">
            <BarChartCard
              title="Grade distribution"
              subtitle="Number of graded submissions per score band"
              data={r?.gradeDistribution}
              xKey="label"
              yKey="count"
              yLabel="Submissions"
              colorFor={(d) => BUCKET_COLORS[r.gradeDistribution.indexOf(d)]}
            />
            <BarChartCard
              title="Average score by subject"
              data={r?.subjects.map((s) => ({ ...s, avgScore: s.avgScore ?? 0 }))}
              xKey="subject"
              yKey="avgScore"
              yLabel="Average score"
              unit="%"
              maxValue={100}
              horizontal
              colorFor={(d) => scoreColor(d.avgScore)}
            />
          </div>

          <div className="grid-2-1">
            <div className="card">
              <div className="card-header">
                <span className="card-label">Assignment results</span>
              </div>
              <DataTable columns={columns} rows={r?.assignments} loading={report.loading} error={report.error} onRetry={report.reload} />
            </div>

            <div className="card">
              <div className="card-header">
                <span className="card-label">Top students</span>
              </div>
              {r?.topStudents.length === 0 ? (
                <EmptyState title="No grades yet" />
              ) : (
                <ul className="list">
                  {(r?.topStudents || []).map((s, i) => (
                    <li key={s._id} className="list-row">
                      <span className="strong muted" style={{ width: 18 }}>
                        {i + 1}
                      </span>
                      <div className="list-row-main">
                        <Person name={s.name} sub={`${s.reviewed} graded`} src={s.avatar} />
                      </div>
                      <ScoreText value={s.avgScore} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
