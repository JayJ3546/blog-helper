import { useRef, useState } from 'react'
import { downloadBackup, importBackup } from '../lib/backup'
import { buildKit, TARGETS, type Target } from '../lib/exportKit'
import { CopyButton } from './Common'
import { updateData, useData } from '../lib/storage'
import { Notice } from './Common'

export default function FilesTab() {
  const data = useData()
  // null = 고치는 중이 아님(저장된 내용을 그대로 보여줌)
  const [voiceEdit, setVoiceEdit] = useState<string | null>(null)
  const [rulesEdit, setRulesEdit] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [target, setTarget] = useState<Target>('gemini')
  const kit = buildKit(target, data.voiceGuide, data.rules)
  const tInfo = TARGETS[target]

  const downloadKit = () => {
    const url = URL.createObjectURL(new Blob([kit.file], { type: 'text/plain;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = tInfo.file
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const voice = voiceEdit ?? data.voiceGuide
  const rules = rulesEdit ?? data.rules
  const voiceDirty = voiceEdit !== null && voiceEdit !== data.voiceGuide
  const rulesDirty = rulesEdit !== null && rulesEdit !== data.rules

  const onPick = async (file: File | undefined) => {
    if (!file) return
    setErr(null)
    setMsg(null)
    try {
      const text = await file.text()
      if (!window.confirm('지금 저장된 말투 가이드와 작성 규칙이 백업 파일 내용으로 바뀌어요. 계속할까요?')) return
      importBackup(text)
      setVoiceEdit(null)
      setRulesEdit(null)
      setMsg('백업을 불러왔어요.')
    } catch (e) {
      setErr(e instanceof Error ? e.message : '불러오지 못했어요.')
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div>
      <h2>내 파일</h2>
      <p className="lead">말투 가이드와 작성 규칙을 보고 직접 고칠 수 있어요.</p>

      <div className="card">
        <b>말투 가이드</b> {voiceDirty && <span className="tag no">저장 안 됨</span>}
        <textarea className="tall" value={voice} onChange={(e) => setVoiceEdit(e.target.value)} placeholder="아직 없어요. '말투 추출'에서 만들어 보세요." />
        <div className="row">
          <button className="btn" disabled={!voiceDirty} onClick={() => { updateData({ voiceGuide: voice }); setVoiceEdit(null); setMsg('말투 가이드를 저장했어요.') }}>저장</button>
          <button className="btn plain" disabled={!voiceDirty} onClick={() => setVoiceEdit(null)}>되돌리기</button>
        </div>
      </div>

      <div className="card">
        <b>작성 규칙</b> {rulesDirty && <span className="tag no">저장 안 됨</span>}
        <textarea className="tall" value={rules} onChange={(e) => setRulesEdit(e.target.value)} placeholder="아직 없어요. '규칙 인터뷰'에서 만들어 보세요." />
        <div className="row">
          <button className="btn" disabled={!rulesDirty} onClick={() => { updateData({ rules }); setRulesEdit(null); setMsg('작성 규칙을 저장했어요.') }}>저장</button>
          <button className="btn plain" disabled={!rulesDirty} onClick={() => setRulesEdit(null)}>되돌리기</button>
        </div>
      </div>

      <div className="card">
        <b>지침 내보내기</b>
        <p className="muted" style={{ margin: '2px 0 0' }}>내 말투 가이드와 작성 규칙을 담은 지침을, 쓰는 AI에 맞춰 세 가지로 만들어 줘요. 저장된 내용이 바뀌면 여기도 바로 바뀌어요.</p>
        <div className="providers" role="group" aria-label="내보낼 AI">
          {(Object.keys(TARGETS) as Target[]).map((k) => (
            <button key={k} className="prov" aria-pressed={target === k} onClick={() => setTarget(k)}>
              {TARGETS[k].label}
              <small>{TARGETS[k].sub}</small>
            </button>
          ))}
        </div>
        {!data.voiceGuide.trim() && !data.rules.trim() && <Notice kind="warn">말투 가이드와 작성 규칙이 둘 다 비어 있어요. 먼저 만들어 두면 지침에 담겨요.</Notice>}
        <ol style={{ paddingLeft: 20, margin: '10px 0' }}>
          {tInfo.steps.map((st, i) => <li key={i}>{st}</li>)}
        </ol>
        <textarea className="tall" readOnly value={kit.paste} aria-label="붙여넣을 지침" />
        <div className="row">
          <CopyButton text={kit.paste} label="지침 복사" />
          <button className="btn ghost" onClick={downloadKit}>사용법 포함 파일 내려받기</button>
        </div>
      </div>

      <div className="card">
        <b>백업</b>
        <p className="muted" style={{ margin: '2px 0 0' }}>브라우저 기록을 지우면 저장한 내용도 사라져요. 가끔 내려받아 두세요. API 키는 백업에 들어가지 않아요.</p>
        <div className="row">
          <button className="btn" onClick={() => { downloadBackup(); setMsg('백업 파일을 내려받았어요.') }}>백업 내려받기</button>
          <button className="btn ghost" onClick={() => fileRef.current?.click()}>백업 불러오기</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => onPick(e.target.files?.[0])} />
        </div>
      </div>
      {msg && <Notice kind="ok">{msg}</Notice>}
      {err && <Notice kind="err">{err}</Notice>}
    </div>
  )
}
