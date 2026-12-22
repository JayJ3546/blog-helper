import { useState } from 'react'
import {
  DEFAULT_MODELS,
  deleteAllKeys,
  setKey,
  updateData,
  useData,
  useKeys,
  type Provider,
} from '../lib/storage'
import { PROVIDER_INFO } from '../lib/providers'
import { errorMessage, testConnection } from '../lib/ai'

export default function Settings({ onDone }: { onDone: () => void }) {
  const data = useData()
  const keys = useKeys()
  const [mode, setMode] = useState(data.mode)
  const [provider, setProvider] = useState<Provider>(data.provider)
  const [model, setModel] = useState(data.models[provider])
  const [keyInput, setKeyInput] = useState(keys[provider])
  const [show, setShow] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [test, setTest] = useState<{ ok: boolean; text: string } | 'busy' | null>(null)

  const pick = (p: Provider) => {
    setProvider(p)
    setModel(data.models[p])
    setKeyInput(keys[p])
    setMsg(null)
    setTest(null)
  }

  const pickCopy = () => {
    setMode('copy')
    updateData({ mode: 'copy' })
  }

  const runTest = async () => {
    setTest('busy')
    try {
      const t = await testConnection({ provider, apiKey: keyInput.trim(), model: model.trim() || DEFAULT_MODELS[provider] })
      setTest({ ok: true, text: `연결 성공! AI의 답: "${t}"` })
    } catch (e) {
      setTest({ ok: false, text: errorMessage(e) })
    }
  }

  const save = () => {
    setKey(provider, keyInput)
    updateData({ mode: 'api', provider, models: { ...data.models, [provider]: model.trim() || DEFAULT_MODELS[provider] } })
    setMsg('저장했어요.')
    if (keyInput.trim()) onDone()
  }

  const wipe = () => {
    if (!window.confirm('이 브라우저에 저장된 API 키 3개를 모두 지울까요?\n(말투 가이드와 규칙은 지워지지 않아요)')) return
    deleteAllKeys()
    updateData({ mode: 'copy' })
    setKeyInput('')
    setMsg('모든 키를 삭제했어요. 이제 복사해서 쓰기로 동작해요.')
  }

  const info = PROVIDER_INFO[provider]

  return (
    <div>
      <h2>설정</h2>
      <div className="providers" role="group" aria-label="쓰는 방식">
        <button className="prov" aria-pressed={mode === 'copy'} onClick={pickCopy}>복사해서 쓰기<small>키 없이 · 추가 비용 없음</small></button>
        <button className="prov" aria-pressed={mode === 'api'} onClick={() => setMode('api')}>자동으로 쓰기<small>API 키 필요</small></button>
      </div>
      {mode === 'copy' ? (
        <>
          <p className="lead">쓰던 ChatGPT·Claude·Gemini 채팅에 요청문을 붙여넣고, 받은 답을 가져와요. 무료 계정도 되고, 각 앱의 사용 한도를 따라요.</p>
          <div className="row"><button className="btn" onClick={onDone}>이 방식으로 쓰기</button></div>
        </>
      ) : (
        <>
          <p className="lead">버튼 하나로 끝나요. 고른 AI 회사로 글이 전송되고, 키는 이 브라우저에만 저장돼요.</p>

          <div className="providers">
            {(Object.keys(PROVIDER_INFO) as Provider[]).map((p) => (
              <button key={p} className="prov" aria-pressed={provider === p} onClick={() => pick(p)}>
                {PROVIDER_INFO[p].label}
                <small>{PROVIDER_INFO[p].sub}</small>
              </button>
            ))}
          </div>

          <div className="card">
            <label className="field">
              API 키
              <span className="hint">
                <a href={info.keyUrl} target="_blank" rel="noreferrer">여기</a>에서 발급받아요. {info.cost}
              </span>
              <input
                type={show ? 'text' : 'password'}
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                autoComplete="off"
                spellCheck={false}
                placeholder="키를 붙여넣으세요"
              />
            </label>
            <label className="field">
              모델 이름
              <span className="hint">바꾸지 않아도 돼요. 모델 이름이 오래되어 오류가 나면 여기만 고치세요. (기본값: {DEFAULT_MODELS[provider]})</span>
              <input type="text" value={model} onChange={(e) => setModel(e.target.value)} spellCheck={false} />
            </label>
            <div className="row">
              <button className="btn" onClick={save} disabled={!keyInput.trim()}>저장</button>
              <button className="btn ghost" onClick={runTest} disabled={!keyInput.trim() || test === 'busy'}>
                {test === 'busy' ? '확인 중…' : '연결 테스트'}
              </button>
              <button className="btn plain" onClick={() => setShow((s) => !s)}>{show ? '키 가리기' : '키 보기'}</button>
            </div>
            {test && test !== 'busy' && <div className={`notice ${test.ok ? 'ok' : 'err'}`} style={{ whiteSpace: 'pre-wrap' }}>{test.text}</div>}
          </div>
        </>
      )}
      {msg && <div className="notice ok">{msg}</div>}

      <div className="card">
        <b>공용 컴퓨터에서 쓰셨다면</b>
        <p className="muted" style={{ margin: '4px 0 0' }}>사용 후 꼭 키를 지워 주세요.</p>
        <div className="row">
          <button className="btn danger" onClick={wipe}>저장된 키 모두 삭제</button>
        </div>
      </div>
    </div>
  )
}
