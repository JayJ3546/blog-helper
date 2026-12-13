import { useState } from 'react'
import { callAI } from '../lib/ai'
import { extractTag, FORMAT, toList } from '../lib/format'
import { getPrompt } from '../lib/prompts'
import { updateData, useData } from '../lib/storage'
import { useTask } from '../lib/useTask'
import { Busy, CopyButton, Notice } from './Common'

interface Form {
  topic: string
  facts: string
  photos: string
  reader: string
  extra: string
}
const EMPTY: Form = { topic: '', facts: '', photos: '', reader: '', extra: '' }

export default function WriteTab({ onGoUpdate }: { onGoUpdate: () => void }) {
  const data = useData()
  const [f, setF] = useState<Form>(EMPTY)
  const [formatOk, setFormatOk] = useState(true)
  const [truncated, setTruncated] = useState(false)
  const { busy, error, run } = useTask()

  const set = (k: keyof Form) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }))
  const draft = data.lastDraft

  const generate = () =>
    run(async () => {
      const ctx = [
        `[내 말투 가이드]\n${data.voiceGuide.trim() || '(아직 없음)'}`,
        `[내 작성 규칙]\n${data.rules.trim() || '(아직 없음)'}`,
      ].join('\n\n')
      const system = [getPrompt(3), ctx, FORMAT.write].join('\n\n')
      const user = [
        `주제: ${f.topic.trim()}`,
        `겪은 일·핵심 내용(메모):\n${f.facts.trim() || '(없음)'}`,
        `사진 메모:\n${f.photos.trim() || '(없음)'}`,
        f.reader.trim() && `독자: ${f.reader.trim()}`,
        f.extra.trim() && `추가 요청: ${f.extra.trim()}`,
      ].filter(Boolean).join('\n\n')
      const r = await callAI(system, [{ role: 'user', content: user }])
      const body = extractTag(r.text, '초안')
      const checks = extractTag(r.text, '확인필요')
      const text = (body ?? r.text).trim()
      const list = checks ? toList(checks).filter((c) => c !== '없음') : []
      setFormatOk(body !== null)
      setTruncated(r.truncated)
      // 4번 탭이 바로 가져다 쓸 수 있도록 저장해 둡니다.
      updateData({ lastDraft: { title: text.split('\n')[0].slice(0, 60), text, checks: list, at: Date.now() } })
    })

  const editDraft = (text: string) => draft && updateData({ lastDraft: { ...draft, text } })

  return (
    <div>
      <h2>글 쓰기</h2>
      <p className="lead">메모만 적으면 내 말투와 규칙에 맞춰 초안을 써 줘요.</p>
      {!data.voiceGuide.trim() && !data.rules.trim() && (
        <Notice kind="warn">말투 가이드와 작성 규칙이 둘 다 없어요. 지금도 쓸 수 있지만 내 말투가 반영되지 않아요.</Notice>
      )}

      <label className="field">주제<input type="text" value={f.topic} onChange={set('topic')} placeholder="예: 성수동 빵집 방문 후기" /></label>
      <label className="field">겪은 일·핵심 내용<span className="hint">가격, 시간, 느낀 점 등을 두서없이 적어도 돼요.</span><textarea value={f.facts} onChange={set('facts')} /></label>
      <label className="field">사진 메모<span className="hint">사진은 올릴 수 없어요. 어떤 사진인지 한 줄씩 적어 주세요.</span><textarea value={f.photos} onChange={set('photos')} style={{ minHeight: 80 }} placeholder={'1. 가게 외관\n2. 소금빵 단면'} /></label>
      <label className="field">독자 (선택)<input type="text" value={f.reader} onChange={set('reader')} /></label>
      <label className="field">추가 요청 (선택)<input type="text" value={f.extra} onChange={set('extra')} placeholder="예: 1500자 안팎, 광고 표기 넣기" /></label>

      <div className="row">
        <button className="btn" onClick={generate} disabled={busy || !f.topic.trim()}>{busy ? '쓰는 중…' : draft ? '초안 다시 쓰기' : '초안 쓰기'}</button>
      </div>
      {busy && <Busy>초안을 쓰고 있어요. 30초~1분 걸릴 수 있어요.</Busy>}
      {error && <Notice kind="err">{error}</Notice>}

      {draft && (
        <>
          {!formatOk && <Notice kind="warn">AI가 정해진 형식을 따르지 않아서 답 전체를 초안으로 보여드려요. '확인 필요 목록'은 비어 있을 수 있어요.</Notice>}
          {truncated && <Notice kind="warn">답이 길어서 중간에 끊겼을 수 있어요. 분량을 줄이는 추가 요청을 넣어 보세요.</Notice>}
          <div className="card">
            <b>확인 필요 목록</b>
            {draft.checks.length ? <ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>{draft.checks.map((c, i) => <li key={i}>{c}</li>)}</ul> : <p className="muted" style={{ margin: '4px 0 0' }}>AI가 적은 확인 항목이 없어요. 그래도 사실은 직접 한 번 확인해 주세요.</p>}
          </div>
          <div className="card">
            <b>초안</b>
            <textarea className="tall" value={draft.text} onChange={(e) => editDraft(e.target.value)} />
            <div className="row">
              <CopyButton text={draft.text} label="초안 복사" />
              <button className="btn plain" onClick={onGoUpdate}>고친 글로 규칙 업데이트 →</button>
            </div>
            <p className="muted" style={{ marginBottom: 0 }}>이 초안은 4번 '규칙 업데이트'에 자동으로 채워져요.</p>
          </div>
        </>
      )}
    </div>
  )
}
