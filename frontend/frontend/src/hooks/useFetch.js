// hooks/useFetch.js
// Loads data from the API and tracks loading / error for you.
//
//   const { data, loading, error, reload } = useFetch(() => studentsApi.list({ page }), [page])
//
// - Re-runs whenever a value in `deps` changes.
// - Keeps the previous data while reloading, so tables don't flash empty.
// - Ignores answers that arrive after the component moved on (no stale data).

import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../api/client'

export default function useFetch(fetcher, deps = []) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    fetcher()
      .then((result) => {
        if (active) setData(result)
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadKey])

  const reload = useCallback(() => setReloadKey((k) => k + 1), [])

  return { data, loading, error, reload }
}
