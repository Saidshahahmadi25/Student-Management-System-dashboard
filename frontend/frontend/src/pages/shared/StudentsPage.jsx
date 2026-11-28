// pages/shared/StudentsPage.jsx
// Admin  -> "Students": every student, filter by teacher, add/edit/delete.
// Teacher -> "My Students": only students linked to this teacher (the API enforces it), read-only.

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { GraduationCap, Pencil, Trash2 } from 'lucide-react'
import { studentsApi, teachersApi, usersApi } from '../../api/endpoints'
import { getErrorMessage } from '../../api/client'
import useFetch from '../../hooks/useFetch'
import useTableQuery from '../../hooks/useTableQuery'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { formatDate } from '../../utils/format'
import DataTable from '../../components/ui/DataTable'
import Pagination from '../../components/ui/Pagination'
import { PillTabs, SearchInput, SelectFilter } from '../../components/ui/Filters'
import { Person } from '../../components/ui/Avatar'
import StatusChip from '../../components/ui/StatusChip'
import { RowMenu } from '../../components/ui/Dropdown'
import { AddButton, PageHeader, Progress, ScoreText } from '../../components/ui/Misc'
import { ConfirmDialog } from '../../components/ui/Modal'
import UserForm from '../../components/forms/UserForm'

const STATUS = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export default function StudentsPage() {
  const { user } = useAuth()
  const isAdmin = user.role === 'admin'
  const toast = useToast()
  const navigate = useNavigate()

  const { query, setFilter, setPage, searchText, setSearchText } = useTableQuery({ search: '', status: '', teacher: '', page: 1 })
  const list = useFetch(() => studentsApi.list({ ...query, limit: 10 }), [query.search, query.status, query.teacher, query.page])
  const teachers = useFetch(() => (isAdmin ? teachersApi.list({ limit: 100 }) : Promise.resolve({ data: [] })), [isAdmin])

  const [editing, setEditing] = useState(null) // null = closed, {} = new, student = edit
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)

  const confirmDelete = async () => {
    setBusy(true)
    try {
      await usersApi.remove(deleting._id)
      toast.success(`${deleting.name} was deleted`)
      setDeleting(null)
      list.reload()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const columns = [
    { header: 'Student', render: (s) => <Person name={s.name} sub={s.email} src={s.avatar} /> },
    isAdmin && {
      header: 'Teacher',
      render: (s) => (s.teacher ? s.teacher.name : <StatusChip tone="warning" label="Not assigned" dot={false} />),
    },
    { header: 'Assigned', render: (s) => s.progress.assigned },
    { header: 'Submitted', render: (s) => <Progress value={s.progress.submitted} max={s.progress.assigned} /> },
    { header: 'Avg. score', render: (s) => <ScoreText value={s.progress.avgScore} /> },
    { header: 'Status', render: (s) => <StatusChip status={s.status} /> },
    { header: 'Joined', render: (s) => <span className="nowrap">{formatDate(s.createdAt)}</span> },
    {
      header: '',
      className: 'col-actions',
      render: (s) => (
        <RowMenu
          items={[
            {
              label: 'View submissions',
              icon: GraduationCap,
              onClick: () => navigate(`/${user.role}/submissions?search=${encodeURIComponent(s.email)}`),
            },
            { label: 'Edit', icon: Pencil, onClick: () => setEditing(s), hidden: !isAdmin },
            { label: 'Delete', icon: Trash2, danger: true, onClick: () => setDeleting(s), hidden: !isAdmin },
          ]}
        />
      ),
    },
  ].filter(Boolean)

  const teacherOptions = [
    { value: '', label: 'All teachers' },
    { value: 'none', label: 'No teacher' },
    ...(teachers.data?.data || []).map((t) => ({ value: t._id, label: t.name })),
  ]

  return (
    <div className="stack">
      <PageHeader
        title={isAdmin ? 'Students' : 'My Students'}
        description={isAdmin ? 'Every student account, their teacher and their progress.' : 'Students linked to you and how they are doing.'}
        actions={isAdmin && <AddButton onClick={() => setEditing({})}>Add student</AddButton>}
      />

      <div className="card">
        <div className="toolbar">
          <SearchInput value={searchText} onChange={setSearchText} placeholder="Search name or email" />
          <PillTabs options={STATUS} value={query.status} onChange={setFilter('status')} label="Status" />
          {isAdmin && <SelectFilter value={query.teacher} onChange={setFilter('teacher')} options={teacherOptions} label="Teacher" />}
        </div>
        <DataTable
          columns={columns}
          rows={list.data?.data}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          emptyIcon={GraduationCap}
          emptyTitle="No students found"
          emptyText={isAdmin ? 'Try other filters, or add a student.' : 'Ask an admin to link students to your account.'}
        />
        <Pagination pagination={list.data?.pagination} onChange={setPage} />
      </div>

      <UserForm
        open={editing !== null}
        onClose={() => setEditing(null)}
        user={editing?._id ? editing : null}
        fixedRole="student"
        onSaved={list.reload}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete student?"
        message={`This permanently deletes ${deleting?.name} and all of their submissions. This cannot be undone.`}
        loading={busy}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  )
}
