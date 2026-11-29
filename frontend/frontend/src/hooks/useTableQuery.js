// hooks/useTableQuery.js
// Keeps a table's search, filters and page in the URL (?status=pending&page=2).
// That means filters survive a refresh and links like "/submissions?status=pending" work.
//
//   const { query, setFilter, setPage, searchText, setSearchText } =
//     useTableQuery({ search: '', status: '', page: 1 })
//
// - Changing any filter goes back to page 1.
// - The search box updates instantly, but the URL (and API call) waits until typing stops.

import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import useDebounce from './useDebounce'

export default function useTableQuery(defaults) {
  const [params, setParams] = useSearchParams()

  const query = { ...defaults }
  for (const key of Object.keys(defaults)) {
    const value = params.get(key)
    if (value !== null) query[key] = key === 'page' ? Number(value) || 1 : value
  }

  const update = (changes) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value === '' || value === null || value === undefined || value === defaults[key]) next.delete(key)
      else next.set(key, value)
    }
    setParams(next, { replace: true })
  }

  const setFilter = (key) => (value) => update({ [key]: value, page: 1 })
  // Change several filters in one go: setFilters({ range: 'custom', from: '2026-11-03' })
  const setFilters = (changes) => update({ ...changes, page: 1 })
  const setPage = (page) => update({ page })

  // Search box with debounce
  const [searchText, setSearchText] = useState(query.search || '')
  const debounced = useDebounce(searchText)
  useEffect(() => {
    if ('search' in defaults && debounced !== (query.search || '')) update({ search: debounced, page: 1 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced])

  return { query, setFilter, setFilters, setPage, searchText, setSearchText }
}
