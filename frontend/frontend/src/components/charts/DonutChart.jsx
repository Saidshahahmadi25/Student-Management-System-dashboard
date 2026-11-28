// components/charts/DonutChart.jsx
// Ring chart with the total in the middle and a legend underneath.
//   segments: [{ name: 'Reviewed', value: 24, color: 'var(--accent)' }, …]

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { EmptyState, Spinner } from '../ui/States'
import { percent } from '../../utils/format'

export default function DonutChart({ title, segments, centerLabel = 'Total', loading }) {
  const total = (segments || []).reduce((sum, s) => sum + s.value, 0)

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
      <div className="card-header plain">
        <span className="card-label">{title}</span>
      </div>

      {loading && !segments ? (
        <div className="page-loader" style={{ minHeight: 240 }}>
          <Spinner size={28} />
        </div>
      ) : total === 0 ? (
        <EmptyState title="No data yet" text="Numbers will appear here once there is activity." />
      ) : (
        <>
          <div className="donut-wrap" style={{ height: 210 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={segments}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={64}
                  outerRadius={90}
                  paddingAngle={3}
                  cornerRadius={6}
                  stroke="none"
                >
                  {segments.map((s) => (
                    <Cell key={s.name} fill={s.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => [`${value} (${percent(value, total)}%)`, name]}
                  contentStyle={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="donut-center">
              <strong>{total}</strong>
              <span>{centerLabel}</span>
            </div>
          </div>
          <div className="donut-legend">
            {segments.map((s) => (
              <div key={s.name} className="donut-legend-row">
                <span>
                  <i className="legend-dot" style={{ background: s.color }} />
                  {s.name}
                </span>
                <span>
                  <strong>{s.value}</strong> · {percent(s.value, total)}%
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
