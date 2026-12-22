import { useState } from 'react'
import { callAI } from '../lib/ai'
import { extractAll, extractTag, FORMAT, outsideTags } from '../lib/format'
import { buildRequest, useManual } from '../lib/manual'
import { getPrompt } from '../lib/prompts'
import { updateData, useData } from '../lib/storage'
import { useSticky } from '../lib/sticky'
import { useTask } from '../lib/useTask'
import { Busy, Notice } from './Common'
import ManualRun from './ManualRun'

interface Proposal {
  title: string
  reason: string
  before: string
  after: string
  status: 'pending' | 'approved' | 'rejected'
  how?: string
}

export default function UpdateTab() {
  const data = useData()
  // null = 아직 직접 고치지 않음 → 3번 탭에서 만든 초안을 그대로 보여줍니다.
  const [draftEdit, setDraftEdit] = useSticky<string | null>('update.draft', null)
  const [finalText, setFinalText] = useSticky('update.final', '')
  const manual = useManual()
  const [props, setProps] = useState<Proposal[] | null>(null)
  const [rawNote, setRawNote] = useState<string | null>(null)
  const { busy, error, run } = useTask()

  const draft = draftEdit ?? data.lastDraft?.text ?? ''
  const fromWrite = draftEdit === null && !!data.lastDraft

  const request = () => {
    const system = [getPrompt(4), `[현재 작성 규칙]\n${data.rules.trim() || '(아직 없음)'}`, FORMAT.update].join('\n\n')
    const user = `[AI 초안]\n${draft.trim()}\n\n[내가 고친 최종본]\n${finalText.trim()}`
    return { system, user }
  }

  const show = (text: string) => {
    setRawNote(null)
    const blocks = extractAll(text, '수정안')
    const list: Proposal[] = blocks
      .map((b) => ({
        title: extractTag(b, '제목') ?? '',
        reason: extractTag(b, '이유') ?? '',
        before: extractTag(b, '기존') ?? '',
        after: extractTag(b, '변경') ?? '',
        status: 'pending' as const,
      }))
      .filter((p) => p.after)
    if (list.length) {
      setProps(list)
      const note = outsideTags(text, ['수정안'])
      if (note) setRawNote(note)
    } else {
      // 형식이 달라도 화면이 깨지지 않게, 받은 답을 그대로 보여줍니다.
      setProps([])
      setRawNote(text.trim())
    }
  }

  const analyze = () =>
    run(async () => {
      setProps(null)
      setRawNote(null)
      const q = request()
      const r = await callAI(q.system, [{ role: 'user', content: q.user }])
      show(r.text)
    })

  const approve = (i: number) => {
    const p = props?.[i]
    if (!p) return
    const rules = data.rules
    let next: string
    let how: string
    if (p.before && rules.includes(p.before)) {
      next = rules.replace(p.before, p.after)
      how = '기존 규칙을 찾아 바꿨어요.'
    } else {
      next = `${rules.trimEnd()}${rules.trim() ? '\n' : ''}${p.after}`
      how = p.before ? '기존 문장을 찾지 못해서 규칙 맨 아래에 추가했어요. 내 파일에서 확인해 주세요.' : '규칙 맨 아래에 추가했어요.'
    }
    updateData({ rules: next })
    setProps((a) => a && a.map((x, j) => (j === i ? { ...x, status: 'approved', how } : x)))
  }
  const reject = (i: number) => setProps((a) => a && a.map((x, j) => (j === i ? { ...x, status: 'rejected' } : x)))

  return (
    <div>
      <h2>규칙 업데이트</h2>
      <p className="lead">AI 초안과 내가 고친 최종본을 비교해서, 규칙에 반영할 수정안을 제안받아요. 하나씩 승인하거나 거절해요.</p>
      {!data.rules.trim() && <Notice kind="warn">저장된 작성 규칙이 아직 없어요. 승인한 수정안이 새 규칙으로 쌓여요.</Notice>}

      <label className="field">
        AI 초안 {fromWrite && <span className="tag ok">3번에서 가져옴</span>}
        <textarea className="tall" value={draft} onChange={(e) => setDraftEdit(e.target.value)} placeholder="3번에서 만든 초안이 여기 자동으로 들어와요. 직접 붙여넣어도 돼요." />
      </label>
      <label className="field">
        내가 고친 최종본
        <textarea className="tall" value={finalText} onChange={(e) => setFinalText(e.target.value)} placeholder="블로그에 올린(올릴) 최종 글을 붙여넣으세요" />
      </label>

      <div className="row">
        {!manual && <button className="btn" onClick={analyze} disabled={busy || !draft.trim() || !finalText.trim()}>{busy ? '비교 중…' : '차이 분석하고 수정안 받기'}</button>}
        {draftEdit !== null && data.lastDraft && <button className="btn plain" onClick={() => setDraftEdit(null)}>3번 초안 다시 가져오기</button>}
      </div>
      {manual && <ManualRun id="update" disabled={!draft.trim() || !finalText.trim()} build={() => { const q = request(); return buildRequest(q.system, q.user) }} onAnswer={show} />}
      {busy && <Busy>두 글을 비교하고 있어요.</Busy>}
      {error && <Notice kind="err">{error}</Notice>}

      {props && props.length === 0 && <Notice kind="warn">제안할 수정안이 없거나, AI가 정해진 형식을 따르지 않았어요. 받은 답을 아래에 그대로 보여드려요.</Notice>}
      {rawNote && <div className="card out">{rawNote}</div>}

      {props?.map((p, i) => (
        <div className="card" key={i}>
          <b>{p.title || `수정안 ${i + 1}`}</b>{' '}
          {p.status === 'approved' && <span className="tag ok">승인함</span>}
          {p.status === 'rejected' && <span className="tag no">거절함</span>}
          {p.reason && <p className="muted" style={{ margin: '4px 0' }}>이유: {p.reason}</p>}
          {p.before && <div className="diff-old">{p.before}</div>}
          <div className="diff-new">{p.after}</div>
          {p.status === 'pending' ? (
            <div className="row">
              <button className="btn" onClick={() => approve(i)}>승인</button>
              <button className="btn plain" onClick={() => reject(i)}>거절</button>
            </div>
          ) : p.how ? (
            <p className="muted" style={{ marginBottom: 0 }}>{p.how}</p>
          ) : null}
        </div>
      ))}
    </div>
  )
}
