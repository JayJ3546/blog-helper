// "복사해서 쓰기": API 없이, 쓰던 채팅 앱에 붙여넣을 요청문을 만들고 받은 답을 다시 해석합니다.
import { useData, useKeys } from './storage'

// 채팅 앱은 <초안> 같은 꺾쇠 태그를 HTML로 보고 숨길 수 있어서, 요청문에서는 [[초안]] 모양으로 바꿔 씁니다.
const TAGS = ['말투가이드', '작성규칙', '초안', '확인필요', '포인트배분', '릴스', '클립', '쓰레드', '블로그', '수정안', '제목', '이유', '기존', '변경'].join('|')
const MARK = '[화면 표시용 형식 규칙'

const toBrackets = (s: string) => s.replace(new RegExp(`<(/?)(${TAGS})>`, 'g'), '[[$1$2]]')

export function buildRequest(system: string, user: string): string {
  return toBrackets(`${system}\n\n----------\n\n${user}`)
}

/** 붙여넣은 답의 [[태그]]를 앱이 읽는 <태그>로 되돌립니다. 복사하며 붙은 \, ** 같은 장식도 걷어냅니다. */
export function readAnswer(pasted: string): string {
  return pasted
    .replace(/\r\n/g, '\n')
    .replace(new RegExp(`(?:\\*\\*)?\\\\?\\[\\\\?\\[\\s*(/?)\\s*(${TAGS})\\s*\\\\?\\]\\\\?\\](?:\\*\\*)?`, 'g'), '<$1$2>')
    .trim()
}

/** AI의 답이 아니라 요청문을 그대로 붙여넣은 실수를 알아챕니다. */
export const isRequest = (pasted: string) => pasted.includes(MARK)

export const CHAT_APPS = [
  { label: 'ChatGPT', url: 'https://chatgpt.com/' },
  { label: 'Claude', url: 'https://claude.ai/new' },
  { label: 'Gemini', url: 'https://gemini.google.com/app' },
]

/** 자동으로 쓰기를 골랐고 키도 있을 때만 API를 씁니다. 그 밖에는 언제나 복사해서 쓰기입니다. */
export function useManual(): boolean {
  const data = useData()
  const keys = useKeys()
  return data.mode !== 'api' || !keys[data.provider]
}
