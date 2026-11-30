import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { decodeState } from './share.js'

export function useCalcInput(defaults) {
  const [params] = useSearchParams()
  const [input, setInput] = useState(() => ({ ...defaults, ...(decodeState(params.get('d') || '') || {}) }))
  const set = (patch) => setInput((prev) => ({ ...prev, ...patch }))
  const replace = (next) => setInput({ ...defaults, ...next })
  return [input, set, replace]
}

export function usePageMeta(title, description) {
  useEffect(() => {
    document.title = `${title} | Tính Thuế Việt Nam 2026`
    document.querySelector('meta[name="description"]')?.setAttribute('content', description)
  }, [title, description])
}
