import { useState } from 'react'
import { copyText } from '../lib/clipboard'
import { CHAT_APPS, isRequest, readAnswer } from '../lib/manual'
import { useSticky } from '../lib/sticky'
import { Notice } from './Common'

interface Props {
  id: string
  /** 복사할 요청문을 만듭니다. */
  build: () => string
  /** 붙여넣은 답을 화면에 반영합니다. false를 돌려주면 반영하지 않은 것으로 봅니다. */
  onAnswer: (text: string) => boolean | void
  disabled?: boolean
  copyLabel?: string
  sendHint?: string
  pasteHint?: string
}

export default function ManualRun({ id, build, onAnswer, disabled, copyLabel = '요청문 복사', sendHint, pasteHint }: Props) {
  const [answer, setAnswer] = useSticky(`answer.${id}`, '')
  const [copied, setCopied] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const [fallback, setFallback] = useState<string | null>(null)

  const copy = async () => {
    const text = build()
    setMsg(null)
    const ok = await copyText(text)
    setFallback(ok ? null : text)
    setCopied(ok)
    if (ok) setTimeout(() => setCopied(false), 2000)
  }

  const apply = () => {
    if (isRequest(answer)) {
      setMsg({ kind: 'err', text: '복사한 요청문이 그대로 붙여넣어졌어요. 채팅 앱에서 AI가 쓴 답을 복사해 주세요.' })
      return
    }
    if (onAnswer(readAnswer(answer)) === false) return
    setAnswer('')
    setMsg({ kind: 'ok', text: '답을 가져왔어요. 아래에서 확인하세요.' })
  }

  return (
    <ol className="steps">
      <li>
        요청문을 복사해요.
        <div className="row">
          <button className="btn" onClick={copy} disabled={disabled}>{copied ? '복사됨 ✓' : copyLabel}</button>
        </div>
        {fallback && (
          <>
            <Notice kind="err">자동 복사가 막혀 있어요. 아래 글을 길게 눌러 직접 복사해 주세요.</Notice>
            <textarea readOnly value={fallback} aria-label="요청문" onFocus={(e) => e.target.select()} />
          </>
        )}
      </li>
      <li>
        {sendHint ?? '쓰던 AI의 새 채팅에 붙여넣고 보내요.'}
        <div className="row chat-links">
          {CHAT_APPS.map((a) => <a key={a.label} href={a.url} target="_blank" rel="noreferrer">{a.label} 열기</a>)}
        </div>
      </li>
      <li>
        {pasteHint ?? '답 아래의 복사 버튼을 눌러 답 전체를 복사하고, 여기에 붙여넣어요.'}
        <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="여기에 AI의 답을 붙여넣으세요" aria-label="AI의 답" style={{ minHeight: 90 }} />
        <div className="row">
          <button className="btn" onClick={apply} disabled={!answer.trim()}>답 가져오기</button>
        </div>
      </li>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
    </ol>
  )
}
