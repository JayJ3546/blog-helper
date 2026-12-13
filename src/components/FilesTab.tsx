import { useState } from 'react'
import { updateData, useData } from '../lib/storage'
import { Notice } from './Common'

export default function FilesTab() {
  const data = useData()
  // null = 고치는 중이 아님(저장된 내용을 그대로 보여줌)
  const [voiceEdit, setVoiceEdit] = useState<string | null>(null)
  const [rulesEdit, setRulesEdit] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)

  const voice = voiceEdit ?? data.voiceGuide
  const rules = rulesEdit ?? data.rules
  const voiceDirty = voiceEdit !== null && voiceEdit !== data.voiceGuide
  const rulesDirty = rulesEdit !== null && rulesEdit !== data.rules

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
      {msg && <Notice kind="ok">{msg}</Notice>}
    </div>
  )
}
