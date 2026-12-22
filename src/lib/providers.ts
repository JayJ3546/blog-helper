import type { Provider } from './storage'

export const PROVIDER_INFO: Record<Provider, { label: string; sub: string; cost: string; keyUrl: string }> = {
  gemini: { label: 'Gemini', sub: '구글 · 무료 한도 있음', cost: '결제를 연결하지 않으면 무료 한도 안에서만 쓰여요. 무료로 쓰면 입력한 글이 구글 서비스 개선에 쓰일 수 있어요.', keyUrl: 'https://aistudio.google.com/apikey' },
  claude: { label: 'Claude', sub: '앤트로픽 · 유료', cost: 'Claude 구독과 별개로, 쓴 만큼 요금이 나가요.', keyUrl: 'https://console.anthropic.com/settings/keys' },
  openai: { label: 'ChatGPT', sub: '오픈AI · 유료', cost: 'ChatGPT 구독과 별개로, 쓴 만큼 요금이 나가요.', keyUrl: 'https://platform.openai.com/api-keys' },
}
