import { useState, type ReactNode } from 'react'
import { copyText } from '../lib/clipboard'

export function Notice({ kind, children }: { kind: 'warn' | 'err' | 'ok'; children: ReactNode }) {
  return <div className={`notice ${kind}`} style={{ whiteSpace: 'pre-wrap' }}>{children}</div>
}

export function CopyButton({ text, label = '복사' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false)
  const copy = async () => {
    if (!(await copyText(text))) return
    setDone(true)
    setTimeout(() => setDone(false), 1500)
  }
  return (
    <button className="btn ghost" onClick={copy}>
      {done ? '복사됨 ✓' : label}
    </button>
  )
}

export function Busy({ children }: { children: ReactNode }) {
  return <div className="notice ok">{children}</div>
}
