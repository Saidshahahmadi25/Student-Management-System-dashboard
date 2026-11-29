// components/charts/BarChartCard.jsx
// Simple bar chart inside a card.
//   <BarChartCard title="Grade spread" data={rows} xKey="label" yKey="count" />
// Use horizontal for long labels (e.g. subject names).

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { EmptyState } from '../ui/States'

export default function BarChartCard({
  title,
  subtitle,
  data,
  xKey,
  yKey,
  yLabel = 'Value',
  unit = '',
  horizontal = false,
  height = 260,
  colorFor,
  maxValue,
  emptyText = 'This chart fills in once work has been graded.',
}) {
  const hasData = data && data.some((d) => d[yKey] != null && d[yKey] !== 0)

  const axisTick = { fill: 'var(--muted)', fontSize: 12 }

  return (
    <div className="card">
      <div className="card-header plain">
        <div className="card-title-group">
          <span className="card-label">{title}</span>
          {subtitle && <span className="muted small">{subtitle}</span>}
        </div>
      </div>
      {!hasData ? (
        <EmptyState title="No data yet" text={emptyText} />
      ) : (
        <div style={{ height, padding: '6px 16px 16px 4px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout={horizontal ? 'vertical' : 'horizontal'} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="4 4" vertical={horizontal} horizontal={!horizontal} />
              {horizontal ? (
                <>
                  <XAxis type="number" tick={axisTick} axisLine={false} tickLine={false} domain={[0, maxValue || 'auto']} unit={unit} />
                  <YAxis type="category" dataKey={xKey} tick={axisTick} axisLine={false} tickLine={false} width={110} />
                </>
              ) : (
                <>
                  <XAxis dataKey={xKey} tick={axisTick} axisLine={false} tickLine={false} interval={0} />
                  <YAxis tick={axisTick} axisLine={false} tickLine={false} allowDecimals={false} width={unit ? 48 : 36} domain={[0, maxValue || 'auto']} unit={unit} />
                </>
              )}
              <Tooltip
                cursor={{ fill: 'var(--surface-3)', opacity: 0.6 }}
                formatter={(value) => [`${value ?? '—'}${unit}`, yLabel]}
                contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12 }}
                labelStyle={{ color: 'var(--text)', fontWeight: 600 }}
              />
              <Bar dataKey={yKey} radius={horizontal ? [0, 8, 8, 0] : [8, 8, 0, 0]} maxBarSize={horizontal ? 22 : 44}>
                {data.map((d, i) => (
                  <Cell key={i} fill={colorFor ? colorFor(d) : 'var(--chart-current)'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
