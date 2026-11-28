// pages/shared/SubmissionsPage.jsx
// Admin / teacher: every submission they're allowed to see, pending first.
// Open one to read the answer and give a grade.

import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { FileCheck, Star } from 'lucide-react'
import { assignmentsApi, submissionsApi } from '../../api/endpoints'
import useFetch from '../../hooks/useFetch'
import useTableQuery from '../../hooks/useTableQuery'
import { useAuth } from '../../context/AuthContext'
import { formatDateTime, percent } from '../../utils/format'
import DataTable from '../../components/ui/DataTable'
import Pagination from '../../components/ui/Pagination'
import { PillTabs, SearchInput, SelectFilter } from '../../components/ui/Filters'
import { Person } from '../../components/ui/Avatar'
import StatusChip from '../../components/ui/StatusChip'
import { PageHeader } from '../../components/ui/Misc'
import ReviewModal from '../../components/forms/ReviewModal'

const STATUS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'reviewed', label: 'Reviewed' },
]

export default function SubmissionsPage() {
  const { user } = useAuth()
  const { refreshBadges } = useOutletContext()
  const { query, setFilter, setPage, searchText, setSearchText } = useTableQuery({ search: '', status: '', assignment: '', late: '', page: 1 })

  const list = useFetch(
    () => submissionsApi.list({ ...query, limit: 10 }),
    [query.search, query.status, query.assignment, query.late, query.page],
  )
  const assignments = useFetch(() => assignmentsApi.list({ limit: 100 }), [])
  const [reviewing, setReviewing] = useState(null)

  const afterReview = () => {
    list.reload()
    refreshBadges()
  }

  const columns = [
    { header: 'Student', render: (s) => <Person name={s.student.name} sub={s.student.email} src={s.student.avatar} /> },
    {
      header: 'Assignment',
      render: (s) => (
        <div style={{ minWidth: 160 }}>
          <div className="cell-title">{s.assignment.title}</div>
          <div className="cell-sub">{s.assignment.subject}</div>
        </div>
      ),
    },
    {
      header: 'Submitted',
      render: (s) => (
        <div className="nowrap">
          <div>{formatDateTime(s.submittedAt)}</div>
          {s.isLate && <span className="cell-sub text-danger">Late</span>}
        </div>
      ),
    },
    { header: 'Status', render: (s) => <StatusChip status={s.status} /> },
    {
      header: 'Grade',
      render: (s) =>
        s.status === 'reviewed' ? (
          <span className="nowrap">
            <strong style={{ color: 'var(--text)' }}>
              {s.grade}/{s.assignment.totalMarks}
            </strong>{' '}
            <span className="muted small">({percent(s.grade, s.assignment.totalMarks)}%)</span>
          </span>
        ) : (
          <span className="muted">—</span>
        ),
    },
    {
      header: '',
      className: 'col-actions',
      render: (s) => (
        <button className={`btn btn-sm ${s.status === 'pending' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setReviewing(s)}>
          {s.status === 'pending' ? (
            <>
              <Star size={14} /> Grade
            </>
          ) : (
            'View'
          )}
        </button>
      ),
    },
  ]

  const assignmentOptions = [
    { value: '', label: 'All assignments' },
    ...(assignments.data?.data || []).map((a) => ({ value: a._id, label: a.title })),
  ]

  return (
    <div className="stack">
      <PageHeader
        title="Submissions"
        description={user.role === 'admin' ? 'Every submission in the school.' : 'Work handed in for your assignments. Pending ones are listed first.'}
      />

      <div className="card">
        <div className="toolbar">
          <SearchInput value={searchText} onChange={setSearchText} placeholder="Search student" />
          <PillTabs options={STATUS} value={query.status} onChange={setFilter('status')} label="Status" />
          <SelectFilter value={query.assignment} onChange={setFilter('assignment')} options={assignmentOptions} label="Assignment" />
          <label className="toggle">
            <input type="checkbox" checked={query.late === 'true'} onChange={(e) => setFilter('late')(e.target.checked ? 'true' : '')} />
            Late only
          </label>
        </div>
        <DataTable
          columns={columns}
          rows={list.data?.data}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          emptyIcon={FileCheck}
          emptyTitle={query.status === 'pending' ? 'Nothing waiting for review' : 'No submissions found'}
          emptyText={query.status === 'pending' ? 'You are all caught up.' : 'Try other filters.'}
        />
        <Pagination pagination={list.data?.pagination} onChange={setPage} />
      </div>

      <ReviewModal open={Boolean(reviewing)} onClose={() => setReviewing(null)} submission={reviewing} onSaved={afterReview} />
    </div>
  )
}
