import { useState } from 'react'
import { callAI } from '../lib/ai'
import { checkPhotoMarkers, extractTag, FORMAT, splitByPhotos, toList } from '../lib/format'
import { buildRequest, useManual } from '../lib/manual'
import { PHOTO_FORMAT, photoPrompt } from '../lib/photos'
import ManualRun from './ManualRun'
import PhotoSave from './PhotoSave'
import PhotoTray from './PhotoTray'
import { getPrompt } from '../lib/prompts'
import { updateData, useData } from '../lib/storage'
import { useSticky, useStickyPhotos } from '../lib/sticky'
import { useTask } from '../lib/useTask'
import { Busy, CopyButton, Notice } from './Common'

interface Form {
  topic: string
  facts: string
  photos: string
  reader: string
  extra: string
}
interface Split {
  plan: string
  reels: string
  clip: string
  threads: string
  formatOk: boolean
}
const EMPTY: Form = { topic: '', facts: '', photos: '', reader: '', extra: '' }

export default function WriteTab({ onGoUpdate }: { onGoUpdate: () => void }) {
  const data = useData()
  const [f, setF] = useSticky<Form>('write.form', EMPTY)
  const manual = useManual()
  const [formatOk, setFormatOk] = useState(true)
  const [truncated, setTruncated] = useState(false)
  const [three, setThree] = useSticky('write.split-mode', false)
  const [split, setSplit] = useSticky<Split | null>('write.split', null)
  const [photos, setPhotos] = useStickyPhotos()
  const { busy, error, run } = useTask()

  const set = (k: keyof Form) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }))
  const draft = data.lastDraft
  const shown = three ? split : null

  const request = () => {
    const ctx = [
      `[내 말투 가이드]\n${data.voiceGuide.trim() || '(아직 없음)'}`,
      `[내 작성 규칙]\n${data.rules.trim() || '(아직 없음)'}`,
    ].join('\n\n')
    const fmt = three ? FORMAT.split : FORMAT.write
    const system = [getPrompt(3), three ? getPrompt(5) : '', ctx, photos.length ? `${fmt}\n${PHOTO_FORMAT}` : fmt].filter(Boolean).join('\n\n')
    const user = [
      `주제: ${f.topic.trim()}`,
      `겪은 일·핵심 내용(메모):\n${f.facts.trim() || '(없음)'}`,
      photos.length ? photoPrompt(photos) : `사진 메모:\n${f.photos.trim() || '(없음)'}`,
      f.reader.trim() && `독자: ${f.reader.trim()}`,
      f.extra.trim() && `추가 요청: ${f.extra.trim()}`,
    ].filter(Boolean).join('\n\n')
    return { system, user }
  }

  const show = (text: string, cut = false) => {
    // 요청문을 복사한 뒤 "만들 글"을 바꿨어도, 받은 답의 모양에 맞춰 보여줍니다.
    const blog = extractTag(text, '블로그')
    const single = extractTag(text, '초안')
    const isSplit = blog !== null || (three && single === null)
    const body = isSplit ? blog : single
    setThree(isSplit)
    if (isSplit) {
      const reels = extractTag(text, '릴스')
      const clip = extractTag(text, '클립')
      const threads = extractTag(text, '쓰레드')
      setSplit({
        plan: extractTag(text, '포인트배분') ?? '',
        reels: reels ?? '',
        clip: clip ?? '',
        threads: threads ?? '',
        formatOk: body !== null && reels !== null && clip !== null && threads !== null,
      })
    } else {
      setSplit(null)
    }
    const checks = extractTag(text, '확인필요')
    const post = (body ?? text).trim()
    const list = checks ? toList(checks).filter((c) => c !== '없음') : []
    setFormatOk(body !== null)
    setTruncated(cut)
    // 4번 탭이 바로 가져다 쓸 수 있도록 저장해 둡니다.
    updateData({ lastDraft: { title: post.split('\n')[0].slice(0, 60), text: post, checks: list, at: Date.now() } })
  }

  const generate = () =>
    run(async () => {
      const q = request()
      const r = await callAI(q.system, [{ role: 'user', content: q.user }])
      show(r.text, r.truncated)
    })

  const parts = draft && photos.length ? splitByPhotos(draft.text) : []
  const photoWarn = photos.length ? checkPhotoMarkers(parts, photos.length) : []

  const editDraft = (text: string) => draft && updateData({ lastDraft: { ...draft, text } })

  return (
    <div>
      <h2>글 쓰기</h2>
      <p className="lead">메모만 적으면 내 말투와 규칙에 맞춰 초안을 써 줘요.</p>
      {!data.voiceGuide.trim() && !data.rules.trim() && (
        <Notice kind="warn">말투 가이드와 작성 규칙이 둘 다 없어요. 지금도 쓸 수 있지만 내 말투가 반영되지 않아요.</Notice>
      )}

      <div className="providers" role="group" aria-label="만들 글">
        <button className="prov" aria-pressed={!three} onClick={() => setThree(false)}>블로그만<small>글 하나</small></button>
        <button className="prov" aria-pressed={three} onClick={() => setThree(true)}>여러 채널로 나눠 쓰기<small>릴스 · 클립 · 쓰레드 · 블로그</small></button>
      </div>

      <label className="field">주제<input type="text" value={f.topic} onChange={set('topic')} placeholder="예: 성수동 빵집 방문 후기" /></label>
      <label className="field">겪은 일·핵심 내용<span className="hint">가격, 시간, 느낀 점 등을 두서없이 적어도 돼요.</span><textarea value={f.facts} onChange={set('facts')} /></label>
      <PhotoTray photos={photos} setPhotos={(fn) => setPhotos(fn)} />
      {photos.length === 0 && (
        <label className="field">사진 메모 (사진을 올리지 않을 때)<span className="hint">어떤 사진을 넣을지 한 줄씩 적어 주세요.</span><textarea value={f.photos} onChange={set('photos')} style={{ minHeight: 80 }} placeholder={'1. 가게 외관\n2. 소금빵 단면'} /></label>
      )}
      <label className="field">독자 (선택)<input type="text" value={f.reader} onChange={set('reader')} /></label>
      <label className="field">추가 요청 (선택)<input type="text" value={f.extra} onChange={set('extra')} placeholder="예: 1500자 안팎, 광고 표기 넣기" /></label>

      {manual ? (
        <ManualRun id="write" disabled={!f.topic.trim()} build={() => { const q = request(); return buildRequest(q.system, q.user) }} onAnswer={(t) => show(t)} />
      ) : <div className="row">
        <button className="btn" onClick={generate} disabled={busy || !f.topic.trim()}>{busy ? '쓰는 중…' : draft ? (three ? '다시 나눠 쓰기' : '초안 다시 쓰기') : (three ? '채널별로 쓰기' : '초안 쓰기')}</button>
      </div>}
      {busy && <Busy>초안을 쓰고 있어요. 30초~1분 걸릴 수 있어요.</Busy>}
      {error && <Notice kind="err">{error}</Notice>}

      {draft && shown && split && (
        <>
          {!split.formatOk && <Notice kind="warn">AI가 정해진 형식을 따르지 않은 부분이 있어요. 비어 있는 칸은 아래 블로그 칸에 전체 답이 들어 있을 수 있어요.</Notice>}
          {split.plan && (
            <div className="card">
              <b>포인트 배분</b>
              <div className="out" style={{ fontFamily: 'var(--sans)', marginTop: 6 }}>{split.plan}</div>
            </div>
          )}
          {split.reels && (
            <div className="card">
              <b>릴스</b>
              <textarea className="tall" value={split.reels} onChange={(e) => setSplit({ ...split, reels: e.target.value })} />
              <div className="row"><CopyButton text={split.reels} label="릴스 복사" /></div>
            </div>
          )}
          {split.clip && (
            <div className="card">
              <b>클립</b>
              <textarea className="tall" style={{ minHeight: 160 }} value={split.clip} onChange={(e) => setSplit({ ...split, clip: e.target.value })} />
              <div className="row"><CopyButton text={split.clip} label="클립 복사" /></div>
            </div>
          )}
          {split.threads && (
            <div className="card">
              <b>쓰레드</b>
              <textarea className="tall" style={{ minHeight: 180 }} value={split.threads} onChange={(e) => setSplit({ ...split, threads: e.target.value })} />
              <div className="row"><CopyButton text={split.threads} label="쓰레드 복사" /></div>
            </div>
          )}
        </>
      )}
      {draft && (
        <>
          {!formatOk && <Notice kind="warn">AI가 정해진 형식을 따르지 않아서 답 전체를 초안으로 보여드려요. '확인 필요 목록'은 비어 있을 수 있어요.</Notice>}
          {truncated && <Notice kind="warn">답이 길어서 중간에 끊겼을 수 있어요. 분량을 줄이는 추가 요청을 넣어 보세요.</Notice>}
          <div className="card">
            <b>확인 필요 목록</b>
            {draft.checks.length ? <ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>{draft.checks.map((c, i) => <li key={i}>{c}</li>)}</ul> : <p className="muted" style={{ margin: '4px 0 0' }}>AI가 적은 확인 항목이 없어요. 그래도 사실은 직접 한 번 확인해 주세요.</p>}
          </div>
          <div className="card">
            <b>{shown ? '블로그' : '초안'}</b>
            <textarea className="tall" value={draft.text} onChange={(e) => editDraft(e.target.value)} />
            <div className="row">
              <CopyButton text={draft.text} label={shown ? '블로그 복사' : '초안 복사'} />
              <button className="btn plain" onClick={onGoUpdate}>고친 글로 규칙 업데이트 →</button>
            </div>
            <p className="muted" style={{ marginBottom: 0 }}>이 초안은 4번 '규칙 업데이트'에 자동으로 채워져요.</p>
          </div>
          {photos.length > 0 && <PhotoSave photos={photos} text={draft.text} />}
          {photos.length > 0 && (
            <div className="card">
              <b>사진 배치 미리보기</b>
              <p className="muted" style={{ margin: '2px 0 0' }}>글 안의 [사진N] 자리에 사진이 들어간 모습이에요. 위치를 바꾸려면 위 글에서 [사진N] 줄을 옮기세요.</p>
              {photoWarn.map((w, i) => <Notice key={i} kind="warn">{w}</Notice>)}
              <div className="layout-preview">
                {parts.map((pt, i) =>
                  pt.kind === 'text' ? (
                    <p key={i}>{pt.text}</p>
                  ) : photos[pt.n - 1] ? (
                    <div key={i}>
                      <img src={photos[pt.n - 1].url} alt={`사진 ${pt.n}`} />
                      <p className="cap">사진{pt.n} · {photos[pt.n - 1].memo.trim() || '메모 없음'}</p>
                    </div>
                  ) : null,
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
