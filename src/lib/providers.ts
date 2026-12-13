import type { Provider } from './storage'

export const PROVIDER_INFO: Record<Provider, { label: string; sub: string; keyUrl: string }> = {
  gemini: { label: 'Gemini', sub: '구글 · 무료 구간 있음', keyUrl: 'https://aistudio.google.com/apikey' },
  claude: { label: 'Claude', sub: '앤트로픽', keyUrl: 'https://console.anthropic.com/settings/keys' },
  openai: { label: 'ChatGPT', sub: '오픈AI', keyUrl: 'https://platform.openai.com/api-keys' },
}
