// components/charts/TrendChart.jsx
// Area chart: submissions per day, "this period" vs "last period".
// The data comes from GET /api/dashboard/trends.

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { TrendingDown, TrendingUp } from 'lucide-react'
import { PillTabs } from '../ui/Filters'
import { ErrorState, Spinner } from '../ui/States'
import { shortDate } from '../../utils/format'

const RANGES = [
  { value: 7, label: '7 days' },
  { value: 30, label: '30 days' },
  { value: 90, label: '90 days' },
]

function ChartTooltip({ active, payload, label = 'Submissions' }) {
  if (!active || !payload?.length) return null
  const point = payload[0].payload
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-title">{label}</div>
      <div className="chart-tooltip-row">
        <span style={{ color: 'var(--accent-strong)' }}>● {point.current}</span>
        <span className="muted">{shortDate(point.date)}</span>
      </div>
      <div className="chart-tooltip-row">
        <span className="muted">● {point.previous}</span>
        <span className="muted">{shortDate(point.previousDate)}</span>
      </div>
    </div>
  )
}

// tooltipLabel: what one point counts ("Submissions", "Visitors"…)
export default function TrendChart({ title = 'Submissions', tooltipLabel = 'Submissions', data, range, onRangeChange, loading, error, onRetry }) {
  const change = data?.changePercent

  return (
    <div className="card">
      <div className="card-header plain">
        <div className="card-title-group">
          <span className="card-label">{title}</span>
          <div className="card-big-value">
            {data ? data.currentTotal : '—'}
            {change != null && (
              <span className={`chip ${change >= 0 ? 'chip-up' : 'chip-down'}`}>
                {change >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                {Math.abs(change)}%
              </span>
            )}
          </div>
          <span className="muted small">
            {data ? `vs ${data.previousTotal} in the previous ${data.range} days` : ' '}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div className="chart-legend">
            <span>
              <i className="legend-dot" style={{ background: 'var(--chart-current)' }} />
              This period
            </span>
            <span>
              <i className="legend-dot" style={{ background: 'var(--chart-previous)' }} />
              Last period
            </span>
          </div>
          <PillTabs options={RANGES} value={range} onChange={onRangeChange} label="Date range" />
        </div>
      </div>

      <div style={{ height: 290, padding: '8px 12px 12px 0' }}>
        {error && !data ? (
          <ErrorState message={error} onRetry={onRetry} />
        ) : !data ? (
          <div className="page-loader" style={{ minHeight: 260 }}>
            <Spinner size={28} />
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.points} margin={{ top: 10, right: 12, left: 0, bottom: 0 }} style={{ opacity: loading ? 0.5 : 1 }}>
              <defs>
                <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-current)" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="var(--chart-current)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="4 4" />
              <XAxis
                dataKey="date"
                tickFormatter={shortDate}
                tick={{ fill: 'var(--muted)', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                minTickGap={28}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: 'var(--muted)', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={36}
              />
              <Tooltip content={<ChartTooltip label={tooltipLabel} />} cursor={{ stroke: 'var(--accent)', strokeWidth: 24, strokeOpacity: 0.12 }} />
              <Area
                type="monotone"
                dataKey="previous"
                stroke="var(--chart-previous)"
                strokeWidth={2}
                fill="none"
                dot={false}
                activeDot={{ r: 4, fill: 'var(--surface)', stroke: 'var(--chart-previous)', strokeWidth: 2 }}
              />
              <Area
                type="monotone"
                dataKey="current"
                stroke="var(--chart-current)"
                strokeWidth={2.5}
                fill="url(#trendFill)"
                dot={false}
                activeDot={{ r: 5, fill: 'var(--surface)', stroke: 'var(--chart-current)', strokeWidth: 2.5 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}
