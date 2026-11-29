// pages/admin/VisitorsPage.jsx
// Admin: the front-desk visitor register.
//
// Top to bottom:
//   1. Date range pills (Today / Yesterday / This week / This month / Custom)
//   2. Warning when visitors from earlier days were never checked out
//   3. Stat cards for the selected range (all real numbers from /api/visitors/stats)
//   4. Daily visitors chart + visits by purpose
//   5. Who is inside right now + busiest hours
//   6. The visitor records table (search, filters, check out, edit, delete, CSV export)
//   7. Daily summary: one row per day, click a day to open its records
//
// The selected range and filters live in the URL, so a refresh keeps them.

import { useState } from 'react'
import { CalendarDays, Clock, DoorOpen, Download, LogOut, Pencil, Timer, Trash2, TriangleAlert, Users } from 'lucide-react'
import { visitorsApi } from '../../api/endpoints'
import { getErrorMessage } from '../../api/client'
import useFetch from '../../hooks/useFetch'
import useTableQuery from '../../hooks/useTableQuery'
import { useToast } from '../../context/ToastContext'
import { PURPOSES, RANGE_OPTIONS, TIME_ZONE, getRange, purposeLabel, startOfToday, toDayText } from '../../config/visitors'
import { downloadCsv, formatDate, formatDateTime, formatDuration, formatTime, hourLabel, isSameDay } from '../../utils/format'
import StatCard from '../../components/ui/StatCard'
import TrendChart from '../../components/charts/TrendChart'
import DonutChart from '../../components/charts/DonutChart'
import BarChartCard from '../../components/charts/BarChartCard'
import DataTable from '../../components/ui/DataTable'
import Pagination from '../../components/ui/Pagination'
import { PillTabs, SearchInput, SelectFilter } from '../../components/ui/Filters'
import { Person } from '../../components/ui/Avatar'
import StatusChip from '../../components/ui/StatusChip'
import { RowMenu } from '../../components/ui/Dropdown'
import { AddButton, PageHeader, Progress } from '../../components/ui/Misc'
import { ConfirmDialog } from '../../components/ui/Modal'
import { EmptyState, ErrorState } from '../../components/ui/States'
import VisitorForm from '../../components/forms/VisitorForm'

const PURPOSE_FILTER = [{ value: '', label: 'All purposes' }, ...PURPOSES]
const STATUS_FILTER = [
  { value: '', label: 'Any status' },
  { value: 'inside', label: 'Inside' },
  { value: 'checked-out', label: 'Checked out' },
  { value: 'not-checked-out', label: 'Not checked out (earlier days)' },
]

// Minutes between check-in and check-out (or now, if still inside)
const stayMinutes = (v) => ((v.checkOut ? new Date(v.checkOut) : new Date()) - new Date(v.checkIn)) / 60000

// Busiest-hours chart: only show the part of the day that had visitors (at least 8 AM–5 PM)
const hourWindow = (byHour = []) => {
  const busy = byHour.filter((h) => h.count > 0).map((h) => h.hour)
  const first = Math.min(8, ...busy)
  const last = Math.max(17, ...busy)
  return byHour.slice(first, last + 1).map((h) => ({ label: hourLabel(h.hour), count: h.count }))
}

