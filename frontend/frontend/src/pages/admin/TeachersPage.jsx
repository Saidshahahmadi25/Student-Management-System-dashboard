// pages/admin/TeachersPage.jsx
// Admin: list of teachers with their student and assignment counts. Add / edit / delete.

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClipboardList, Pencil, Trash2, Users } from 'lucide-react'
import { teachersApi, usersApi } from '../../api/endpoints'
import { getErrorMessage } from '../../api/client'
import useFetch from '../../hooks/useFetch'
import useTableQuery from '../../hooks/useTableQuery'
import { useToast } from '../../context/ToastContext'
import { formatDate } from '../../utils/format'
import DataTable from '../../components/ui/DataTable'
import Pagination from '../../components/ui/Pagination'
import { PillTabs, SearchInput } from '../../components/ui/Filters'
import { Person } from '../../components/ui/Avatar'
import StatusChip from '../../components/ui/StatusChip'
import { RowMenu } from '../../components/ui/Dropdown'
import { AddButton, PageHeader } from '../../components/ui/Misc'
import { ConfirmDialog } from '../../components/ui/Modal'
import UserForm from '../../components/forms/UserForm'

const STATUS = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export default function TeachersPage() {
  const toast = useToast()
  const navigate = useNavigate()
  const { query, setFilter, setPage, searchText, setSearchText } = useTableQuery({ search: '', status: '', page: 1 })
  const list = useFetch(() => teachersApi.list({ ...query, limit: 10 }), [query.search, query.status, query.page])

  const [editing, setEditing] = useState(null)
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
      // e.g. 409: the teacher still owns assignments
      toast.error(getErrorMessage(err))
      setDeleting(null)
    } finally {
      setBusy(false)
    }
  }

  const columns = [
    { header: 'Teacher', render: (t) => <Person name={t.name} sub={t.email} src={t.avatar} /> },
    { header: 'Students', render: (t) => <span className="strong">{t.studentCount}</span> },
    { header: 'Assignments', render: (t) => <span className="strong">{t.assignmentCount}</span> },
    { header: 'Phone', render: (t) => t.phone || <span className="muted">—</span> },
    { header: 'Status', render: (t) => <StatusChip status={t.status} /> },
    { header: 'Joined', render: (t) => <span className="nowrap">{formatDate(t.createdAt)}</span> },
    {
      header: '',
      className: 'col-actions',
      render: (t) => (
        <RowMenu
          items={[
            { label: 'Their students', icon: Users, onClick: () => navigate(`/admin/students?teacher=${t._id}`) },
            { label: 'Their assignments', icon: ClipboardList, onClick: () => navigate(`/admin/assignments?teacher=${t._id}`) },
            { label: 'Edit', icon: Pencil, onClick: () => setEditing(t) },
            { label: 'Delete', icon: Trash2, danger: true, onClick: () => setDeleting(t) },
          ]}
        />
      ),
    },
  ]

  return (
    <div className="stack">
      <PageHeader
        title="Teachers"
        description="Teacher accounts, how many students they have and how much work they have set."
        actions={<AddButton onClick={() => setEditing({})}>Add teacher</AddButton>}
      />

      <div className="card">
        <div className="toolbar">
          <SearchInput value={searchText} onChange={setSearchText} placeholder="Search name or email" />
          <PillTabs options={STATUS} value={query.status} onChange={setFilter('status')} label="Status" />
        </div>
        <DataTable
          columns={columns}
          rows={list.data?.data}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          emptyIcon={Users}
          emptyTitle="No teachers found"
          emptyText="Try another search, or add a teacher."
        />
        <Pagination pagination={list.data?.pagination} onChange={setPage} />
      </div>

      <UserForm open={editing !== null} onClose={() => setEditing(null)} user={editing?._id ? editing : null} fixedRole="teacher" onSaved={list.reload} />
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete teacher?"
        message={`${deleting?.name}'s students will be unlinked. A teacher who still owns assignments can't be deleted — set them to inactive instead.`}
        loading={busy}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  )
}
