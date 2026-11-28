// hooks/useDebounce.js
// Waits until the user stops typing before using the value,
// so the search box doesn't call the API on every key press.

import { useEffect, useState } from 'react'

export default function useDebounce(value, delay = 350) {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])

  return debounced
}
