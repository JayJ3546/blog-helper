import { useState } from 'react'
import { callAI } from '../lib/ai'
import { extractTag, FORMAT } from '../lib/format'
import { buildRequest, useManual } from '../lib/manual'
import { getPrompt } from '../lib/prompts'
import { updateData, useData } from '../lib/storage'
import { useSticky } from '../lib/sticky'
import { useTask } from '../lib/useTask'
import { Busy, Notice } from './Common'
import ManualRun from './ManualRun'

const MIN = 3
const MAX = 5

export default function VoiceTab() {
  const data = useData()
  const [posts, setPosts] = useSticky<string[]>('voice.posts', ['', '', ''])
  const manual = useManual()
  const [result, setResult] = useState<{ text: string; formatOk: boolean; truncated: boolean } | null>(null)
  const [saved, setSaved] = useState(false)
  const { busy, error, run } = useTask()

  const filled = posts.map((p) => p.trim()).filter(Boolean)
  const setPost = (i: number, v: string) => setPosts((a) => a.map((x, j) => (j === i ? v : x)))

  const request = () => ({
    system: `${getPrompt(1)}\n\n${FORMAT.voice}`,
    user: filled.map((p, i) => `[블로그 글 ${i + 1}]\n${p}`).join('\n\n'),
  })
  const show = (text: string, truncated = false) => {
    const tagged = extractTag(text, '말투가이드')
    setSaved(false)
    setResult({ text: tagged ?? text.trim(), formatOk: tagged !== null, truncated })
  }

  const generate = () =>
    run(async () => {
      const q = request()
      const r = await callAI(q.system, [{ role: 'user', content: q.user }])
      show(r.text, r.truncated)
    })

  const save = () => {
    if (!result) return
    if (data.voiceGuide.trim() && !window.confirm('이미 저장된 말투 가이드가 있어요. 새 내용으로 덮어쓸까요?')) return
    updateData({ voiceGuide: result.text })
    setSaved(true)
  }

  return (
    <div>
      <h2>말투 추출</h2>
      <p className="lead">내가 쓴 블로그 글 {MIN}~{MAX}편을 붙여넣으면, AI가 내 말투를 가이드로 정리해요.</p>

      {posts.map((p, i) => (
        <label className="field" key={i}>
          글 {i + 1}
          <textarea value={p} onChange={(e) => setPost(i, e.target.value)} placeholder="블로그 글 전체를 붙여넣으세요" />
        </label>
      ))}
      <div className="row">
        {posts.length < MAX && <button className="btn plain" onClick={() => setPosts((a) => [...a, ''])}>+ 글 추가</button>}
        {posts.length > MIN && <button className="btn plain" onClick={() => setPosts((a) => a.slice(0, -1))}>마지막 칸 빼기</button>}
      </div>

      {filled.length > 0 && filled.length < MIN && <Notice kind="warn">글이 {MIN}편 이상이면 말투가 더 정확해요. (지금 {filled.length}편)</Notice>}
      {manual ? (
        <ManualRun id="voice" disabled={filled.length === 0} build={() => { const q = request(); return buildRequest(q.system, q.user) }} onAnswer={(t) => show(t)} />
      ) : <div className="row">
        <button className="btn" onClick={generate} disabled={busy || filled.length === 0}>
          {busy ? '분석 중…' : '말투 가이드 만들기'}
        </button>
      </div>}
      {busy && <Busy>글을 읽고 있어요. 30초~1분 걸릴 수 있어요.</Busy>}
      {error && <Notice kind="err">{error}</Notice>}

      {result && (
        <div className="card">
          <b>만들어진 말투 가이드</b>
          <p className="muted" style={{ margin: '2px 0 8px' }}>마음에 안 드는 부분은 아래 칸에서 바로 고친 뒤 저장하세요.</p>
          {!result.formatOk && <Notice kind="warn">AI가 정해진 형식을 따르지 않아서, 받은 답 전체를 그대로 보여드려요. 필요 없는 설명은 지우고 저장하세요.</Notice>}
          {result.truncated && <Notice kind="warn">답이 길어서 중간에 끊겼을 수 있어요. 글 수를 줄여서 다시 해 보세요.</Notice>}
          <textarea className="tall" value={result.text} onChange={(e) => { setResult({ ...result, text: e.target.value }); setSaved(false) }} />
          <div className="row">
            <button className="btn" onClick={save} disabled={!result.text.trim()}>{data.voiceGuide.trim() ? '저장 (덮어쓰기)' : '저장'}</button>
            {!manual && <button className="btn plain" onClick={generate} disabled={busy}>다시 만들기</button>}
          </div>
          {saved && <Notice kind="ok">저장했어요. '내 파일'에서 언제든 볼 수 있어요.</Notice>}
        </div>
      )}
    </div>
  )
}
