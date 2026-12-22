import { useEffect, useRef, useState } from 'react'
import { callAI, type Msg } from '../lib/ai'
import { extractTag, FORMAT, outsideTags } from '../lib/format'
import { buildRequest, useManual } from '../lib/manual'
import { getPrompt } from '../lib/prompts'
import { updateData, useData } from '../lib/storage'
import { useTask } from '../lib/useTask'
import { Busy, Notice } from './Common'
import ManualRun from './ManualRun'

const START = '인터뷰를 시작해 주세요.'
const STOP = '여기까지만 할게요. 지금까지 답한 내용으로 작성 규칙을 정리해 주세요.'

export default function InterviewTab() {
  const data = useData()
  const manual = useManual()
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [final, setFinal] = useState<{ text: string; formatOk: boolean } | null>(null)
  const [saved, setSaved] = useState(false)
  const { busy, error, run } = useTask()
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' })
  }, [msgs, busy])

  // 질문의 개수와 내용은 prompts/2-규칙인터뷰.md 가 정합니다. 코드는 대화만 이어줘요.
  const system = () => {
    const ctx = [
      data.voiceGuide.trim() && `[참고: 사용자의 말투 가이드]\n${data.voiceGuide}`,
      data.rules.trim() && `[참고: 이미 저장된 작성 규칙]\n${data.rules}`,
    ].filter(Boolean).join('\n\n')
    return [getPrompt(2), ctx, FORMAT.interview].filter(Boolean).join('\n\n')
  }

  const send = (history: Msg[]) =>
    run(async () => {
      setMsgs(history)
      const r = await callAI(system(), history)
      const rules = extractTag(r.text, '작성규칙')
      if (rules !== null) {
        const note = outsideTags(r.text, ['작성규칙'])
        setMsgs([...history, ...(note ? [{ role: 'assistant' as const, content: note }] : [])])
        setFinal({ text: rules, formatOk: true })
      } else {
        setMsgs([...history, { role: 'assistant', content: r.text.trim() }])
      }
    })

  const showAnswer = (text: string) => {
    const rules = extractTag(text, '작성규칙')
    setSaved(false)
    setFinal({ text: rules ?? text.trim(), formatOk: rules !== null })
  }

  const start = () => {
    setFinal(null)
    setSaved(false)
    send([{ role: 'user', content: START }])
  }
  const reply = () => {
    const t = input.trim()
    if (!t) return
    setInput('')
    send([...msgs, { role: 'user', content: t }])
  }
  const stop = () => send([...msgs, { role: 'user', content: STOP }])

  const reset = () => {
    if (msgs.length > 1 && !(final && saved) && !window.confirm('지금까지의 인터뷰를 지우고 처음부터 다시 할까요?')) return
    setMsgs([])
    setFinal(null)
    setSaved(false)
    setInput('')
  }

  const save = () => {
    if (!final) return
    if (data.rules.trim() && !window.confirm('이미 저장된 작성 규칙이 있어요. 새 내용으로 덮어쓸까요?')) return
    updateData({ rules: final.text })
    setSaved(true)
  }

  // 인터뷰가 끝났는데 형식 태그 없이 길게 정리만 한 경우를 위한 수동 저장
  const lastAi = [...msgs].reverse().find((m) => m.role === 'assistant')?.content ?? ''
  const canSalvage = !final && msgs.length > 2 && !busy && lastAi.length > 200

  const shown = msgs.filter((m, i) => !(i === 0 && m.content === START))

  return (
    <div>
      <h2>규칙 인터뷰</h2>
      <p className="lead">AI가 하나씩 물어보는 질문에 답하면, 내 블로그 작성 규칙이 정리돼요.</p>
      {!data.voiceGuide.trim() && <Notice kind="warn">말투 가이드가 아직 없어요. 없어도 되지만, 1번에서 만들어 두면 질문이 더 정확해져요.</Notice>}

      {manual ? (
        <ManualRun
          id="interview"
          build={() => buildRequest(system(), START)}
          onAnswer={showAnswer}
          copyLabel="인터뷰 요청문 복사"
          sendHint={'쓰던 AI의 새 채팅에 붙여넣고, 질문에 하나씩 답해요. 그만하고 싶으면 "여기까지"라고 보내요.'}
          pasteHint="AI가 마지막에 정리해 준 작성 규칙을 복사해서 붙여넣어요."
        />
      ) : msgs.length === 0 ? (
        <div className="row"><button className="btn" onClick={start} disabled={busy}>인터뷰 시작</button></div>
      ) : (
        <>
          <div className="chat">
            {shown.map((m, i) => (
              <div key={i} className={`bubble ${m.role === 'user' ? 'me' : 'ai'}`}>{m.content}</div>
            ))}
            {busy && <div className="bubble ai muted">생각하는 중…</div>}
            <div ref={endRef} />
          </div>
          {error && <Notice kind="err">{error}</Notice>}
          {!final && (
            <>
              <textarea value={input} onChange={(e) => setInput(e.target.value)} placeholder="여기에 답을 적으세요" style={{ minHeight: 90 }} disabled={busy} />
              <div className="row">
                <button className="btn" onClick={reply} disabled={busy || !input.trim()}>보내기</button>
                <button className="btn ghost" onClick={stop} disabled={busy || msgs.length < 3}>여기까지</button>
                {error && <button className="btn plain" onClick={() => send(msgs)}>다시 시도</button>}
                <button className="btn plain" onClick={reset} disabled={busy}>처음부터</button>
              </div>
              {msgs.length < 3 && <p className="muted">'여기까지'는 한 번 이상 답한 뒤에 쓸 수 있어요.</p>}
              {canSalvage && (
                <Notice kind="warn">
                  AI가 정해진 형식 없이 정리한 것 같아요. 방금 답을 그대로 규칙으로 쓰려면 아래 버튼을 누르세요.
                  <div className="row"><button className="btn plain" onClick={() => setFinal({ text: lastAi, formatOk: false })}>마지막 답을 규칙으로 쓰기</button></div>
                </Notice>
              )}
            </>
          )}
        </>
      )}

      {final && (
        <div className="card">
          <b>정리된 작성 규칙</b>
          <p className="muted" style={{ margin: '2px 0 8px' }}>고칠 부분은 바로 고친 뒤 저장하세요.</p>
          {!final.formatOk && <Notice kind="warn">AI가 정해진 형식을 따르지 않아서 답 전체를 그대로 보여드려요.</Notice>}
          <textarea className="tall" value={final.text} onChange={(e) => { setFinal({ ...final, text: e.target.value }); setSaved(false) }} />
          <div className="row">
            <button className="btn" onClick={save} disabled={!final.text.trim()}>{data.rules.trim() ? '저장 (덮어쓰기)' : '저장'}</button>
            {!manual && <button className="btn plain" onClick={reset}>새로 인터뷰</button>}
          </div>
          {saved && <Notice kind="ok">저장했어요. '글 쓰기'에서 바로 쓰여요.</Notice>}
        </div>
      )}
      {busy && msgs.length === 1 && <Busy>첫 질문을 준비하고 있어요.</Busy>}
    </div>
  )
}
