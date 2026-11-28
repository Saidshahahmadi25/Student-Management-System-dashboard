// pages/student/MySubmissions.jsx
// Everything this student has handed in, newest first.

import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { FileCheck } from 'lucide-react'
import { submissionsApi } from '../../api/endpoints'
import useFetch from '../../hooks/useFetch'
import useTableQuery from '../../hooks/useTableQuery'
import { formatDateTime, percent } from '../../utils/format'
import DataTable from '../../components/ui/DataTable'
import Pagination from '../../components/ui/Pagination'
import { PillTabs, SearchInput } from '../../components/ui/Filters'
import StatusChip from '../../components/ui/StatusChip'
import { PageHeader } from '../../components/ui/Misc'
import SubmitModal from '../../components/forms/SubmitModal'

const STATUS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Awaiting review' },
  { value: 'reviewed', label: 'Graded' },
]

export default function MySubmissions() {
  const { refreshBadges } = useOutletContext()
  const { query, setFilter, setPage, searchText, setSearchText } = useTableQuery({ search: '', status: '', page: 1 })
  const list = useFetch(() => submissionsApi.mine({ ...query, limit: 10 }), [query.search, query.status, query.page])
  const [open, setOpen] = useState(null)

  const columns = [
    {
      header: 'Assignment',
      render: (s) => (
        <div style={{ minWidth: 180 }}>
          <div className="cell-title">{s.assignment?.title || 'Deleted assignment'}</div>
          <div className="cell-sub">
            {s.assignment?.subject} · {s.assignment?.createdBy?.name}
          </div>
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
    { header: 'Status', render: (s) => <StatusChip status={s.status} label={s.status === 'pending' ? 'Awaiting review' : 'Graded'} /> },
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
      render: (s) =>
        s.assignment && (
          <button className="btn btn-secondary btn-sm" onClick={() => setOpen(s)}>
            {s.status === 'reviewed' ? 'View' : 'Edit'}
          </button>
        ),
    },
  ]

  return (
    <div className="stack">
      <PageHeader title="My Submissions" description="Work you have handed in. You can edit a submission until it is graded." />

      <div className="card">
        <div className="toolbar">
          <SearchInput value={searchText} onChange={setSearchText} placeholder="Search assignment" />
          <PillTabs options={STATUS} value={query.status} onChange={setFilter('status')} label="Status" />
        </div>
        <DataTable
          columns={columns}
          rows={list.data?.data}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          emptyIcon={FileCheck}
          emptyTitle="No submissions yet"
          emptyText="Open Assignments to hand in your first piece of work."
        />
        <Pagination pagination={list.data?.pagination} onChange={setPage} />
      </div>

      <SubmitModal
        open={Boolean(open)}
        onClose={() => setOpen(null)}
        assignment={open?.assignment}
        submission={open}
        onSaved={() => {
          list.reload()
          refreshBadges()
        }}
      />
    </div>
  )
}
