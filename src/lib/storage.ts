// 저장하는 곳은 이 파일 하나뿐입니다.
// 나중에 로그인/서버를 붙일 때 이 파일만 바꾸면 화면은 그대로 쓸 수 있어요.
import { useSyncExternalStore } from 'react'

export type Provider = 'gemini' | 'claude' | 'openai'

export interface Draft {
  title: string
  text: string
  checks: string[]
  at: number
}

export interface AppData {
  /** copy = 채팅 앱에 복사해서 쓰기(키 없음), api = 키로 자동으로 쓰기 */
  mode: 'copy' | 'api'
  provider: Provider
  models: Record<Provider, string>
  voiceGuide: string
  rules: string
  lastDraft: Draft | null
}

export type Keys = Record<Provider, string>

const DATA_KEY = 'blogHelper.data.v1'
const KEYS_KEY = 'blogHelper.keys.v1'

export const DEFAULT_MODELS: Record<Provider, string> = {
  gemini: 'gemini-3.8-flash',
  claude: 'claude-sonnet-5-5',
  openai: 'gpt-5',
}

const defaultData = (): AppData => ({
  mode: 'copy',
  provider: 'gemini',
  models: { ...DEFAULT_MODELS },
  voiceGuide: '',
  rules: '',
  lastDraft: null,
})
const defaultKeys = (): Keys => ({ gemini: '', claude: '', openai: '' })

// localStorage를 못 쓰는 환경(시크릿 모드 등)에서는 메모리에만 저장돼요.
const memory = new Map<string, string>()
function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return memory.get(key) ?? null
  }
}
function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    memory.set(key, value)
  }
}

function parse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback
  try {
    return { ...fallback, ...JSON.parse(raw) }
  } catch {
    return fallback
  }
}

let keys: Keys = parse(read(KEYS_KEY), defaultKeys())
let data: AppData = (() => {
  const saved = parse<Partial<AppData>>(read(DATA_KEY), {})
  const d: AppData = { ...defaultData(), ...saved }
  d.models = { ...DEFAULT_MODELS, ...d.models }
  // 종료된 예전 기본 모델이 저장돼 있으면 새 기본 모델로 바꿉니다.
  if (d.models.gemini === 'gemini-2.5-flash') d.models.gemini = DEFAULT_MODELS.gemini
  // 쓰는 방식을 고르기 전 버전에서 키를 넣어 둔 사람은 하던 대로 자동으로 씁니다.
  if (!saved.mode && keys[d.provider]) d.mode = 'api'
  return d
})()

const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export function useData(): AppData {
  return useSyncExternalStore(subscribe, () => data)
}
export function useKeys(): Keys {
  return useSyncExternalStore(subscribe, () => keys)
}

export function getData() {
  return data
}
export function getKeys() {
  return keys
}

export function updateData(patch: Partial<AppData>) {
  data = { ...data, ...patch }
  write(DATA_KEY, JSON.stringify(data))
  emit()
}

export function setKey(provider: Provider, value: string) {
  keys = { ...keys, [provider]: value.trim() }
  write(KEYS_KEY, JSON.stringify(keys))
  emit()
}

export function deleteAllKeys() {
  keys = defaultKeys()
  write(KEYS_KEY, JSON.stringify(keys))
  emit()
}
