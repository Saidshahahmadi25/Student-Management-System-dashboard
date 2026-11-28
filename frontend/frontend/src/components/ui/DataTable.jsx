// components/ui/DataTable.jsx
// One table component for every list page.
//
//   <DataTable
//     columns={[{ header: 'Name', render: (row) => row.name }, ...]}
//     rows={data} loading={loading} error={error} onRetry={reload}
//   />
//
// It shows skeleton rows while loading, an error box on failure,
// and an empty message when there are no rows.

import { EmptyState, ErrorState } from './States'

export default function DataTable({
  columns,
  rows,
  loading,
  error,
  onRetry,
  rowKey = '_id',
  emptyTitle = 'No records found',
  emptyText = 'Try changing the search or filters.',
  emptyIcon,
}) {
  const hasRows = rows && rows.length > 0

  if (error && !hasRows) return <ErrorState message={error} onRetry={onRetry} />
  if (!loading && !hasRows) return <EmptyState icon={emptyIcon} title={emptyTitle} text={emptyText} />

  return (
    <div className="table-wrap" aria-busy={loading}>
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((col, i) => (
              <th key={col.key || i} className={col.className} style={{ width: col.width }}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody style={{ opacity: loading && hasRows ? 0.55 : 1, transition: 'opacity .15s' }}>
          {!hasRows
            ? Array.from({ length: 5 }).map((_, r) => (
                <tr key={r}>
                  {columns.map((col, c) => (
                    <td key={c}>
                      <span className="skeleton" style={{ width: c === 0 ? '70%' : '50%' }} />
                    </td>
                  ))}
                </tr>
              ))
            : rows.map((row) => (
                <tr key={row[rowKey]}>
                  {columns.map((col, i) => (
                    <td key={col.key || i} className={col.className}>
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))}
        </tbody>
      </table>
    </div>
  )
}
