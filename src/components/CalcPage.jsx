import { useMemo } from 'react'
import { usePageMeta } from '../lib/hooks.js'
import { Disclaimer, Examples, Result, Sources } from './ui.jsx'

export default function CalcPage({ title, intro, path, input, replace, examples, calc, sourceKeys, effective, children, extra }) {
  usePageMeta(title, intro)
  const result = useMemo(() => calc(input), [calc, input])
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="mt-1 text-slate-600">{intro}</p>
      </header>
      <Examples examples={examples} onPick={replace} />
      <div className="grid gap-4 lg:grid-cols-5">
        <form className="no-print space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm min-w-0 lg:col-span-2 lg:self-start" onSubmit={(e) => e.preventDefault()}>
          <h2 className="text-lg font-semibold text-slate-900">Nhập thông tin</h2>
          {children}
        </form>
        <div className="min-w-0 space-y-4 lg:col-span-3">
          <Result result={result} title={title} path={path} input={input} />
          {extra}
        </div>
      </div>
      <Disclaimer />
      <Sources keys={sourceKeys} effective={effective} />
    </div>
  )
}
