// pages/shared/AssignmentsPage.jsx
// Admin  -> every assignment (filter by teacher).
// Teacher -> "My Assignments": only the ones they created (the API enforces it).

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClipboardList, FileCheck, Pencil, Trash2 } from 'lucide-react'
import { assignmentsApi, teachersApi } from '../../api/endpoints'
import { getErrorMessage } from '../../api/client'
import useFetch from '../../hooks/useFetch'
import useTableQuery from '../../hooks/useTableQuery'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { dueLabel, formatDate, isPast } from '../../utils/format'
import DataTable from '../../components/ui/DataTable'
import Pagination from '../../components/ui/Pagination'
import { PillTabs, SearchInput, SelectFilter } from '../../components/ui/Filters'
import StatusChip from '../../components/ui/StatusChip'
import { RowMenu } from '../../components/ui/Dropdown'
import { AddButton, PageHeader, Progress } from '../../components/ui/Misc'
import { ConfirmDialog } from '../../components/ui/Modal'
import AssignmentForm from '../../components/forms/AssignmentForm'

const STATUS = [
  { value: '', label: 'All' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'overdue', label: 'Past due' },
]

export default function AssignmentsPage() {
  const { user } = useAuth()
  const isAdmin = user.role === 'admin'
  const toast = useToast()
  const navigate = useNavigate()

  const { query, setFilter, setPage, searchText, setSearchText } = useTableQuery({ search: '', status: '', subject: '', teacher: '', page: 1 })
  const list = useFetch(
    () => assignmentsApi.list({ ...query, limit: 10 }),
    [query.search, query.status, query.subject, query.teacher, query.page],
  )
  const subjects = useFetch(() => assignmentsApi.subjects(), [])
  const teachers = useFetch(() => (isAdmin ? teachersApi.list({ limit: 100 }) : Promise.resolve({ data: [] })), [isAdmin])

  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)

  const afterSave = () => {
    list.reload()
    subjects.reload()
  }

  const confirmDelete = async () => {
    setBusy(true)
    try {
      await assignmentsApi.remove(deleting._id)
      toast.success('Assignment deleted')
      setDeleting(null)
      afterSave()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setBusy(false)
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
    isAdmin && { header: 'Teacher', render: (a) => a.createdBy?.name || '—' },
    {
      header: 'Due date',
      render: (a) => (
        <div className="nowrap">
          <div style={{ color: isPast(a.dueDate) ? 'var(--muted)' : 'var(--text)', fontWeight: 600 }}>{formatDate(a.dueDate)}</div>
          <div className="cell-sub">{dueLabel(a.dueDate, true)}</div>
        </div>
      ),
    },
    { header: 'Submitted', render: (a) => <Progress value={a.submittedCount} max={a.studentCount} /> },
    {
      header: 'Reviewed',
      render: (a) =>
        a.submittedCount === 0 ? (
          <span className="muted">—</span>
        ) : a.reviewedCount === a.submittedCount ? (
          <StatusChip status="reviewed" label="All graded" />
        ) : (
          <StatusChip status="pending" label={`${a.submittedCount - a.reviewedCount} to grade`} />
        ),
    },
    { header: 'Marks', render: (a) => a.totalMarks },
    {
      header: '',
      className: 'col-actions',
      render: (a) => (
        <RowMenu
          items={[
            { label: 'View submissions', icon: FileCheck, onClick: () => navigate(`/${user.role}/submissions?assignment=${a._id}`) },
            { label: 'Edit', icon: Pencil, onClick: () => setEditing(a) },
            { label: 'Delete', icon: Trash2, danger: true, onClick: () => setDeleting(a) },
          ]}
        />
      ),
    },
  ].filter(Boolean)

  const subjectOptions = [{ value: '', label: 'All subjects' }, ...(subjects.data?.data || []).map((s) => ({ value: s, label: s }))]
  const teacherOptions = [{ value: '', label: 'All teachers' }, ...(teachers.data?.data || []).map((t) => ({ value: t._id, label: t.name }))]

  return (
    <div className="stack">
      <PageHeader
        title={isAdmin ? 'Assignments' : 'My Assignments'}
        description={isAdmin ? 'All work set across the school.' : 'Work you have set and how many students have handed it in.'}
        actions={<AddButton onClick={() => setEditing({})}>New assignment</AddButton>}
      />

      <div className="card">
        <div className="toolbar">
          <SearchInput value={searchText} onChange={setSearchText} placeholder="Search title or subject" />
          <PillTabs options={STATUS} value={query.status} onChange={setFilter('status')} label="Due status" />
          <SelectFilter value={query.subject} onChange={setFilter('subject')} options={subjectOptions} label="Subject" />
          {isAdmin && <SelectFilter value={query.teacher} onChange={setFilter('teacher')} options={teacherOptions} label="Teacher" />}
        </div>
        <DataTable
          columns={columns}
          rows={list.data?.data}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          emptyIcon={ClipboardList}
          emptyTitle="No assignments found"
          emptyText="Try other filters, or create a new assignment."
        />
        <Pagination pagination={list.data?.pagination} onChange={setPage} />
      </div>

      <AssignmentForm open={editing !== null} onClose={() => setEditing(null)} assignment={editing?._id ? editing : null} onSaved={afterSave} />
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete assignment?"
        message={`"${deleting?.title}" and all ${deleting?.submittedCount ?? 0} of its submissions will be permanently deleted. This cannot be undone.`}
        loading={busy}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  )
}
