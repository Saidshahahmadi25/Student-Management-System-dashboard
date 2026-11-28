// pages/student/AvailableAssignments.jsx
// All assignments given to this student, with their own status on each one.
// Click "Submit" (or "View") to open the assignment.

import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { BookOpen } from 'lucide-react'
import { assignmentsApi } from '../../api/endpoints'
import useFetch from '../../hooks/useFetch'
import useTableQuery from '../../hooks/useTableQuery'
import { dueLabel, formatDate, isPast } from '../../utils/format'
import DataTable from '../../components/ui/DataTable'
import Pagination from '../../components/ui/Pagination'
import { PillTabs, SearchInput, SelectFilter } from '../../components/ui/Filters'
import StatusChip from '../../components/ui/StatusChip'
import { PageHeader } from '../../components/ui/Misc'
import SubmitModal from '../../components/forms/SubmitModal'

const STATUS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'To do' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'reviewed', label: 'Graded' },
]

// The student's own status for one assignment
export function MyStatus({ assignment }) {
  const sub = assignment.mySubmission
  if (sub?.status === 'reviewed') return <StatusChip status="reviewed" label="Graded" />
  if (sub) return <StatusChip status="submitted" label="Awaiting review" />
  if (isPast(assignment.dueDate)) return <StatusChip status="overdue" />
  return <StatusChip status="not-submitted" label="To do" />
}

export default function AvailableAssignments() {
  const { refreshBadges } = useOutletContext()
  const { query, setFilter, setPage, searchText, setSearchText } = useTableQuery({ search: '', status: '', subject: '', page: 1 })
  const list = useFetch(() => assignmentsApi.list({ ...query, limit: 10 }), [query.search, query.status, query.subject, query.page])
  const subjects = useFetch(() => assignmentsApi.subjects(), [])
  const [open, setOpen] = useState(null)

  // The list rows don't include the full submission text, so load the detail when opening
  const openAssignment = async (a) => {
    setOpen({ assignment: a, submission: null, loading: true })
    try {
      const { data } = await assignmentsApi.get(a._id)
      setOpen({ assignment: data, submission: data.mySubmission, loading: false })
    } catch {
      setOpen({ assignment: a, submission: a.mySubmission, loading: false })
    }
  }

  const columns = [
    {
      header: 'Assignment',
      render: (a) => (
        <div style={{ minWidth: 180 }}>
          <div className="cell-title">{a.title}</div>
          <div className="cell-sub">{a.subject}</div>
        </div>
      ),
    },
    { header: 'Teacher', render: (a) => a.createdBy?.name || '—' },
    {
      header: 'Due',
      render: (a) => (
        <div className="nowrap">
          <div style={{ fontWeight: 600, color: isPast(a.dueDate) && !a.mySubmission ? 'var(--danger)' : 'var(--text)' }}>{formatDate(a.dueDate)}</div>
          <div className="cell-sub">{dueLabel(a.dueDate)}</div>
        </div>
      ),
    },
    { header: 'Marks', render: (a) => (a.mySubmission?.status === 'reviewed' ? <strong style={{ color: 'var(--text)' }}>{a.mySubmission.grade}/{a.totalMarks}</strong> : a.totalMarks) },
    { header: 'Status', render: (a) => <MyStatus assignment={a} /> },
    {
      header: '',
      className: 'col-actions',
      render: (a) => (
        <button className={`btn btn-sm ${a.mySubmission ? 'btn-secondary' : 'btn-primary'}`} onClick={() => openAssignment(a)}>
          {a.mySubmission?.status === 'reviewed' ? 'View result' : a.mySubmission ? 'Edit' : 'Submit'}
        </button>
      ),
    },
  ]

  const subjectOptions = [{ value: '', label: 'All subjects' }, ...(subjects.data?.data || []).map((s) => ({ value: s, label: s }))]

  return (
    <div className="stack">
      <PageHeader title="Assignments" description="Everything your teachers have set for you, soonest due first." />

      <div className="card">
        <div className="toolbar">
          <PillTabs options={STATUS} value={query.status} onChange={setFilter('status')} label="Status" />
          <div className="toolbar-spacer" />
          <SearchInput value={searchText} onChange={setSearchText} placeholder="Search assignments" />
          <SelectFilter value={query.subject} onChange={setFilter('subject')} options={subjectOptions} label="Subject" />
        </div>
        <DataTable
          columns={columns}
          rows={list.data?.data}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          emptyIcon={BookOpen}
          emptyTitle={query.status === 'pending' ? 'Nothing to hand in' : 'No assignments found'}
          emptyText={query.status === 'pending' ? 'You are up to date.' : 'Try another filter.'}
        />
        <Pagination pagination={list.data?.pagination} onChange={setPage} />
      </div>

      <SubmitModal
        open={Boolean(open) && !open.loading}
        onClose={() => setOpen(null)}
        assignment={open?.assignment}
        submission={open?.submission}
        onSaved={() => {
          list.reload()
          refreshBadges()
        }}
      />
    </div>
  )
}
