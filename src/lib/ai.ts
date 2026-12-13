// Gemini / Claude / ChatGPT 를 브라우저에서 바로 호출합니다. (자체 서버 없음)
import { getData, getKeys, type Provider } from './storage'

export interface Msg {
  role: 'user' | 'assistant'
  content: string
}

export type ErrorKind = 'nokey' | 'key' | 'model' | 'quota' | 'network' | 'blocked' | 'other'

export class AIError extends Error {
  kind: ErrorKind
  constructor(message: string, kind: ErrorKind) {
    super(message)
    this.kind = kind
  }
}

export interface AIResult {
  text: string
  truncated: boolean
}

interface Cfg {
  provider: Provider
  apiKey: string
  model: string
}

const NETWORK_MSG =
  '이 AI 회사에 연결하지 못했어요. 인터넷 연결을 확인해 주세요. 계속되면 광고 차단 확장 프로그램이나 회사·학교 네트워크가 막고 있을 수 있어요.'

type Json = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any

async function post(url: string, headers: Record<string, string>, body: unknown, signal?: AbortSignal): Promise<Json> {
  let res: Response
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal,
    })
  } catch (e) {
    if (signal?.aborted) throw e
    throw new AIError(NETWORK_MSG, 'network')
  }
  const raw = await res.text()
  let json: Json = {}
  try {
    json = JSON.parse(raw)
  } catch {
    /* JSON이 아닌 응답 */
  }
  if (!res.ok) throw httpError(res.status, json, raw)
  return json
}

function httpError(status: number, json: Json, raw: string): AIError {
  const detail: string = json?.error?.message ?? (raw.length < 200 ? raw : '')
  const tail = detail ? `\n(서버 메시지: ${detail})` : ''
  if (status === 401 || status === 403 || (status === 400 && /api key|api_key/i.test(detail)))
    return new AIError(`API 키가 올바르지 않거나 사용 권한이 없어요. 키를 다시 확인해 주세요.${tail}`, 'key')
  if (status === 404) return new AIError(`모델 이름을 찾지 못했어요. 설정에서 모델 이름을 확인해 주세요.${tail}`, 'model')
  if (status === 429)
    return new AIError(`요청이 너무 많거나 사용 한도(무료 구간·잔액)를 넘었어요. 잠시 뒤에 다시 하거나 요금 설정을 확인해 주세요.${tail}`, 'quota')
  return new AIError(`AI 서버가 오류를 돌려줬어요 (${status}).${tail}`, 'other')
}

const callers: Record<Provider, (c: Cfg, system: string, msgs: Msg[], signal?: AbortSignal) => Promise<AIResult>> = {
  async gemini(c, system, msgs, signal) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(c.model)}:generateContent`
    const j = await post(
      url,
      { 'x-goog-api-key': c.apiKey },
      {
        systemInstruction: { parts: [{ text: system }] },
        contents: msgs.map((m) => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content }] })),
      },
      signal,
    )
    const cand = j.candidates?.[0]
    const text: string = (cand?.content?.parts ?? []).map((p: Json) => p.text ?? '').join('')
    if (!text) {
      const why = j.promptFeedback?.blockReason ?? cand?.finishReason
      throw new AIError(`AI가 답을 주지 않았어요${why ? ` (사유: ${why})` : ''}. 내용을 바꿔서 다시 시도해 주세요.`, 'blocked')
    }
    return { text, truncated: cand?.finishReason === 'MAX_TOKENS' }
  },

  async claude(c, system, msgs, signal) {
    const j = await post(
      'https://api.anthropic.com/v1/messages',
      {
        'x-api-key': c.apiKey,
        'anthropic-version': '2023-06-01',
        // 브라우저에서 직접 호출할 때 필요한 헤더예요. 키가 브라우저에 있다는 걸 알고 쓴다는 뜻이에요.
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      { model: c.model, max_tokens: 8192, system, messages: msgs },
      signal,
    )
    const text: string = (j.content ?? []).map((p: Json) => (p.type === 'text' ? p.text : '')).join('')
    if (!text) throw new AIError('AI가 답을 주지 않았어요. 다시 시도해 주세요.', 'blocked')
    return { text, truncated: j.stop_reason === 'max_tokens' }
  },

  async openai(c, system, msgs, signal) {
    const j = await post(
      'https://api.openai.com/v1/chat/completions',
      { authorization: `Bearer ${c.apiKey}` },
      { model: c.model, messages: [{ role: 'system', content: system }, ...msgs] },
      signal,
    )
    const choice = j.choices?.[0]
    const text: string = choice?.message?.content ?? ''
    if (!text) throw new AIError('AI가 답을 주지 않았어요. 다시 시도해 주세요.', 'blocked')
    return { text, truncated: choice?.finish_reason === 'length' }
  },
}

export function currentConfig(): Cfg {
  const d = getData()
  return { provider: d.provider, apiKey: getKeys()[d.provider], model: d.models[d.provider] }
}

export async function callAI(system: string, msgs: Msg[], opts?: { cfg?: Cfg; signal?: AbortSignal }): Promise<AIResult> {
  const cfg = opts?.cfg ?? currentConfig()
  if (!cfg.apiKey) throw new AIError('API 키가 없어요. 설정에서 키를 입력해 주세요.', 'nokey')
  return callers[cfg.provider](cfg, system, msgs, opts?.signal)
}

export function errorMessage(e: unknown): string {
  if (e instanceof AIError) return e.message
  if (e instanceof DOMException && e.name === 'AbortError') return '요청을 취소했어요.'
  return '알 수 없는 오류가 났어요. 다시 시도해 주세요.'
}

/** 입력한 키·모델이 실제로 되는지 아주 짧은 요청으로 확인합니다. */
export async function testConnection(cfg: Cfg): Promise<string> {
  const r = await callAI('사용자의 말에 짧게 한 문장으로만 답하세요.', [{ role: 'user', content: '연결 테스트예요. "연결됨"이라고만 답해 주세요.' }], { cfg })
  return r.text.trim().slice(0, 40)
}