export default function VisitorsPage() {
  const toast = useToast()
  const { query, setFilter, setFilters, setPage, searchText, setSearchText } = useTableQuery({
    range: 'today',
    from: '',
    to: '',
    search: '',
    purpose: '',
    status: '',
    page: 1,
  })
  const [chartRange, setChartRange] = useState(30)

  // Exact start/end of the selected range, as ISO strings the backend understands
  const range = getRange(query.range, query.from, query.to)
  const from = range.start.toISOString()
  const to = range.end.toISOString()
  const todayStart = startOfToday().toISOString()

  // "Not checked out" looks at earlier days, so it ignores the date range
  const staleMode = query.status === 'not-checked-out'
  const listParams = {
    search: query.search,
    purpose: query.purpose,
    status: query.status,
    ...(staleMode ? { before: todayStart } : { from, to }),
  }

  const list = useFetch(() => visitorsApi.list({ ...listParams, page: query.page, limit: 10 }), [from, to, query.search, query.purpose, query.status, query.page])
  const stats = useFetch(() => visitorsApi.stats({ from, to, tz: TIME_ZONE, todayStart }), [from, to])
  const daily = useFetch(() => visitorsApi.daily(chartRange, TIME_ZONE), [chartRange])
  const inside = useFetch(() => visitorsApi.list({ status: 'inside', limit: 6 }), [])

  const [editing, setEditing] = useState(null) // {} = new visitor, a visitor = edit
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)
  const [checkingOut, setCheckingOut] = useState(null)
  const [exporting, setExporting] = useState(false)

  const refreshAll = () => {
    list.reload()
    stats.reload()
    daily.reload()
    inside.reload()
  }

  const checkOut = async (v) => {
    setCheckingOut(v._id)
    try {
      await visitorsApi.checkOut(v._id)
      toast.success(`${v.name} checked out`)
      refreshAll()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setCheckingOut(null)
    }
  }

  const confirmDelete = async () => {
    setBusy(true)
    try {
      await visitorsApi.remove(deleting._id)
      toast.success(`${deleting.name}'s entry was deleted`)
      refreshAll()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setDeleting(null)
      setBusy(false)
    }
  }

  // Downloads every record that matches the current range and filters
  const exportCsv = async () => {
    setExporting(true)
    try {
      const res = await visitorsApi.export(listParams)
      if (!res.data.length) return toast.error('There are no records to export for this selection')
      const name = staleMode ? 'not-checked-out' : `${toDayText(range.start)}_to_${toDayText(new Date(range.end - 1))}`
      downloadCsv(
        `visitors-${name}.csv`,
        [
          { header: 'Name', value: (v) => v.name },
          { header: 'Phone', value: (v) => v.phone },
          { header: 'ID number', value: (v) => v.idNumber },
          { header: 'Purpose', value: (v) => purposeLabel(v.purpose) },
          { header: 'Person to meet', value: (v) => v.hostName },
          { header: 'People', value: (v) => v.visitorsCount },
          { header: 'Check in', value: (v) => formatDateTime(v.checkIn) },
          { header: 'Check out', value: (v) => (v.checkOut ? formatDateTime(v.checkOut) : '') },
          { header: 'Stay (minutes)', value: (v) => (v.checkOut ? Math.round(stayMinutes(v)) : '') },
          { header: 'Status', value: (v) => (v.checkOut ? 'Checked out' : 'Inside') },
          { header: 'Notes', value: (v) => v.notes },
          { header: 'Entered by', value: (v) => v.createdBy?.name },
        ],
        res.data,
      )
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setExporting(false)
    }
  }

  // Switching to "Custom" starts from the range you were looking at; other ranges clear the dates
  const changeRange = (value) =>
    value === 'custom'
      ? setFilters({ range: 'custom', from: toDayText(range.start), to: toDayText(new Date(range.end - 1)) })
      : setFilters({ range: value, from: '', to: '' })

  // Opens one day's records (used by the daily summary)
  const openDay = (day) => setFilters({ range: 'custom', from: day, to: day, status: '' })

  const s = stats.data?.data
  const loading = stats.loading && !s
  const isStale = (v) => !v.checkOut && new Date(v.checkIn) < startOfToday()

  const statusCell = (v) =>
    isStale(v) ? <StatusChip tone="danger" label="Not checked out" /> : <StatusChip status={v.checkOut ? 'checked-out' : 'inside'} />

  const columns = [
    { header: 'Visitor', render: (v) => <Person name={v.name} sub={v.phone} /> },
    {
      header: 'Purpose',
      render: (v) => (
        <div>
          <div className="nowrap">{purposeLabel(v.purpose)}</div>
          {v.notes && <div className="cell-sub truncate" style={{ maxWidth: 180 }}>{v.notes}</div>}
        </div>
      ),
    },
    { header: 'To meet', render: (v) => v.hostName || <span className="muted">—</span> },
    { header: 'People', render: (v) => v.visitorsCount },
    {
      header: 'Check in',
      render: (v) => <span className="nowrap">{isSameDay(v.checkIn, new Date()) ? formatTime(v.checkIn) : formatDateTime(v.checkIn)}</span>,
    },
    {
      header: 'Check out',
      render: (v) =>
        v.checkOut ? (
          <span className="nowrap">{isSameDay(v.checkOut, v.checkIn) ? formatTime(v.checkOut) : formatDateTime(v.checkOut)}</span>
        ) : (
          <button className="btn btn-secondary btn-sm nowrap" onClick={() => checkOut(v)} disabled={checkingOut === v._id}>
            <LogOut size={14} /> {checkingOut === v._id ? 'Saving…' : 'Check out'}
          </button>
        ),
    },
    {
      header: 'Stay',
      render: (v) => <span className={`nowrap ${v.checkOut ? '' : 'muted'}`}>{formatDuration(stayMinutes(v))}{v.checkOut ? '' : ' so far'}</span>,
    },
    { header: 'Status', render: statusCell },
    {
      header: '',
      className: 'col-actions',
      render: (v) => (
        <RowMenu
          items={[
            { label: 'Check out now', icon: LogOut, onClick: () => checkOut(v), hidden: Boolean(v.checkOut) },
            { label: 'Edit', icon: Pencil, onClick: () => setEditing(v) },
            { label: 'Delete', icon: Trash2, danger: true, onClick: () => setDeleting(v) },
          ]}
        />
      ),
    },
  ]

  // Daily summary: newest day first
  const days = [...(daily.data?.points || [])].reverse()
  const busiestDay = Math.max(1, ...days.map((d) => d.current))

  return (
    <div className="stack">
      <PageHeader
        title="Visitors"
        description="Check visitors in and out, and see who came today or on any earlier day."
        actions={
          <>
            <button className="btn btn-secondary" onClick={exportCsv} disabled={exporting}>
              <Download size={16} /> {exporting ? 'Exporting…' : 'Export CSV'}
            </button>
            <AddButton onClick={() => setEditing({})}>Add visitor</AddButton>
          </>
        }
      />

      {/* 1. Date range */}
      <div className="toolbar">
        <PillTabs options={RANGE_OPTIONS} value={query.range} onChange={changeRange} label="Date range" />
        {query.range === 'custom' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <CalendarDays size={16} className="muted" />
            <input
              type="date"
              className="input"
              style={{ width: 'auto' }}
              aria-label="From date"
              value={query.from || toDayText(range.start)}
              max={toDayText(new Date())}
              onChange={(e) => setFilter('from')(e.target.value)}
            />
            <span className="muted small">to</span>
            <input
              type="date"
              className="input"
              style={{ width: 'auto' }}
              aria-label="To date"
              value={query.to || toDayText(new Date(range.end - 1))}
              max={toDayText(new Date())}
              onChange={(e) => setFilter('to')(e.target.value)}
            />
          </div>
        )}
      </div>

      {/* 2. Day-end check */}
      {s?.notCheckedOut > 0 && !staleMode && (
        <div className="alert alert-warning" role="status">
          <TriangleAlert size={16} />
          <span>
            <strong>{s.notCheckedOut}</strong> visitor{s.notCheckedOut === 1 ? '' : 's'} from earlier days {s.notCheckedOut === 1 ? 'was' : 'were'} never checked out.
          </span>
          <button className="btn btn-secondary btn-sm" onClick={() => setFilter('status')('not-checked-out')}>
            Show them
          </button>
        </div>
      )}

      {/* 3. Stat cards */}
      {stats.error && !s ? (
        <div className="card">
          <ErrorState message={stats.error} onRetry={stats.reload} />
        </div>
      ) : (
        <div className="stats-grid">
          <StatCard
            label={`Visitors ${range.label}`}
            icon={Users}
            value={s?.total}
            loading={loading}
            chip={s?.changePercent != null ? { text: `${Math.abs(s.changePercent)}%`, direction: s.changePercent > 0 ? 'up' : s.changePercent < 0 ? 'down' : 'flat' } : null}
            footer={s && <><strong>{s.people}</strong> people · {s.previousTotal} {range.compare}</>}
          />
          <StatCard
            label="Inside now"
            icon={DoorOpen}
            tone="amber"
            value={s?.insideNow.entries}
            loading={loading}
            footer={s && <><strong>{s.insideNow.people}</strong> people on the premises</>}
          />
          <StatCard
            label="Checked out"
            icon={LogOut}
            tone="blue"
            value={s?.checkedOut}
            loading={loading}
            footer={s && <><strong>{s.stillInside}</strong> still inside from {range.label}</>}
          />
          <StatCard
            label="Busiest hour"
            icon={Clock}
            tone="red"
            value={s ? (s.busiestHour ? hourLabel(s.busiestHour.hour) : '—') : null}
            loading={loading}
            footer={s?.busiestHour ? <><strong>{s.busiestHour.count}</strong> check-ins in that hour</> : 'No visitors yet'}
          />
          <StatCard
            label="Average stay"
            icon={Timer}
            value={s ? (s.avgStayMinutes == null ? '—' : formatDuration(s.avgStayMinutes)) : null}
            loading={loading}
            footer="for visitors who checked out"
          />
        </div>
      )}

      {/* 4. Charts */}
      <div className="grid-2-1">
        <TrendChart
          title="Daily visitors"
          tooltipLabel="Visitors"
          data={daily.data}
          range={chartRange}
          onRangeChange={setChartRange}
          loading={daily.loading}
          error={daily.error}
          onRetry={daily.reload}
        />
        <DonutChart
          title={`Purpose of visit · ${range.label}`}
          centerLabel="Visits"
          loading={stats.loading}
          segments={s && PURPOSES.map((p) => ({ name: p.label, color: p.color, value: s.byPurpose.find((b) => b.purpose === p.value)?.count || 0 })).filter((seg) => seg.value > 0)}
        />
      </div>

      {/* 5. Inside now + busiest hours */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <span className="card-label">Inside right now</span>
            {(inside.data?.pagination.total || 0) > 0 && (
              <button className="btn btn-ghost btn-sm" onClick={() => setFilter('status')('inside')}>
                View all {inside.data.pagination.total}
              </button>
            )}
          </div>
          {inside.error && !inside.data ? (
            <ErrorState message={inside.error} onRetry={inside.reload} />
          ) : inside.data?.data.length === 0 ? (
            <EmptyState icon={DoorOpen} title="Nobody is inside" text="Visitors who check in and haven't left yet show up here." />
          ) : (
            <ul className="list">
              {(inside.data?.data || []).map((v) => (
                <li key={v._id} className="list-row">
                  <div className="list-row-main">
                    <Person name={v.visitorsCount > 1 ? `${v.name} (+${v.visitorsCount - 1})` : v.name} sub={`${purposeLabel(v.purpose)}${v.hostName ? ` · ${v.hostName}` : ''}`} />
                  </div>
                  {isStale(v) ? (
                    <StatusChip tone="danger" label={`Since ${formatDate(v.checkIn)}`} />
                  ) : (
                    <span className="muted small nowrap" title={formatDateTime(v.checkIn)}>since {formatTime(v.checkIn)}</span>
                  )}
                  <button className="btn btn-secondary btn-sm nowrap" onClick={() => checkOut(v)} disabled={checkingOut === v._id}>
                    <LogOut size={14} /> Check out
                  </button>
                </li>
              ))}
              {inside.loading && !inside.data && (
                <li className="list-row">
                  <span className="skeleton" style={{ width: '60%' }} />
                </li>
              )}
            </ul>
          )}
        </div>

        <BarChartCard
          title={`Busiest hours · ${range.label}`}
          subtitle="Check-ins per hour of the day"
          data={s ? hourWindow(s.byHour) : []}
          xKey="label"
          yKey="count"
          yLabel="Check-ins"
          emptyText="The chart fills in once visitors are checked in for this range."
        />
      </div>

      {/* 6. Records table */}
      <div className="card">
        <div className="card-header plain">
          <div className="card-title-group">
            <span className="card-label">Visitor records</span>
            <span className="muted small">
              {staleMode ? 'Visitors from earlier days who are still marked as inside' : `Everyone who checked in ${range.label}`}
            </span>
          </div>
        </div>
        <div className="toolbar">
          <SearchInput value={searchText} onChange={setSearchText} placeholder="Search name, phone, ID or host" />
          <div className="toolbar-spacer" />
          <SelectFilter value={query.purpose} onChange={setFilter('purpose')} options={PURPOSE_FILTER} label="Purpose" />
          <SelectFilter value={query.status} onChange={setFilter('status')} options={STATUS_FILTER} label="Status" />
        </div>
        <DataTable
          columns={columns}
          rows={list.data?.data}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          emptyIcon={Users}
          emptyTitle={staleMode ? 'Everyone was checked out' : 'No visitors found'}
          emptyText={staleMode ? 'There are no open visits from earlier days.' : 'Try another date range or filter, or add a visitor.'}
        />
        <Pagination pagination={list.data?.pagination} onChange={setPage} />
      </div>

      {/* 7. Daily summary */}
      <div className="card">
        <div className="card-header plain">
          <div className="card-title-group">
            <span className="card-label">Daily summary</span>
            <span className="muted small">Last {chartRange} days. Click a day to open its records.</span>
          </div>
        </div>
        {daily.error && !daily.data ? (
          <ErrorState message={daily.error} onRetry={daily.reload} />
        ) : (
          <div className="table-wrap" style={{ maxHeight: 380, overflowY: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Day</th>
                  <th>Visitors</th>
                  <th>People</th>
                  <th className="col-actions" />
                </tr>
              </thead>
              <tbody>
                {days.map((d) => {
                  const date = new Date(`${d.date}T00:00:00`)
                  return (
                    <tr key={d.date}>
                      <td className="nowrap">
                        <div className="cell-title">{date.toLocaleDateString('en-US', { weekday: 'long' })}</div>
                        <div className="cell-sub">{formatDate(date)}</div>
                      </td>
                      <td style={{ minWidth: 160 }}>
                        <Progress value={d.current} max={busiestDay} label={String(d.current)} />
                      </td>
                      <td>{d.people}</td>
                      <td className="col-actions">
                        <button className="btn btn-ghost btn-sm" onClick={() => openDay(d.date)} disabled={d.current === 0}>
                          View
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <VisitorForm open={editing !== null} onClose={() => setEditing(null)} visitor={editing?._id ? editing : null} onSaved={refreshAll} />
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete visitor entry?"
        message={`This permanently removes ${deleting?.name}'s visit from the register. This cannot be undone.`}
        loading={busy}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  )
}
