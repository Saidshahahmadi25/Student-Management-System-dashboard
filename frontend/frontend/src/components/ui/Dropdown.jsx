// components/ui/Dropdown.jsx
// A button that opens a small menu. Closes on outside click, Escape, scroll or resize.
//
// floating = true renders the menu at the end of <body> (a "portal") with fixed
// positioning. Table rows need this, otherwise the table's scroll box cuts the menu off.
// RowMenu is the "⋮" menu at the end of each table row (Edit / Delete…).

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { EllipsisVertical } from 'lucide-react'

const MENU_HEIGHT_GUESS = 180

export function Dropdown({ trigger, children, up = false, label = 'Open menu', floating = false }) {
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState(null)
  const ref = useRef(null)
  const menuRef = useRef(null)

  // Work out where the floating menu goes: under the button, or above it near the bottom of the screen
  useLayoutEffect(() => {
    if (!open || !floating || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const right = window.innerWidth - rect.right
    const openUp = rect.bottom + MENU_HEIGHT_GUESS > window.innerHeight
    setPosition(openUp ? { right, bottom: window.innerHeight - rect.top + 6 } : { right, top: rect.bottom + 6 })
  }, [open, floating])

  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    const onClick = (e) => {
      if (!ref.current?.contains(e.target) && !menuRef.current?.contains(e.target)) close()
    }
    const onKey = (e) => e.key === 'Escape' && close()
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    if (floating) {
      window.addEventListener('scroll', close, true)
      window.addEventListener('resize', close)
    }
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [open, floating])

  const menu = (
    <div
      ref={menuRef}
      className={`dropdown-menu ${up ? 'up' : ''}`}
      role="menu"
      onClick={() => setOpen(false)}
      style={floating ? { position: 'fixed', ...position, visibility: position ? 'visible' : 'hidden' } : undefined}
    >
      {children}
    </div>
  )

  return (
    <div className="dropdown" ref={ref}>
      {trigger({ open, toggle: () => setOpen((o) => !o), label })}
      {open && (floating ? createPortal(menu, document.body) : menu)}
    </div>
  )
}

// items: [{ label, icon, onClick, danger, hidden }]
export function RowMenu({ items }) {
  const visible = items.filter((item) => !item.hidden)
  if (!visible.length) return null
  return (
    <Dropdown
      floating
      label="Row actions"
      trigger={({ toggle, open, label }) => (
        <button
          className="icon-btn sm"
          style={{ border: 0, background: 'transparent' }}
          onClick={toggle}
          aria-label={label}
          aria-expanded={open}
        >
          <EllipsisVertical size={18} />
        </button>
      )}
    >
      {visible.map((item) => (
        <button
          key={item.label}
          className={`dropdown-item ${item.danger ? 'danger' : ''}`}
          role="menuitem"
          onClick={item.onClick}
        >
          {item.icon && <item.icon size={16} />}
          {item.label}
        </button>
      ))}
    </Dropdown>
  )
}
