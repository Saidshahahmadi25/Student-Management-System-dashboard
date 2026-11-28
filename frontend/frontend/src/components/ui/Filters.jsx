// components/ui/Filters.jsx
// The pieces of a table toolbar: search box, pill tabs and dropdown filters.

import { Search } from 'lucide-react'

export function SearchInput({ value, onChange, placeholder = 'Search…' }) {
  return (
    <label className="search">
      <Search size={16} />
      <span className="sr-only">{placeholder}</span>
      <input
        className="input"
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}

// options: [{ value: '', label: 'All' }, { value: 'pending', label: 'Pending' }]
export function PillTabs({ options, value, onChange, label = 'Filter' }) {
  return (
    <div className="pills" role="tablist" aria-label={label}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          role="tab"
          aria-selected={value === opt.value}
          className={`pill ${value === opt.value ? 'active' : ''}`}
          onClick={() => onChange(opt.value)}
        >
          {opt.icon && <opt.icon size={14} />}
          {opt.label}
        </button>
      ))}
    </div>
  )
}

export function SelectFilter({ value, onChange, options, label }) {
  return (
    <select className="select-pill" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  )
}
