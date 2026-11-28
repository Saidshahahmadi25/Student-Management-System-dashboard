// pages/admin/UsersPage.jsx
// Admin: every account (admins, teachers, students). Filter by role and status.

import { useState } from 'react'
import { Pencil, Trash2, UserCog } from 'lucide-react'
import { usersApi } from '../../api/endpoints'
import { getErrorMessage } from '../../api/client'
import useFetch from '../../hooks/useFetch'
import useTableQuery from '../../hooks/useTableQuery'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { formatDate, timeAgo } from '../../utils/format'
import DataTable from '../../components/ui/DataTable'
import Pagination from '../../components/ui/Pagination'
import { PillTabs, SearchInput, SelectFilter } from '../../components/ui/Filters'
import { Person } from '../../components/ui/Avatar'
import StatusChip from '../../components/ui/StatusChip'
import { RowMenu } from '../../components/ui/Dropdown'
import { AddButton, PageHeader } from '../../components/ui/Misc'
import { ConfirmDialog } from '../../components/ui/Modal'
import UserForm from '../../components/forms/UserForm'

const ROLES = [
  { value: '', label: 'All' },
  { value: 'admin', label: 'Admins' },
  { value: 'teacher', label: 'Teachers' },
  { value: 'student', label: 'Students' },
]
const STATUS = [
  { value: '', label: 'Any status' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export default function UsersPage() {
  const { user: me } = useAuth()
  const toast = useToast()
  const { query, setFilter, setPage, searchText, setSearchText } = useTableQuery({ search: '', role: '', status: '', page: 1 })
  const list = useFetch(() => usersApi.list({ ...query, limit: 10 }), [query.search, query.role, query.status, query.page])

  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)

  const confirmDelete = async () => {
    setBusy(true)
    try {
      await usersApi.remove(deleting._id)
      toast.success(`${deleting.name} was deleted`)
      list.reload()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setDeleting(null)
      setBusy(false)
    }
  }

  const columns = [
    {
      header: 'User',
      render: (u) => <Person name={u._id === me._id ? `${u.name} (you)` : u.name} sub={u.email} src={u.avatar} />,
    },
    { header: 'Role', render: (u) => <StatusChip status={u.role} dot={false} /> },
    {
      header: 'Teacher',
      render: (u) => (u.role === 'student' ? u.teacher?.name || <span className="muted">Not assigned</span> : <span className="muted">—</span>),
    },
    { header: 'Status', render: (u) => <StatusChip status={u.status} /> },
    { header: 'Last login', render: (u) => <span className="nowrap">{u.lastLogin ? timeAgo(u.lastLogin) : 'Never'}</span> },
    { header: 'Joined', render: (u) => <span className="nowrap">{formatDate(u.createdAt)}</span> },
    {
      header: '',
      className: 'col-actions',
      render: (u) => (
        <RowMenu
          items={[
            { label: 'Edit', icon: Pencil, onClick: () => setEditing(u) },
            { label: 'Delete', icon: Trash2, danger: true, onClick: () => setDeleting(u), hidden: u._id === me._id },
          ]}
        />
      ),
    },
  ]

  return (
    <div className="stack">
      <PageHeader
        title="User Management"
        description="Create accounts, change roles, reset passwords and deactivate access."
        actions={<AddButton onClick={() => setEditing({})}>Add user</AddButton>}
      />

      <div className="card">
        <div className="toolbar">
          <PillTabs options={ROLES} value={query.role} onChange={setFilter('role')} label="Role" />
          <div className="toolbar-spacer" />
          <SearchInput value={searchText} onChange={setSearchText} placeholder="Search name or email" />
          <SelectFilter value={query.status} onChange={setFilter('status')} options={STATUS} label="Status" />
        </div>
        <DataTable columns={columns} rows={list.data?.data} loading={list.loading} error={list.error} onRetry={list.reload} emptyIcon={UserCog} emptyTitle="No users found" />
        <Pagination pagination={list.data?.pagination} onChange={setPage} />
      </div>

      <UserForm open={editing !== null} onClose={() => setEditing(null)} user={editing?._id ? editing : null} onSaved={list.reload} />
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete user?"
        message={`This permanently deletes ${deleting?.name}'s account${deleting?.role === 'student' ? ' and their submissions' : ''}. This cannot be undone.`}
        loading={busy}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  )
}
