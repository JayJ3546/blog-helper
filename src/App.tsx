import { useState } from 'react'
import FilesTab from './components/FilesTab'
import InterviewTab from './components/InterviewTab'
import Settings from './components/Settings'
import UpdateTab from './components/UpdateTab'
import VoiceTab from './components/VoiceTab'
import WriteTab from './components/WriteTab'
import { useData, useKeys } from './lib/storage'

const TABS = [
  { id: 'voice', label: '말투 추출', short: '말투' },
  { id: 'interview', label: '규칙 인터뷰', short: '인터뷰' },
  { id: 'write', label: '글 쓰기', short: '글쓰기' },
  { id: 'update', label: '규칙 업데이트', short: '업데이트' },
  { id: 'files', label: '내 파일', short: '내 파일' },
] as const
type TabId = (typeof TABS)[number]['id']

export default function App() {
  const data = useData()
  const keys = useKeys()
  const [tab, setTab] = useState<TabId>('voice')
  const [showSettings, setShowSettings] = useState(false)

  const hasKey = !!keys[data.provider]
  const settingsOpen = !hasKey || showSettings

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <span className="seal" aria-hidden="true">말</span>
          <h1>내 말투 블로그 도우미</h1>
        </div>
        {hasKey && (
          <button className="btn plain" onClick={() => setShowSettings((s) => !s)}>
            {showSettings ? '닫기' : '설정'}
          </button>
        )}
      </header>
      <main className="main">
        {settingsOpen ? (
          <Settings first={!hasKey} onDone={() => setShowSettings(false)} />
        ) : (
          <>
            <section hidden={tab !== 'voice'}><VoiceTab /></section>
            <section hidden={tab !== 'interview'}><InterviewTab /></section>
            <section hidden={tab !== 'write'}><WriteTab onGoUpdate={() => setTab('update')} /></section>
            <section hidden={tab !== 'update'}><UpdateTab /></section>
            <section hidden={tab !== 'files'}><FilesTab /></section>
          </>
        )}
      </main>
      {!settingsOpen && (
        <nav className="tabs" aria-label="메뉴">
          <div className="tabs-inner" role="tablist">
            {TABS.map((t) => (
              <button key={t.id} role="tab" className="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>
                {t.short}
              </button>
            ))}
          </div>
        </nav>
      )}
    </div>
  )
}
