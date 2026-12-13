import { getData, updateData, type AppData } from './storage'

// 백업 파일에는 API 키를 넣지 않습니다. (파일이 유출돼도 키는 안전하게)
const APP = 'blog-helper-backup'

export function exportBackup(): { filename: string; json: string } {
  const d = getData()
  const payload = {
    app: APP,
    version: 1,
    exportedAt: new Date().toISOString(),
    provider: d.provider,
    models: d.models,
    voiceGuide: d.voiceGuide,
    rules: d.rules,
    lastDraft: d.lastDraft,
  }
  const day = new Date().toISOString().slice(0, 10)
  return { filename: `blog-helper-backup-${day}.json`, json: JSON.stringify(payload, null, 2) }
}

export function downloadBackup() {
  const { filename, json } = exportBackup()
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const isStr = (v: unknown): v is string => typeof v === 'string'

/** 파일 내용을 검사해서 올바르면 복원하고, 아니면 이유를 담은 오류를 던집니다. */
export function importBackup(text: string): { voice: boolean; rules: boolean } {
  let j: Record<string, unknown>
  try {
    j = JSON.parse(text)
  } catch {
    throw new Error('백업 파일이 아니에요. 이 앱에서 내려받은 .json 파일을 골라 주세요.')
  }
  if (!j || j.app !== APP) throw new Error('이 앱에서 만든 백업 파일이 아니에요.')
  if (!isStr(j.voiceGuide) || !isStr(j.rules)) throw new Error('백업 파일의 내용이 손상된 것 같아요.')
  const patch: Partial<AppData> = { voiceGuide: j.voiceGuide, rules: j.rules }
  const d = j.lastDraft as AppData['lastDraft']
  if (d && isStr(d.text) && isStr(d.title) && Array.isArray(d.checks)) patch.lastDraft = d
  updateData(patch)
  return { voice: !!j.voiceGuide, rules: !!j.rules }
}
