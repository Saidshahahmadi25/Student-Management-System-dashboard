// components/ui/Avatar.jsx
// Shows the user's photo, or their initials on a colour picked from their name.

import { initials } from '../../utils/format'

const COLORS = ['#1b4d43', '#2bc48a', '#2f6fdb', '#b7791f', '#7c3aed', '#d9214e', '#0e7490', '#4d7c0f']

const colorFor = (name = '') => COLORS[[...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % COLORS.length]

export default function Avatar({ name, src, size = 36 }) {
  const style = { width: size, height: size, fontSize: Math.max(11, size * 0.38) }
  if (src) return <img className="avatar" src={src} alt={name} style={style} />
  return (
    <span className="avatar" style={{ ...style, background: colorFor(name) }} aria-hidden="true">
      {initials(name)}
    </span>
  )
}

// Avatar + name + a smaller second line, used in table cells
export function Person({ name, sub, src, size = 34 }) {
  return (
    <div className="person">
      <Avatar name={name} src={src} size={size} />
      <div className="person-text">
        <span className="person-name truncate">{name}</span>
        {sub && <span className="person-sub truncate">{sub}</span>}
      </div>
    </div>
  )
}
