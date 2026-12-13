import { useState, type ReactNode } from 'react'

export function Notice({ kind, children }: { kind: 'warn' | 'err' | 'ok'; children: ReactNode }) {
  return <div className={`notice ${kind}`} style={{ whiteSpace: 'pre-wrap' }}>{children}</div>
}

export function CopyButton({ text, label = '복사' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // 클립보드 권한이 없을 때를 위한 예비 방법
      const ta = document.createElement('textarea')
      ta.value = text
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      ta.remove()
    }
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
